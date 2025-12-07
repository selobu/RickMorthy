#!/bin/bash

# Application backup script for Rick and Morty API
# This script handles application configuration, code, and Docker volumes backup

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
APP_BACKUP_DIR="${BACKUP_DIR}/app"
APP_METADATA="${APP_BACKUP_DIR}/metadata.json"
DOCKER_VOLUMES_DIR="${APP_BACKUP_DIR}/docker-volumes"

# Create application backup directories
mkdir -p "${APP_BACKUP_DIR}"
mkdir -p "${DOCKER_VOLUMES_DIR}"

# Function to backup application files
backup_application_files() {
    log_info "Starting application files backup..."
    
    local backup_start=$(date +%s)
    local files_backed_up=0
    local total_size=0
    
    # Create manifest file
    local manifest_file="${APP_BACKUP_DIR}/manifest.txt"
    echo "# Application Backup Manifest" > "$manifest_file"
    echo "# Generated: $(date)" >> "$manifest_file"
    echo "==========================================" >> "$manifest_file"
    
    # Backup included files
    log_info "Backing up configuration files..."
    for file_path in "${APP_BACKUP_INCLUDE[@]}"; do
        if [ -f "$file_path" ] || [ -d "$file_path" ]; then
            local file_name=$(basename "$file_path")
            local dest_path="${APP_BACKUP_DIR}/${file_name}"
            
            # Copy file or directory
            if [ -d "$file_path" ]; then
                cp -r "$file_path" "$dest_path"
                local size=$(du -sk "$file_path" | cut -f1)
                total_size=$((total_size + size))
                echo "DIR: $file_path -> $dest_path (${size}KB)" >> "$manifest_file"
            else
                cp "$file_path" "$dest_path"
                local size=$(stat -c%s "$file_path" 2>/dev/null || echo "0")
                total_size=$((total_size + size / 1024))
                echo "FILE: $file_path -> $dest_path (${size} bytes)" >> "$manifest_file"
            fi
            
            files_backed_up=$((files_backed_up + 1))
        else
            log_warning "File not found (skipping): $file_path"
            echo "MISSING: $file_path" >> "$manifest_file"
        fi
    done
    
    # Backup package.json dependencies
    if [ -f "${APP_DIR}/package.json" ]; then
        log_info "Backing up package information..."
        cp "${APP_DIR}/package.json" "${APP_BACKUP_DIR}/"
        jq '.dependencies' "${APP_DIR}/package.json" > "${APP_BACKUP_DIR}/dependencies.json"
        jq '.devDependencies' "${APP_DIR}/package.json" > "${APP_BACKUP_DIR}/devDependencies.json"
    fi
    
    # Backup environment files
    log_info "Backing up environment files..."
    for env_file in "${APP_DIR}/.env"*; do
        if [ -f "$env_file" ]; then
            local env_name=$(basename "$env_file")
            # Skip .env.local if it exists
            if [[ "$env_name" != ".env.local" ]]; then
                cp "$env_file" "${APP_BACKUP_DIR}/${env_name}"
                files_backed_up=$((files_backed_up + 1))
                echo "ENV: $env_file" >> "$manifest_file"
            fi
        fi
    done
    
    # Backup Docker configuration
    if [ -f "${DOCKER_COMPOSE_FILE}" ]; then
        log_info "Backing up Docker configuration..."
        cp "${DOCKER_COMPOSE_FILE}" "${APP_BACKUP_DIR}/"
        
        # Also backup other docker-compose files
        for compose_file in "${APP_DIR}/docker-compose"*; do
            if [ -f "$compose_file" ] && [ "$compose_file" != "${DOCKER_COMPOSE_FILE}" ]; then
                local compose_name=$(basename "$compose_file")
                cp "$compose_file" "${APP_BACKUP_DIR}/${compose_name}"
                files_backed_up=$((files_backed_up + 1))
                echo "DOCKER: $compose_file" >> "$manifest_file"
            fi
        done
        
        # Backup Dockerfile
        if [ -f "${APP_DIR}/Dockerfile" ]; then
            cp "${APP_DIR}/Dockerfile" "${APP_BACKUP_DIR}/"
            files_backed_up=$((files_backed_up + 1))
        fi
    fi
    
    local backup_end=$(date +%s)
    local backup_duration=$((backup_end - backup_start))
    local total_size_mb=$((total_size / 1024))
    
    log_success "Application files backup completed: ${files_backed_up} files, ${total_size_mb}MB in ${backup_duration} seconds"
    return 0
}

