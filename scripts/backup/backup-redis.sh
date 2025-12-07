#!/bin/bash

# Redis backup script for Rick and Morty API
# This script handles Redis database backups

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
REDIS_BACKUP_DIR="${BACKUP_DIR}/redis"
REDIS_BACKUP_FILE="${REDIS_BACKUP_DIR}/redis.rdb"
REDIS_AOF_FILE="${REDIS_BACKUP_DIR}/appendonly.aof"
REDIS_METADATA="${REDIS_BACKUP_DIR}/metadata.json"

# Create Redis backup directory
mkdir -p "${REDIS_BACKUP_DIR}"

# Function to check Redis connection
check_redis_connection() {
    log_info "Checking Redis connection..."
    
    local redis_cmd="redis-cli"
    local auth_cmd=""
    
    # Add authentication if password is set
    if [ -n "${REDIS_PASSWORD:-}" ]; then
        redis_cmd="redis-cli -a \"${REDIS_PASSWORD}\""
        auth_cmd="AUTH ${REDIS_PASSWORD}"
    fi
    
    # Try to connect and ping
    if ! eval "$redis_cmd" -h "${REDIS_HOST}" -p "${REDIS_PORT}" ping > /dev/null 2>&1; then
        log_error "Cannot connect to Redis at ${REDIS_HOST}:${REDIS_PORT}"
        return 1
    fi
    
    log_success "Redis connection successful"
    return 0
}

# Function to get Redis information
get_redis_info() {
    local redis_cmd="redis-cli"
    
    if [ -n "${REDIS_PASSWORD:-}" ]; then
        redis_cmd="redis-cli -a \"${REDIS_PASSWORD}\""
    fi
    
    eval "$redis_cmd" -h "${REDIS_HOST}" -p "${REDIS_PORT}" info > "${REDIS_BACKUP_DIR}/redis-info.txt"
    
    # Extract key information
    local redis_version=$(grep "^redis_version:" "${REDIS_BACKUP_DIR}/redis-info.txt" | cut -d: -f2)
    local used_memory=$(grep "^used_memory_human:" "${REDIS_BACKUP_DIR}/redis-info.txt" | cut -d: -f2)
    local total_keys=$(grep "^db0:keys=" "${REDIS_BACKUP_DIR}/redis-info.txt" | cut -d= -f2 | cut -d, -f1)
    local aof_enabled=$(grep "^aof_enabled:" "${REDIS_BACKUP_DIR}/redis-info.txt" | cut -d: -f2)
    
    echo "$redis_version|$used_memory|${total_keys:-0}|${aof_enabled:-0}"
}

# Function to backup Redis RDB file
backup_redis_rdb() {
    log_info "Starting Redis RDB backup..."
    
    local backup_start=$(date +%s)
    
    # Get Redis info
    local redis_info=$(get_redis_info)
    local redis_version=$(echo "$redis_info" | cut -d'|' -f1)
    local used_memory=$(echo "$redis_info" | cut -d'|' -f2)
    local total_keys=$(echo "$redis_info" | cut -d'|' -f3)
    
    # Save RDB file (synchronous save)
    log_info "Triggering Redis SAVE command (keys: ${total_keys}, memory: ${used_memory})..."
    
    local redis_cmd="redis-cli"
    if [ -n "${REDIS_PASSWORD:-}" ]; then
        redis_cmd="redis-cli -a \"${REDIS_PASSWORD}\""
    fi
    
    # Run SAVE command (blocks until complete)
    if ! eval "$redis_cmd" -h "${REDIS_HOST}" -p "${REDIS_PORT}" SAVE > /dev/null 2>&1; then
        log_error "Redis SAVE command failed"
        return 1
    fi
    
    # Find RDB file location
    local rdb_path=""
    if [ -f "/var/lib/redis/dump.rdb" ]; then
        rdb_path="/var/lib/redis/dump.rdb"
    elif [ -f "/data/dump.rdb" ]; then
        rdb_path="/data/dump.rdb"
    elif [ -f "./dump.rdb" ]; then
        rdb_path="./dump.rdb"
    else
        # Try to get dir from Redis config
        local config_dir=$(eval "$redis_cmd" -h "${REDIS_HOST}" -p "${REDIS_PORT}" CONFIG GET dir | grep -v "dir" | head -1)
        if [ -n "$config_dir" ] && [ -f "$config_dir/dump.rdb" ]; then
            rdb_path="$config_dir/dump.rdb"
        else
            log_error "Cannot find Redis RDB file"
            return 1
        fi
    fi
    
    # Copy RDB file to backup location
    log_info "Copying RDB file from: $rdb_path"
    cp "$rdb_path" "${REDIS_BACKUP_FILE}"
    
    local backup_end=$(date +%s)
    local backup_duration=$((backup_end - backup_start))
    
    # Get backup size
    local backup_size=$(du -h "${REDIS_BACKUP_FILE}" | cut -f1)
    
    # Generate metadata
    cat > "${REDIS_METADATA}" << EOF
{
    "redis": {
        "host": "${REDIS_HOST}",
        "port": ${REDIS_PORT},
        "version": "${redis_version}",
        "memory_used": "${used_memory}",
        "total_keys": ${total_keys}
    },
    "backup": {
        "mode": "rdb",
        "size": "${backup_size}",
        "duration_seconds": ${backup_duration},
        "timestamp": $(date +%s),
        "rdb_path": "${rdb_path}"
    }
}
EOF
    
    log_success "Redis RDB backup completed: ${backup_size} in ${backup_duration} seconds"
    return 0
}

