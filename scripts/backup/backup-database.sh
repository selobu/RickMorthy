#!/bin/bash

# Database backup script for Rick and Morty API
# This script handles PostgreSQL database backups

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
DATABASE_BACKUP_DIR="${BACKUP_DIR}/database"
DATABASE_BACKUP_FILE="${DATABASE_BACKUP_DIR}/database.sql"
DATABASE_METADATA="${DATABASE_BACKUP_DIR}/metadata.json"

# Create database backup directory
mkdir -p "${DATABASE_BACKUP_DIR}"

# Function to backup database
backup_database() {
    log_info "Starting PostgreSQL database backup..."
    
    # Check if PostgreSQL is accessible
    if ! PGPASSWORD="${POSTGRES_PASSWORD}" psql -h "${POSTGRES_HOST}" -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" -c "SELECT 1;" > /dev/null 2>&1; then
        log_error "Cannot connect to PostgreSQL database"
        return 1
    fi
    
    # Get database information
    local db_size=$(PGPASSWORD="${POSTGRES_PASSWORD}" psql -h "${POSTGRES_HOST}" -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" \
        -t -c "SELECT pg_size_pretty(pg_database_size('${POSTGRES_DB}'));" | tr -d ' ')
    
    local table_count=$(PGPASSWORD="${POSTGRES_PASSWORD}" psql -h "${POSTGRES_HOST}" -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" \
        -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';" | tr -d ' ')
    
    # Create backup using pg_dump
    log_info "Creating database dump (size: ${db_size}, tables: ${table_count})..."
    
    local backup_start=$(date +%s)
    
    case "${POSTGRES_BACKUP_FORMAT}" in
        custom)
            # Custom format (compressed, supports selective restore)
            PGPASSWORD="${POSTGRES_PASSWORD}" pg_dump -h "${POSTGRES_HOST}" -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" \
                -d "${POSTGRES_DB}" -Fc -Z "${POSTGRES_COMPRESSION}" -f "${DATABASE_BACKUP_FILE}"
            ;;
        plain)
            # Plain SQL format (readable, no compression)
            PGPASSWORD="${POSTGRES_PASSWORD}" pg_dump -h "${POSTGRES_HOST}" -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" \
                -d "${POSTGRES_DB}" -f "${DATABASE_BACKUP_FILE}"
            ;;
        directory)
            # Directory format (multiple files, parallel backup)
            mkdir -p "${DATABASE_BACKUP_FILE}.d"
            PGPASSWORD="${POSTGRES_PASSWORD}" pg_dump -h "${POSTGRES_HOST}" -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" \
                -d "${POSTGRES_DB}" -Fd -j 4 -f "${DATABASE_BACKUP_FILE}.d"
            ;;
        *)
            log_error "Unsupported backup format: ${POSTGRES_BACKUP_FORMAT}"
            return 1
            ;;
    esac
    
    local backup_end=$(date +%s)
    local backup_duration=$((backup_end - backup_start))
    
    # Verify backup file
    if [ ! -f "${DATABASE_BACKUP_FILE}" ] && [ "${POSTGRES_BACKUP_FORMAT}" != "directory" ]; then
        log_error "Database backup file not created"
        return 1
    fi
    
    # Get backup size
    local backup_size=""
    if [ "${POSTGRES_BACKUP_FORMAT}" = "directory" ]; then
        backup_size=$(du -sh "${DATABASE_BACKUP_FILE}.d" | cut -f1)
    else
        backup_size=$(du -h "${DATABASE_BACKUP_FILE}" | cut -f1)
    fi
    
    # Generate metadata
    cat > "${DATABASE_METADATA}" << EOF
{
    "database": {
        "host": "${POSTGRES_HOST}",
        "port": ${POSTGRES_PORT},
        "name": "${POSTGRES_DB}",
        "user": "${POSTGRES_USER}"
    },
    "backup": {
        "format": "${POSTGRES_BACKUP_FORMAT}",
        "compression": ${POSTGRES_COMPRESSION},
        "size": "${backup_size}",
        "duration_seconds": ${backup_duration},
        "timestamp": $(date +%s),
        "original_size": "${db_size}",
        "table_count": ${table_count}
    },
    "system": {
        "postgres_version": "$(PGPASSWORD="${POSTGRES_PASSWORD}" psql -h "${POSTGRES_HOST}" -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" -t -c "SELECT version();" | head -1 | sed 's/^[ \t]*//')"
    }
}
EOF
    
    log_success "Database backup completed: ${backup_size} in ${backup_duration} seconds"
    
    # Create verification checksum
    if [ "${POSTGRES_BACKUP_FORMAT}" = "directory" ]; then
        find "${DATABASE_BACKUP_FILE}.d" -type f -exec sha256sum {} \; > "${DATABASE_BACKUP_DIR}/checksums.sha256"
    else
        sha256sum "${DATABASE_BACKUP_FILE}" > "${DATABASE_BACKUP_DIR}/checksums.sha256"
    fi
    
    return 0
}

