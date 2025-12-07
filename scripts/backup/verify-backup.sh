#!/bin/bash

# Backup verification script for Rick and Morty API
# This script verifies the integrity and completeness of backups

set -euo pipefail

# Load configuration and utilities
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/config/backup-config.sh"
source "${SCRIPT_DIR}/utils/logging.sh"

# Check if backup directory is provided
if [ $# -lt 1 ]; then
    log_error "Usage: $0 <backup_directory>"
    exit 1
fi

BACKUP_DIR="$1"
VERIFICATION_LOG="${BACKUP_DIR}/verification.log"
VERIFICATION_RESULT="${BACKUP_DIR}/verification_result.json"

# Initialize verification log
exec > >(tee -a "${VERIFICATION_LOG}") 2>&1

# Function to verify backup structure
verify_backup_structure() {
    log_info "Verifying backup structure..."
    
    local required_files=(
        "${BACKUP_DIR}/metadata.json"
    )
    
    local required_dirs=(
        "${BACKUP_DIR}"
    )
    
    # Check required files
    for file in "${required_files[@]}"; do
        if [ ! -f "$file" ]; then
            log_error "Required file not found: $file"
            return 1
        fi
    done
    
    # Check required directories
    for dir in "${required_dirs[@]}"; do
        if [ ! -d "$dir" ]; then
            log_error "Required directory not found: $dir"
            return 1
        fi
    done
    
    # Check metadata JSON is valid
    if ! jq . "${BACKUP_DIR}/metadata.json" > /dev/null 2>&1; then
        log_error "Invalid JSON in metadata file"
        return 1
    fi
    
    log_success "Backup structure verification passed"
    return 0
}

# Function to verify database backup
verify_database_backup() {
    log_info "Verifying database backup..."
    
    local db_dir="${BACKUP_DIR}/database"
    
    if [ ! -d "$db_dir" ]; then
        log_warning "Database backup directory not found"
        return 0  # Not an error if database backup was disabled
    fi
    
    # Check for backup files
    local backup_file="${db_dir}/database.sql"
    local backup_dir="${db_dir}/database.sql.d"
    local metadata_file="${db_dir}/metadata.json"
    
    if [ ! -f "$metadata_file" ]; then
        log_error "Database metadata file not found"
        return 1
    fi
    
    # Check backup file based on format
    local format=$(jq -r '.backup.format' "$metadata_file" 2>/dev/null || echo "custom")
    
    case "$format" in
        directory)
            if [ ! -d "$backup_dir" ]; then
                log_error "Database backup directory not found"
                return 1
            fi
            
            if [ -z "$(ls -A "$backup_dir")" ]; then
                log_error "Database backup directory is empty"
                return 1
            fi
            ;;
        *)
            if [ ! -f "$backup_file" ]; then
                log_error "Database backup file not found"
                return 1
            fi
            
            # Check file size
            local file_size=$(stat -c%s "$backup_file" 2>/dev/null || echo 0)
            if [ $file_size -lt 1024 ]; then
                log_error "Database backup file is too small: ${file_size} bytes"
                return 1
            fi
            ;;
    esac
    
    # Verify checksums if they exist
    local checksum_file="${db_dir}/checksums.sha256"
    if [ -f "$checksum_file" ]; then
        log_info "Verifying database backup checksums..."
        if ! sha256sum -c "$checksum_file" > /dev/null 2>&1; then
            log_error "Database backup checksum verification failed"
            return 1
        fi
        log_success "Database checksums verified"
    fi
    
    log_success "Database backup verification passed"
    return 0
}

# Function to verify Redis backup
verify_redis_backup() {
    log_info "Verifying Redis backup..."
    
    local redis_dir="${BACKUP_DIR}/redis"
    
    if [ ! -d "$redis_dir" ]; then
        log_warning "Redis backup directory not found"
        return 0  # Not an error if Redis backup was disabled
    fi
    
    # Check for backup files
    local rdb_file="${redis_dir}/dump.rdb"
    local aof_file="${redis_dir}/appendonly.aof"
    local metadata_file="${redis_dir}/metadata.json"
    
    if [ ! -f "$metadata_file" ]; then
        log_error "Redis metadata file not found"
        return 1
    fi
    
    # Check backup files based on mode
    local mode=$(jq -r '.backup.mode' "$metadata_file" 2>/dev/null || echo "rdb")
    
    case "$mode" in
        rdb)
            if [ ! -f "$rdb_file" ]; then
                log_error "Redis RDB backup file not found"
                return 1
            fi
            ;;
        aof)
            if [ ! -f "$aof_file" ]; then
                log_error "Redis AOF backup file not found"
                return 1
            fi
            ;;
        both)
            if [ ! -f "$rdb_file" ] || [ ! -f "$aof_file" ]; then
                log_error "Redis backup files not found (mode: both)"
                return 1
            fi
            ;;
    esac
    
    # Verify checksums if they exist
    local checksum_file="${redis_dir}/checksums.sha256"
    if [ -f "$checksum_file" ]; then
        log_info "Verifying Redis backup checksums..."
        if ! sha256sum -c "$checksum_file" > /dev/null 2>&1; then
            log_error "Redis backup checksum verification failed"
            return 1
        fi
        log_success "Redis checksums verified"
    fi
    
    log_success "Redis backup verification passed"
    return 0
}

