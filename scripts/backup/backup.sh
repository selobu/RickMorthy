#!/bin/bash

# Main backup script for Rick and Morty API
# This script orchestrates the backup of database, Redis, and application data

set -euo pipefail

# Load configuration and utilities
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/config/backup-config.sh"
source "${SCRIPT_DIR}/utils/logging.sh"
source "${SCRIPT_DIR}/utils/notifications.sh"
source "${SCRIPT_DIR}/utils/health-check.sh"

# Initialize variables
BACKUP_START_TIME=$(date +%s)
BACKUP_ID="backup_$(date +%Y%m%d_%H%M%S)"
BACKUP_DIR="${BACKUP_BASE_DIR}/${BACKUP_ID}"
BACKUP_LOG="${BACKUP_DIR}/backup.log"
BACKUP_METADATA="${BACKUP_DIR}/metadata.json"

# Create backup directory
mkdir -p "${BACKUP_DIR}"
exec > >(tee -a "${BACKUP_LOG}") 2>&1

log_info "Starting backup: ${BACKUP_ID}"
log_info "Backup directory: ${BACKUP_DIR}"

# Function to handle cleanup on exit or error
cleanup() {
    local exit_code=$?
    local end_time=$(date +%s)
    local duration=$((end_time - BACKUP_START_TIME))
    
    if [ $exit_code -eq 0 ]; then
        log_success "Backup completed successfully in ${duration} seconds"
        send_notification "success" "Backup ${BACKUP_ID} completed successfully"
    else
        log_error "Backup failed with exit code ${exit_code} after ${duration} seconds"
        send_notification "failure" "Backup ${BACKUP_ID} failed with exit code ${exit_code}"
        
        # Clean up failed backup if configured
        if [ "${CLEANUP_FAILED_BACKUPS}" = "true" ]; then
            log_warning "Cleaning up failed backup directory: ${BACKUP_DIR}"
            rm -rf "${BACKUP_DIR}"
        fi
    fi
    
    # Generate backup report
    generate_backup_report
    
    exit $exit_code
}

# Trap signals for cleanup
trap cleanup EXIT INT TERM

# Generate backup metadata
generate_metadata() {
    cat > "${BACKUP_METADATA}" << EOF
{
    "backup_id": "${BACKUP_ID}",
    "start_time": "${BACKUP_START_TIME}",
    "system": {
        "hostname": "$(hostname)",
        "os": "$(uname -s)",
        "kernel": "$(uname -r)"
    },
    "application": {
        "name": "Rick and Morty API",
        "version": "$(node -p "require('${APP_DIR}/package.json').version" 2>/dev/null || echo "unknown")"
    },
    "components": {
        "database": ${BACKUP_DATABASE},
        "redis": ${BACKUP_REDIS},
        "application": ${BACKUP_APPLICATION},
        "docker_volumes": ${BACKUP_DOCKER_VOLUMES}
    },
    "retention_days": ${RETENTION_DAYS}
}
EOF
    log_info "Generated backup metadata"
}

# Run health checks before backup
run_health_checks() {
    log_info "Running pre-backup health checks"
    
    # Check disk space
    local available_space=$(df -k "${BACKUP_BASE_DIR}" | tail -1 | awk '{print $4}')
    local required_space=$((MIN_DISK_SPACE_MB * 1024))
    
    if [ $available_space -lt $required_space ]; then
        log_error "Insufficient disk space. Available: ${available_space}KB, Required: ${required_space}KB"
        return 1
    fi
    
    # Check if services are running
    if [ "${BACKUP_DATABASE}" = "true" ]; then
        if ! check_postgres_health; then
            log_error "PostgreSQL health check failed"
            return 1
        fi
    fi
    
    if [ "${BACKUP_REDIS}" = "true" ]; then
        if ! check_redis_health; then
            log_error "Redis health check failed"
            return 1
        fi
    fi
    
    log_success "All health checks passed"
    return 0
}