# Function to backup Docker volumes
backup_docker_volumes() {
    log_info "Starting Docker volumes backup..."
    
    if [ "${BACKUP_DOCKER_VOLUMES}" != "true" ]; then
        log_info "Docker volumes backup disabled by configuration"
        return 0
    fi
    
    if [ ! -f "${DOCKER_COMPOSE_FILE}" ]; then
        log_warning "Docker Compose file not found, skipping volumes backup"
        return 0
    fi
    
    local backup_start=$(date +%s)
    local volumes_backed_up=0
    
    # Get running containers
    log_info "Checking Docker services..."
    
    # Try to get volume information from docker-compose
    if command -v docker-compose &> /dev/null; then
        local compose_volumes=$(docker-compose -f "${DOCKER_COMPOSE_FILE}" config --volumes 2>/dev/null || echo "")
    else
        local compose_volumes=$(docker compose -f "${DOCKER_COMPOSE_FILE}" config --volumes 2>/dev/null || echo "")
    fi
    
    if [ -z "$compose_volumes" ]; then
        log_info "No Docker volumes defined in docker-compose.yml"
        return 0
    fi
    
    # Backup each volume
    for volume_name in $compose_volumes; do
        log_info "Backing up Docker volume: $volume_name"
        
        # Create volume backup directory
        local volume_backup_dir="${DOCKER_VOLUMES_DIR}/${volume_name}"
        mkdir -p "$volume_backup_dir"
        
        # Create a temporary container to copy volume data
        local temp_container="backup_${volume_name}_$(date +%s)"
        
        # Try to backup volume using docker run
        if docker run --rm \
            -v "${volume_name}:/source" \
            -v "${volume_backup_dir}:/backup" \
            alpine:latest \
            sh -c "cp -r /source/. /backup/ 2>/dev/null || echo 'Volume is empty or inaccessible'" > /dev/null 2>&1; then
            
            # Check if backup directory has content
            if [ -n "$(ls -A "$volume_backup_dir" 2>/dev/null)" ]; then
                local volume_size=$(du -sk "$volume_backup_dir" | cut -f1)
                log_info "Volume '$volume_name' backed up: ${volume_size}KB"
                volumes_backed_up=$((volumes_backed_up + 1))
                
                # Create volume metadata
                cat > "${volume_backup_dir}/volume-info.json" << EOF
{
    "volume_name": "${volume_name}",
    "backup_timestamp": $(date +%s),
    "size_kb": ${volume_size},
    "file_count": $(find "$volume_backup_dir" -type f | wc -l)
}
EOF
            else
                log_warning "Volume '$volume_name' appears to be empty"
                rm -rf "$volume_backup_dir"
            fi
        else
            log_warning "Failed to backup volume: $volume_name"
        fi
    done
    
    local backup_end=$(date +%s)
    local backup_duration=$((backup_end - backup_start))
    
    log_success "Docker volumes backup completed: ${volumes_backed_up} volumes in ${backup_duration} seconds"
    return 0
}