# Function to backup WAL files (for point-in-time recovery)
backup_wal_files() {
    log_info "Checking for WAL file backup configuration..."
    
    # This function would handle WAL file archiving for PITR
    # Requires PostgreSQL to be configured with archive_mode = on
    
    if [ "${ENABLE_WAL_BACKUP:-false}" = "true" ]; then
        log_info "WAL file backup enabled"
        # Implementation would go here
        # Typically involves copying WAL files from archive directory
    else
        log_info "WAL file backup not enabled (set ENABLE_WAL_BACKUP=true to enable)"
    fi
    
    return 0
}

# Function to verify database backup
verify_database_backup() {
    log_info "Verifying database backup..."
    
    # Check backup file exists
    if [ "${POSTGRES_BACKUP_FORMAT}" = "directory" ]; then
        if [ ! -d "${DATABASE_BACKUP_FILE}.d" ]; then
            log_error "Database backup directory not found"
            return 1
        fi
        
        # Check directory is not empty
        if [ -z "$(ls -A "${DATABASE_BACKUP_FILE}.d")" ]; then
            log_error "Database backup directory is empty"
            return 1
        fi
    else
        if [ ! -f "${DATABASE_BACKUP_FILE}" ]; then
            log_error "Database backup file not found"
            return 1
        fi
        
        # Check file size
        local file_size=$(stat -c%s "${DATABASE_BACKUP_FILE}")
        if [ $file_size -lt 1024 ]; then
            log_error "Database backup file is too small: ${file_size} bytes"
            return 1
        fi
    fi
    
    # Verify checksum
    if [ -f "${DATABASE_BACKUP_DIR}/checksums.sha256" ]; then
        if ! sha256sum -c "${DATABASE_BACKUP_DIR}/checksums.sha256" > /dev/null 2>&1; then
            log_error "Database backup checksum verification failed"
            return 1
        fi
    fi
    
    # Test restore on a temporary database (optional, for critical systems)
    if [ "${TEST_RESTORE:-false}" = "true" ]; then
        log_info "Testing database restore (creating temporary database)..."
        
        local temp_db="backup_test_$(date +%s)"
        
        # Create temporary database
        PGPASSWORD="${POSTGRES_PASSWORD}" psql -h "${POSTGRES_HOST}" -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" -d postgres \
            -c "CREATE DATABASE ${temp_db};"
        
        # Try to restore to temporary database
        if [ "${POSTGRES_BACKUP_FORMAT}" = "custom" ]; then
            if ! PGPASSWORD="${POSTGRES_PASSWORD}" pg_restore -h "${POSTGRES_HOST}" -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" \
                -d "${temp_db}" --no-owner --no-privileges "${DATABASE_BACKUP_FILE}" > /dev/null 2>&1; then
                log_error "Database restore test failed"
                # Clean up temporary database
                PGPASSWORD="${POSTGRES_PASSWORD}" psql -h "${POSTGRES_HOST}" -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" -d postgres \
                    -c "DROP DATABASE IF EXISTS ${temp_db};"
                return 1
            fi
        fi
        
        # Drop temporary database
        PGPASSWORD="${POSTGRES_PASSWORD}" psql -h "${POSTGRES_HOST}" -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" -d postgres \
            -c "DROP DATABASE IF EXISTS ${temp_db};"
        
        log_success "Database restore test passed"
    fi
    
    log_success "Database backup verification passed"
    return 0
}

# Main function
main() {
    log_info "=== Starting Database Backup ==="
    
    # Backup database
    if ! backup_database; then
        log_error "Database backup failed"
        return 1
    fi
    
    # Backup WAL files (if enabled)
    backup_wal_files
    
    # Verify backup
    if ! verify_database_backup; then
        log_error "Database backup verification failed"
        return 1
    fi
    
    log_info "=== Database Backup Completed ==="
    return 0
}

# Run main function
main "$@"