# Main backup execution
main() {
    log_info "=== Starting Rick and Morty API Backup ==="
    
    # Generate metadata
    generate_metadata
    
    # Run health checks
    if ! run_health_checks; then
        log_error "Health checks failed, aborting backup"
        exit 1
    fi
    
    # Backup database
    if [ "${BACKUP_DATABASE}" = "true" ]; then
        log_info "Starting database backup..."
        if "${SCRIPT_DIR}/backup-database.sh" "${BACKUP_DIR}"; then
            log_success "Database backup completed"
        else
            log_error "Database backup failed"
            exit 1
        fi
    fi
    
    # Backup Redis
    if [ "${BACKUP_REDIS}" = "true" ]; then
        log_info "Starting Redis backup..."
        if "${SCRIPT_DIR}/backup-redis.sh" "${BACKUP_DIR}"; then
            log_success "Redis backup completed"
        else
            log_error "Redis backup failed"
            exit 1
        fi
    fi
    
    # Backup application data
    if [ "${BACKUP_APPLICATION}" = "true" ]; then
        log_info "Starting application backup..."
        if "${SCRIPT_DIR}/backup-app.sh" "${BACKUP_DIR}"; then
            log_success "Application backup completed"
        else
            log_error "Application backup failed"
            exit 1
        fi
    fi
    
    # Backup Docker volumes
    if [ "${BACKUP_DOCKER_VOLUMES}" = "true" ]; then
        log_info "Starting Docker volumes backup..."
        if "${SCRIPT_DIR}/backup-docker-volumes.sh" "${BACKUP_DIR}"; then
            log_success "Docker volumes backup completed"
        else
            log_error "Docker volumes backup failed"
            exit 1
        fi
    fi
    
    # Verify backup integrity
    log_info "Verifying backup integrity..."
    if "${SCRIPT_DIR}/verify-backup.sh" "${BACKUP_DIR}"; then
        log_success "Backup verification passed"
    else
        log_error "Backup verification failed"
        exit 1
    fi
    
    # Calculate backup size
    local backup_size=$(du -sh "${BACKUP_DIR}" | cut -f1)
    log_info "Backup size: ${backup_size}"
    
    # Clean up old backups
    log_info "Cleaning up old backups..."
    if "${SCRIPT_DIR}/cleanup-old-backups.sh"; then
        log_success "Old backups cleanup completed"
    else
        log_warning "Old backups cleanup failed (non-critical)"
    fi
    
    log_info "=== Backup ${BACKUP_ID} Completed Successfully ==="
}

# Generate backup report
generate_backup_report() {
    local end_time=$(date +%s)
    local duration=$((end_time - BACKUP_START_TIME))
    local backup_size=$(du -sh "${BACKUP_DIR}" 2>/dev/null | cut -f1 || echo "0B")
    
    cat > "${BACKUP_DIR}/report.txt" << EOF
Backup Report
=============
Backup ID: ${BACKUP_ID}
Start Time: $(date -d @${BACKUP_START_TIME})
End Time: $(date -d @${end_time})
Duration: ${duration} seconds
Backup Size: ${backup_size}
Status: $([ $? -eq 0 ] && echo "SUCCESS" || echo "FAILED")

Components Backed Up:
- Database: ${BACKUP_DATABASE}
- Redis: ${BACKUP_REDIS}
- Application: ${BACKUP_APPLICATION}
- Docker Volumes: ${BACKUP_DOCKER_VOLUMES}

Backup Location: ${BACKUP_DIR}
Log File: ${BACKUP_LOG}
Metadata: ${BACKUP_METADATA}

Health Check Results:
$(cat "${BACKUP_DIR}/health-check.log" 2>/dev/null || echo "No health check log")

Verification Results:
$(cat "${BACKUP_DIR}/verification.log" 2>/dev/null || echo "No verification log")
EOF
    
    log_info "Backup report generated: ${BACKUP_DIR}/report.txt"
}

# Run main function
main "$@"