# Function to backup application logs
backup_application_logs() {
    log_info "Checking for application logs..."
    
    local log_files=()
    
    # Check common log locations
    if [ -d "/var/log/rickmorty" ]; then
        log_files+=("/var/log/rickmorty")
    fi
    
    if [ -d "${APP_DIR}/logs" ]; then
        log_files+=("${APP_DIR}/logs")
    fi
    
    if [ -d "/var/log/docker" ]; then
        # Check for container logs
        local container_logs=$(find /var/log/docker -name "*.log" -mtime -7 2>/dev/null | head -10)
        if [ -n "$container_logs" ]; then
            log_files+=($container_logs)
        fi
    fi
    
    if [ ${#log_files[@]} -eq 0 ]; then
        log_info "No application logs found to backup"
        return 0
    fi
    
    log_info "Backing up application logs..."
    local logs_dir="${APP_BACKUP_DIR}/logs"
    mkdir -p "$logs_dir"
    
    for log_item in "${log_files[@]}"; do
        if [ -d "$log_item" ]; then
            # Copy directory
            local dir_name=$(basename "$log_item")
            cp -r "$log_item" "${logs_dir}/${dir_name}"
            log_info "Backed up log directory: $log_item"
        elif [ -f "$log_item" ]; then
            # Copy file
            local file_name=$(basename "$log_item")
            cp "$log_item" "${logs_dir}/${file_name}"
            log_info "Backed up log file: $log_item"
        fi
    done
    
    return 0
}

# Function to generate application metadata
generate_app_metadata() {
    log_info "Generating application metadata..."
    
    # Get application version
    local app_version="unknown"
    if [ -f "${APP_DIR}/package.json" ]; then
        app_version=$(jq -r '.version' "${APP_DIR}/package.json" 2>/dev/null || echo "unknown")
    fi
    
    # Get git information if available
    local git_hash="unknown"
    local git_branch="unknown"
    if [ -d "${APP_DIR}/.git" ]; then
        git_hash=$(git -C "${APP_DIR}" rev-parse --short HEAD 2>/dev/null || echo "unknown")
        git_branch=$(git -C "${APP_DIR}" rev-parse --abbrev-ref HEAD 2>/dev/null || echo "unknown")
    fi
    
    # Get system information
    local node_version=$(node --version 2>/dev/null || echo "unknown")
    local npm_version=$(npm --version 2>/dev/null || echo "unknown")
    
    # Count files in backup
    local total_files=$(find "${APP_BACKUP_DIR}" -type f | wc -l)
    local total_size=$(du -sk "${APP_BACKUP_DIR}" | cut -f1)
    
    cat > "${APP_METADATA}" << EOF
{
    "application": {
        "name": "Rick and Morty API",
        "version": "${app_version}",
        "directory": "${APP_DIR}",
        "git": {
            "hash": "${git_hash}",
            "branch": "${git_branch}"
        }
    },
    "system": {
        "node_version": "${node_version}",
        "npm_version": "${npm_version}",
        "hostname": "$(hostname)"
    },
    "backup": {
        "timestamp": $(date +%s),
        "total_files": ${total_files},
        "total_size_kb": ${total_size},
        "includes_docker_volumes": ${BACKUP_DOCKER_VOLUMES}
    },
    "configuration": {
        "included_files": ${#APP_BACKUP_INCLUDE[@]},
        "excluded_patterns": ${#APP_BACKUP_EXCLUDE[@]}
    }
}
EOF
    
    log_success "Application metadata generated"
    return 0
}

# Function to verify application backup
verify_app_backup() {
    log_info "Verifying application backup..."
    
    # Check if backup directory has content
    if [ ! -d "${APP_BACKUP_DIR}" ]; then
        log_error "Application backup directory not found"
        return 1
    fi
    
    if [ -z "$(ls -A "${APP_BACKUP_DIR}")" ]; then
        log_error "Application backup directory is empty"
        return 1
    fi
    
    # Check for essential files
    local essential_files=("manifest.txt" "package.json")
    for essential_file in "${essential_files[@]}"; do
        if [ ! -f "${APP_BACKUP_DIR}/${essential_file}" ]; then
            log_warning "Essential file not found in backup: ${essential_file}"
        fi
    done
    
    # Create checksums for important files
    log_info "Creating backup checksums..."
    find "${APP_BACKUP_DIR}" -type f -name "*.json" -o -name "*.yml" -o -name "*.yaml" -o -name "Dockerfile" -o -name "*.env*" | \
        while read -r file; do
            sha256sum "$file" >> "${APP_BACKUP_DIR}/checksums.sha256"
        done
    
    log_success "Application backup verification passed"
    return 0
}

# Main function
main() {
    log_info "=== Starting Application Backup ==="
    
    # Backup application files
    if ! backup_application_files; then
        log_error "Application files backup failed"
        return 1
    fi
    
    # Backup Docker volumes
    if ! backup_docker_volumes; then
        log_error "Docker volumes backup failed"
        return 1
    fi
    
    # Backup application logs
    backup_application_logs
    
    # Generate metadata
    if ! generate_app_metadata; then
        log_error "Failed to generate application metadata"
        return 1
    fi
    
    # Verify backup
    if ! verify_app_backup; then
        log_error "Application backup verification failed"
        return 1
    fi
    
    log_info "=== Application Backup Completed ==="
    return 0
}

# Run main function
main "$@"