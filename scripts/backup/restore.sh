#!/bin/bash

# Main restore script for Rick and Morty API
# This script orchestrates the restoration of database, Redis, and application data

set -euo pipefail

# Load configuration and utilities
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/config/backup-config.sh"
source "${SCRIPT_DIR}/utils/logging.sh"
source "${SCRIPT_DIR}/utils/notifications.sh"
source "${SCRIPT_DIR}/utils/health-check.sh"

# Initialize variables
RESTORE_START_TIME=$(date +%s)
RESTORE_LOG="/tmp/restore_$(date +%Y%m%d_%H%M%S).log"

# Parse command line arguments
BACKUP_DIR=""
RESTORE_DATABASE=false
RESTORE_REDIS=false
RESTORE_APPLICATION=false
RESTORE_FULL=false
BACKUP_FILE=""
FORCE=false
DRY_RUN=false

# Function to display usage
usage() {
    cat << EOF
Usage: $0 [OPTIONS]

Restore options for Rick and Morty API:

  --database                     Restore database only
  --redis                        Restore Redis only
  --application                  Restore application configuration only
  --full                         Full system restore (database + Redis + application)
  
  --backup-dir=DIR              Directory containing backup to restore from
  --backup-file=FILE            Specific backup file to restore (for single component)
  
  --force                       Force restore without confirmation
  --dry-run                     Show what would be restored without making changes
  --help                        Show this help message

Examples:
  $0 --full --backup-dir=/var/backups/rickmorty/backup_20231201_020000
  $0 --database --backup-file=/var/backups/rickmorty/backup_20231201_020000/database.sql
  $0 --redis --backup-file=/var/backups/rickmorty/backup_20231201_020000/redis.rdb

EOF
    exit 1
}

# Parse arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --database)
            RESTORE_DATABASE=true
            shift
            ;;
        --redis)
            RESTORE_REDIS=true
            shift
            ;;
        --application)
            RESTORE_APPLICATION=true
            shift
            ;;
        --full)
            RESTORE_FULL=true
            RESTORE_DATABASE=true
            RESTORE_REDIS=true
            RESTORE_APPLICATION=true
            shift
            ;;
        --backup-dir=*)
            BACKUP_DIR="${1#*=}"
            shift
            ;;
        --backup-file=*)
            BACKUP_FILE="${1#*=}"
            shift
            ;;
        --force)
            FORCE=true
            shift
            ;;
        --dry-run)
            DRY_RUN=true
            shift
            ;;
        --help)
            usage
            ;;
        *)
            log_error "Unknown option: $1"
            usage
            ;;
    esac
done