# Function to verify application backup
verify_application_backup() {
    log_info "Verifying application backup..."
    
    local app_dir="${BACKUP_DIR}/application"
    
    if [ ! -d "$app_dir" ]; then
        log_warning "Application backup directory not found"
        return 0  # Not an error if application backup was disabled
    fi
    
    local metadata_file="${app_dir}/metadata.json"
    
    if [ ! -f "$metadata_file" ]; then
        log_error "Application metadata file not found"
        return 1
    fi
    
    # Get list of backed up files from metadata
    local backed_up_files=$(jq -r '.backup.files[]' "$metadata_file" 2>/dev/null || echo "")
    
    if [ -z "$backed_up_files" ]; then
        log_warning "No files listed in application backup metadata"
        return 0
    fi
    
    # Check each file exists
    local missing_files=0
    while IFS= read -r file; do
        local backup_path="${app_dir}/${file}"
        if [ ! -f "$backup_path" ] && [ ! -d "$backup_path" ]; then
            log_warning "Backed up file not found: $file"
            missing_files=$((missing_files + 1))
        fi
    done <<< "$backed_up_files"
    
    if [ $missing_files -gt 0 ]; then
        log_warning "$missing_files files missing from application backup"
        # This might not be a critical error depending on the files
    fi
    
    # Verify checksums if they exist
    local checksum_file="${app_dir}/checksums.sha256"
    if [ -f "$checksum_file" ]; then
        log_info "Verifying application backup checksums..."
        if ! sha256sum -c "$checksum_file" > /dev/null 2>&1; then
            log_error "Application backup checksum verification failed"
            return 1
        fi
        log_success "Application checksums verified"
    fi
    
    log_success "Application backup verification passed"
    return 0
}

# Function to verify Docker volumes backup
verify_docker_volumes_backup() {
    log_info "Verifying Docker volumes backup..."
    
    local docker_dir="${BACKUP_DIR}/docker"
    
    if [ ! -d "$docker_dir" ]; then
        log_warning "Docker volumes backup directory not found"
        return 0  # Not an error if Docker volumes backup was disabled
    fi
    
    local metadata_file="${docker_dir}/metadata.json"
    
    if [ ! -f "$metadata_file" ]; then
        log_error "Docker volumes metadata file not found"
        return 1
    fi
    
    # Get list of backed up volumes from metadata
    local backed_up_volumes=$(jq -r '.backup.volumes[]' "$metadata_file" 2>/dev/null || echo "")
    
    if [ -z "$backed_up_volumes" ]; then
        log_warning "No volumes listed in Docker backup metadata"
        return 0
    fi
    
    # Check each volume backup exists
    local missing_volumes=0
    while IFS= read -r volume; do
        local volume_backup="${docker_dir}/${volume}.tar.gz"
        if [ ! -f "$volume_backup" ]; then
            log_error "Docker volume backup not found: $volume"
            missing_volumes=$((missing_volumes + 1))
        fi
    done <<< "$backed_up_volumes"
    
    if [ $missing_volumes -gt 0 ]; then
        log_error "$missing_volumes Docker volume backups missing"
        return 1
    fi
    
    # Verify checksums if they exist
    local checksum_file="${docker_dir}/checksums.sha256"
    if [ -f "$checksum_file" ]; then
        log_info "Verifying Docker volumes backup checksums..."
        if ! sha256sum -c "$checksum_file" > /dev/null 2>&1; then
            log_error "Docker volumes backup checksum verification failed"
            return 1
        fi
        log_success "Docker volumes checksums verified"
    fi
    
    log_success "Docker volumes backup verification passed"
    return 0
}