# Function to backup Redis AOF file
backup_redis_aof() {
    log_info "Starting Redis AOF backup..."
    
    local backup_start=$(date +%s)
    
    # Find AOF file location
    local aof_path=""
    if [ -f "/var/lib/redis/appendonly.aof" ]; then
        aof_path="/var/lib/redis/appendonly.aof"
    elif [ -f "/data/appendonly.aof" ]; then
        aof_path="/data/appendonly.aof"
    elif [ -f "./appendonly.aof" ]; then
        aof_path="./appendonly.aof"
    else
        # Try to get appendfilename from Redis config
        local aof_filename=$(eval "redis-cli -h ${REDIS_HOST} -p ${REDIS_PORT} CONFIG GET appendfilename" | grep -v "appendfilename" | head -1)
        local config_dir=$(eval "redis-cli -h ${REDIS_HOST} -p ${REDIS_PORT} CONFIG GET dir" | grep -v "dir" | head -1)
        if [ -n "$config_dir" ] && [ -n "$aof_filename" ] && [ -f "$config_dir/$aof_filename" ]; then
            aof_path="$config_dir/$aof_filename"
        else
            log_warning "Cannot find Redis AOF file, skipping AOF backup"
            return 0
        fi
    fi
    
    # Copy AOF file to backup location
    log_info "Copying AOF file from: $aof_path"
    cp "$aof_path" "${REDIS_AOF_FILE}"
    
    local backup_end=$(date +%s)
    local backup_duration=$((backup_end - backup_start))
    
    # Get backup size
    local backup_size=$(du -h "${REDIS_AOF_FILE}" | cut -f1)
    
    # Update metadata
    if [ -f "${REDIS_METADATA}" ]; then
        # Read existing metadata and update
        local temp_file="${REDIS_METADATA}.tmp"
        jq '.backup.mode = "both" | .backup.aof_size = "'"${backup_size}"'" | .backup.aof_path = "'"${aof_path}"'"' \
            "${REDIS_METADATA}" > "$temp_file" && mv "$temp_file" "${REDIS_METADATA}"
    else
        cat > "${REDIS_METADATA}" << EOF
{
    "redis": {
        "host": "${REDIS_HOST}",
        "port": ${REDIS_PORT}
    },
    "backup": {
        "mode": "aof",
        "aof_size": "${backup_size}",
        "duration_seconds": ${backup_duration},
        "timestamp": $(date +%s),
        "aof_path": "${aof_path}"
    }
}
EOF
    fi
    
    log_success "Redis AOF backup completed: ${backup_size} in ${backup_duration} seconds"
    return 0
}

# Function to verify Redis backup
verify_redis_backup() {
    log_info "Verifying Redis backup..."
    
    # Check RDB file
    if [ "${REDIS_BACKUP_MODE}" = "rdb" ] || [ "${REDIS_BACKUP_MODE}" = "both" ]; then
        if [ ! -f "${REDIS_BACKUP_FILE}" ]; then
            log_error "Redis RDB backup file not found"
            return 1
        fi
        
        # Check file size
        local rdb_size=$(stat -c%s "${REDIS_BACKUP_FILE}")
        if [ $rdb_size -lt 100 ]; then
            log_error "Redis RDB backup file is too small: ${rdb_size} bytes"
            return 1
        fi
        
        # Check if it's a valid RDB file (starts with "REDIS")
        local file_header=$(head -c 5 "${REDIS_BACKUP_FILE}" | tr -d '\0')
        if [ "$file_header" != "REDIS" ]; then
            log_error "Redis RDB backup file has invalid header: $file_header"
            return 1
        fi
    fi
    
    # Check AOF file
    if [ "${REDIS_BACKUP_MODE}" = "aof" ] || [ "${REDIS_BACKUP_MODE}" = "both" ]; then
        if [ ! -f "${REDIS_AOF_FILE}" ]; then
            log_warning "Redis AOF backup file not found (may not be enabled)"
        else
            # Check AOF file size
            local aof_size=$(stat -c%s "${REDIS_AOF_FILE}")
            if [ $aof_size -eq 0 ]; then
                log_warning "Redis AOF backup file is empty"
            fi
        fi
    fi
    
    # Create checksum
    if [ -f "${REDIS_BACKUP_FILE}" ]; then
        sha256sum "${REDIS_BACKUP_FILE}" > "${REDIS_BACKUP_DIR}/checksums.sha256"
    fi
    
    if [ -f "${REDIS_AOF_FILE}" ]; then
        sha256sum "${REDIS_AOF_FILE}" >> "${REDIS_BACKUP_DIR}/checksums.sha256"
    fi
    
    log_success "Redis backup verification passed"
    return 0
}

# Main function
main() {
    log_info "=== Starting Redis Backup ==="
    
    # Check Redis connection
    if ! check_redis_connection; then
        log_error "Redis backup failed: cannot connect to Redis"
        return 1
    fi
    
    # Backup based on mode
    case "${REDIS_BACKUP_MODE}" in
        rdb)
            if ! backup_redis_rdb; then
                log_error "Redis RDB backup failed"
                return 1
            fi
            ;;
        aof)
            if ! backup_redis_aof; then
                log_error "Redis AOF backup failed"
                return 1
            fi
            ;;
        both)
            if ! backup_redis_rdb; then
                log_error "Redis RDB backup failed"
                return 1
            fi
            if ! backup_redis_aof; then
                log_warning "Redis AOF backup failed (continuing with RDB only)"
            fi
            ;;
        *)
            log_error "Unsupported Redis backup mode: ${REDIS_BACKUP_MODE}"
            return 1
            ;;
    esac
    
    # Verify backup
    if ! verify_redis_backup; then
        log_error "Redis backup verification failed"
        return 1
    fi
    
    log_info "=== Redis Backup Completed ==="
    return 0
}

# Run main function
main "$@"