# Validate arguments
validate_arguments() {
    local errors=()
    
    # Check if any restore option is specified
    if [ "$RESTORE_DATABASE" = false ] && [ "$RESTORE_REDIS" = false ] && [ "$RESTORE_APPLICATION" = false ]; then
        errors+=("No restore option specified. Use --database, --redis, --application, or --full")
    fi
    
    # Check backup source
    if [ -n "$BACKUP_DIR" ] && [ -n "$BACKUP_FILE" ]; then
        errors+=("Cannot specify both --backup-dir and --backup-file")
    fi
    
    if [ -z "$BACKUP_DIR" ] && [ -z "$BACKUP_FILE" ]; then
        errors+=("Must specify either --backup-dir or --backup-file")
    fi
    
    # Validate backup directory
    if [ -n "$BACKUP_DIR" ] && [ ! -d "$BACKUP_DIR" ]; then
        errors+=("Backup directory not found: $BACKUP_DIR")
    fi
    
    # Validate backup file
    if [ -n "$BACKUP_FILE" ] && [ ! -f "$BACKUP_FILE" ]; then
        errors+=("Backup file not found: $BACKUP_FILE")
    fi
    
    # Check metadata for full restore
    if [ "$RESTORE_FULL" = true ] && [ -n "$BACKUP_DIR" ]; then
        if [ ! -f "$BACKUP_DIR/metadata.json" ]; then
            errors+=("Full restore requires metadata.json in backup directory")
        fi
    fi
    
    # Return error count
    if [ ${#errors[@]} -gt 0 ]; then
        for error in "${errors[@]}"; do
            log_error "Argument error: $error"
        done
        return 1
    fi
    
    return 0
}

# Function to confirm restore
confirm_restore() {
    if [ "$FORCE" = true ]; then
        return 0
    fi
    
    local components=""
    [ "$RESTORE_DATABASE" = true ] && components+="Database "
    [ "$RESTORE_REDIS" = true ] && components+="Redis "
    [ "$RESTORE_APPLICATION" = true ] && components+="Application "
    
    echo "================================================"
    echo "RESTORE CONFIRMATION"
    echo "================================================"
    echo "Components to restore: $components"
    echo "Backup source: ${BACKUP_DIR:-$BACKUP_FILE}"
    echo "Force mode: $FORCE"
    echo "Dry run: $DRY_RUN"
    echo "================================================"
    echo "WARNING: This will overwrite existing data!"
    echo "================================================"
    
    read -p "Are you sure you want to proceed? (yes/no): " -r
    echo
    if [[ ! $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
        log_info "Restore cancelled by user"
        exit 0
    fi
}

# Function to restore database
restore_database() {
    local backup_file=""
    
    if [ -n "$BACKUP_DIR" ]; then
        backup_file="$BACKUP_DIR/database.sql"
    else
        backup_file="$BACKUP_FILE"
    fi
    
    if [ ! -f "$backup_file" ]; then
        log_error "Database backup file not found: $backup_file"
        return 1
    fi
    
    log_info "Restoring database from: $backup_file"
    
    if [ "$DRY_RUN" = true ]; then
        log_info "[DRY RUN] Would restore database from $backup_file"
        return 0
    fi
    
    # Stop application if running
    log_info "Stopping application services..."
    docker-compose -f "$DOCKER_COMPOSE_FILE" stop app || true
    
    # Drop and recreate database
    log_info "Recreating database..."
    PGPASSWORD="$POSTGRES_PASSWORD" psql -h "$POSTGRES_HOST" -p "$POSTGRES_PORT" -U "$POSTGRES_USER" -d postgres \
        -c "DROP DATABASE IF EXISTS $POSTGRES_DB;" \
        -c "CREATE DATABASE $POSTGRES_DB;"
    
    # Restore database
    log_info "Restoring database data..."
    PGPASSWORD="$POSTGRES_PASSWORD" pg_restore -h "$POSTGRES_HOST" -p "$POSTGRES_PORT" -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
        --clean --if-exists --no-owner --no-privileges "$backup_file"
    
    # Start application
    log_info "Starting application services..."
    docker-compose -f "$DOCKER_COMPOSE_FILE" start app || true
    
    log_success "Database restore completed"
    return 0
}

# Function to restore Redis
restore_redis() {
    local backup_file=""
    
    if [ -n "$BACKUP_DIR" ]; then
        backup_file="$BACKUP_DIR/redis.rdb"
    else
        backup_file="$BACKUP_FILE"
    fi
    
    if [ ! -f "$backup_file" ]; then
        log_error "Redis backup file not found: $backup_file"
        return 1
    fi
    
    log_info "Restoring Redis from: $backup_file"
    
    if [ "$DRY_RUN" = true ]; then
        log_info "[DRY RUN] Would restore Redis from $backup_file"
        return 0
    fi
    
    # Stop Redis
    log_info "Stopping Redis..."
    docker-compose -f "$DOCKER_COMPOSE_FILE" stop redis || true
    
    # Copy backup file to Redis data directory
    local redis_data_dir="${APP_DIR}/data/redis"
    mkdir -p "$redis_data_dir"
    cp "$backup_file" "$redis_data_dir/dump.rdb"
    
    # Set correct permissions
    chmod 644 "$redis_data_dir/dump.rdb"
    
    # Start Redis
    log_info "Starting Redis..."
    docker-compose -f "$DOCKER_COMPOSE_FILE" start redis || true
    
    # Wait for Redis to be ready
    sleep 5
    
    # Verify Redis is running
    if redis-cli -h "$REDIS_HOST" -p "$REDIS_PORT" ping | grep -q "PONG"; then
        log_success "Redis restore completed"
        return 0
    else
        log_error "Redis restore verification failed"
        return 1
    fi
}

# Function to restore application
restore_application() {
    local backup_dir=""
    
    if [ -n "$BACKUP_DIR" ]; then
        backup_dir="$BACKUP_DIR/app"
    else
        log_error "Application restore requires --backup-dir option"
        return 1
    fi
    
    if [ ! -d "$backup_dir" ]; then
        log_error "Application backup directory not found: $backup_dir"
        return 1
    fi
    
    log_info "Restoring application from: $backup_dir"
    
    if [ "$DRY_RUN" = true ]; then
        log_info "[DRY RUN] Would restore application from $backup_dir"
        return 0
    fi
    
    # Restore configuration files
    log_info "Restoring configuration files..."
    for config_file in "${APP_BACKUP_INCLUDE[@]}"; do
        local backup_file="$backup_dir/$(basename "$config_file")"
        if [ -f "$backup_file" ]; then
            cp "$backup_file" "$config_file"
            log_info "Restored: $config_file"
        fi
    done
    
    # Restore Docker volumes if they exist
    if [ -d "$backup_dir/docker-volumes" ]; then
        log_info "Restoring Docker volumes..."
        for volume_dir in "$backup_dir/docker-volumes"/*; do
            local volume_name="$(basename "$volume_dir")"
            local target_dir="${APP_DIR}/data/$volume_name"
            
            mkdir -p "$target_dir"
            cp -r "$volume_dir"/* "$target_dir/"
            log_info "Restored Docker volume: $volume_name"
        done
    fi
    
    log_success "Application restore completed"
    return 0
}

# Function to verify backup before restore
verify_backup() {
    log_info "Verifying backup integrity..."
    
    if [ -n "$BACKUP_DIR" ]; then
        if [ ! -f "$BACKUP_DIR/verification.log" ]; then
            log_warning "No verification log found in backup directory"
            return 0
        fi
        
        local verification_result=$(grep -c "SUCCESS" "$BACKUP_DIR/verification.log" || echo "0")
        if [ "$verification_result" -eq 0 ]; then
            log_error "Backup verification failed according to verification.log"
            return 1
        fi
        
        log_success "Backup verification passed"
    fi
    
    return 0
}

# Main restore execution
main() {
    log_info "=== Starting Rick and Morty API Restore ==="
    
    # Validate arguments
    if ! validate_arguments; then
        exit 1
    fi
    
    # Confirm restore
    confirm_restore
    
    # Verify backup integrity
    if ! verify_backup; then
        log_error "Backup verification failed, aborting restore"
        exit 1
    fi
    
    # Restore database
    if [ "$RESTORE_DATABASE" = true ]; then
        log_info "Starting database restore..."
        if ! restore_database; then
            log_error "Database restore failed"
            exit 1
        fi
    fi
    
    # Restore Redis
    if [ "$RESTORE_REDIS" = true ]; then
        log_info "Starting Redis restore..."
        if ! restore_redis; then
            log_error "Redis restore failed"
            exit 1
        fi
    fi
    
    # Restore application
    if [ "$RESTORE_APPLICATION" = true ]; then
        log_info "Starting application restore..."
        if ! restore_application; then
            log_error "Application restore failed"
            exit 1
        fi
    fi
    
    # Run health checks after restore
    log_info "Running post-restore health checks..."
    if ! run_health_checks; then
        log_error "Post-restore health checks failed"
        exit 1
    fi
    
    local end_time=$(date +%s)
    local duration=$((end_time - RESTORE_START_TIME))
    
    log_success "=== Restore Completed Successfully in ${duration} seconds ==="
    send_notification "success" "System restore completed successfully"
}

# Run main function
main "$@"