# Function to verify backup completeness
verify_backup_completeness() {
    log_info "Verifying backup completeness..."
    
    # Read metadata to see what components should be backed up
    local metadata_file="${BACKUP_DIR}/metadata.json"
    
    if [ ! -f "$metadata_file" ]; then
        log_error "Backup metadata file not found"
        return 1
    fi
    
    local components=$(jq -r '.components | to_entries[] | select(.value == true) | .key' "$metadata_file")
    
    # Check each component that should be backed up
    local missing_components=0
    while IFS= read -r component; do
        case "$component" in
            database)
                if [ ! -d "${BACKUP_DIR}/database" ]; then
                    log_error "Database backup missing but was configured to be backed up"
                    missing_components=$((missing_components + 1))
                fi
                ;;
            redis)
                if [ ! -d "${BACKUP_DIR}/redis" ]; then
                    log_error "Redis backup missing but was configured to be backed up"
                    missing_components=$((missing_components + 1))
                fi
                ;;
            application)
                if [ ! -d "${BACKUP_DIR}/application" ]; then
                    log_error "Application backup missing but was configured to be backed up"
                    missing_components=$((missing_components + 1))
                fi
                ;;
            docker_volumes)
                if [ ! -d "${BACKUP_DIR}/docker" ]; then
                    log_error "Docker volumes backup missing but was configured to be backed up"
                    missing_components=$((missing_components + 1))
                fi
                ;;
        esac
    done <<< "$components"
    
    if [ $missing_components -gt 0 ]; then
        log_error "$missing_components components missing from backup"
        return 1
    fi
    
    log_success "Backup completeness verification passed"
    return 0
}

# Function to generate verification report
generate_verification_report() {
    local verification_status=$1
    local end_time=$(date +%s)
    
    cat > "${VERIFICATION_RESULT}" << EOF
{
    "verification": {
        "timestamp": ${end_time},
        "backup_id": "$(basename "${BACKUP_DIR}")",
        "status": "$([ $verification_status -eq 0 ] && echo "PASSED" || echo "FAILED")",
        "components": {
            "structure": "$([ $structure_result -eq 0 ] && echo "PASSED" || echo "FAILED")",
            "database": "$([ $database_result -eq 0 ] && echo "PASSED" || echo "NOT_BACKED_UP")",
            "redis": "$([ $redis_result -eq 0 ] && echo "PASSED" || echo "NOT_BACKED_UP")",
            "application": "$([ $application_result -eq 0 ] && echo "PASSED" || echo "NOT_BACKED_UP")",
            "docker_volumes": "$([ $docker_result -eq 0 ] && echo "PASSED" || echo "NOT_BACKED_UP")",
            "completeness": "$([ $completeness_result -eq 0 ] && echo "PASSED" || echo "FAILED")"
        }
    }
}
EOF
    
    log_info "Verification report generated: ${VERIFICATION_RESULT}"
}

# Main function
main() {
    log_info "=== Starting Backup Verification ==="
    log_info "Backup directory: ${BACKUP_DIR}"
    
    # Initialize verification results
    local structure_result=0
    local database_result=0
    local redis_result=0
    local application_result=0
    local docker_result=0
    local completeness_result=0
    local overall_result=0
    
    # Run verifications
    if ! verify_backup_structure; then
        structure_result=1
        overall_result=1
    fi
    
    if ! verify_database_backup; then
        database_result=1
        overall_result=1
    fi
    
    if ! verify_redis_backup; then
        redis_result=1
        overall_result=1
    fi
    
    if ! verify_application_backup; then
        application_result=1
        overall_result=1
    fi
    
    if ! verify_docker_volumes_backup; then
        docker_result=1
        overall_result=1
    fi
    
    if ! verify_backup_completeness; then
        completeness_result=1
        overall_result=1
    fi
    
    # Generate verification report
    generate_verification_report $overall_result
    
    if [ $overall_result -eq 0 ]; then
        log_success "=== Backup Verification PASSED ==="
        log_info "All backup components verified successfully"
        log_info "Verification log: ${VERIFICATION_LOG}"
        log_info "Verification result: ${VERIFICATION_RESULT}"
    else
        log_error "=== Backup Verification FAILED ==="
        log_error "One or more backup components failed verification"
        log_error "Check the verification log for details: ${VERIFICATION_LOG}"
    fi
    
    return $overall_result
}

# Run main function
main "$@"