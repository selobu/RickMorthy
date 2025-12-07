#!/bin/bash

# Backup configuration for Rick and Morty API

# Base directories
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"

# Backup settings
BACKUP_BASE_DIR="${BACKUP_BASE_DIR:-/var/backups/rickmorty}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
MIN_DISK_SPACE_MB="${MIN_DISK_SPACE_MB:-1024}"  # Minimum 1GB free space

# Component backup settings
BACKUP_DATABASE="${BACKUP_DATABASE:-true}"
BACKUP_REDIS="${BACKUP_REDIS:-true}"
BACKUP_APPLICATION="${BACKUP_APPLICATION:-true}"
BACKUP_DOCKER_VOLUMES="${BACKUP_DOCKER_VOLUMES:-true}"

# Database settings
POSTGRES_HOST="${POSTGRES_HOST:-localhost}"
POSTGRES_PORT="${POSTGRES_PORT:-5432}"
POSTGRES_USER="${POSTGRES_USER:-rickmorty}"
POSTGRES_DB="${POSTGRES_DB:-rickmorty_db}"
POSTGRES_BACKUP_FORMAT="${POSTGRES_BACKUP_FORMAT:-custom}"  # custom, plain, directory
POSTGRES_COMPRESSION="${POSTGRES_COMPRESSION:-9}"  # 0-9, 9 is maximum compression

# Redis settings
REDIS_HOST="${REDIS_HOST:-localhost}"
REDIS_PORT="${REDIS_PORT:-6379}"
REDIS_BACKUP_MODE="${REDIS_BACKUP_MODE:-rdb}"  # rdb, aof, both

# Application settings
APP_BACKUP_INCLUDE=(
    "${APP_DIR}/.env"
    "${APP_DIR}/.env.example"
    "${APP_DIR}/.env.test"
    "${APP_DIR}/docker-compose.yml"
    "${APP_DIR}/docker-compose.prod.yml"
    "${APP_DIR}/docker-compose.override.yml"
    "${APP_DIR}/Dockerfile"
    "${APP_DIR}/package.json"
    "${APP_DIR}/tsconfig.json"
    "${APP_DIR}/jest.config.js"
    "${APP_DIR}/nodemon.json"
    "${APP_DIR}/.eslintrc.js"
    "${APP_DIR}/.prettierrc"
)

APP_BACKUP_EXCLUDE=(
    "${APP_DIR}/node_modules"
    "${APP_DIR}/dist"
    "${APP_DIR}/.git"
    "${APP_DIR}/.dockerignore"
    "${APP_DIR}/.env.local"
)

# Docker settings
DOCKER_COMPOSE_FILE="${APP_DIR}/docker-compose.yml"
DOCKER_VOLUMES=(
    "rickmorty_postgres_data"
    "rickmorty_redis_data"
)

# Notification settings
NOTIFICATIONS_ENABLED="${NOTIFICATIONS_ENABLED:-true}"
NOTIFICATION_EMAIL="${NOTIFICATION_EMAIL:-admin@example.com}"
NOTIFICATION_SLACK_WEBHOOK="${NOTIFICATION_SLACK_WEBHOOK:-}"
NOTIFICATION_TEAMS_WEBHOOK="${NOTIFICATION_TEAMS_WEBHOOK:-}"

# Cleanup settings
CLEANUP_FAILED_BACKUPS="${CLEANUP_FAILED_BACKUPS:-false}"

# Encryption settings (optional)
ENCRYPT_BACKUPS="${ENCRYPT_BACKUPS:-false}"
ENCRYPTION_KEY_FILE="${ENCRYPTION_KEY_FILE:-/etc/backup/encryption.key}"
ENCRYPTION_ALGORITHM="${ENCRYPTION_ALGORITHM:-aes-256-cbc}"

# Remote backup settings (optional)
REMOTE_BACKUP_ENABLED="${REMOTE_BACKUP_ENABLED:-false}"
REMOTE_BACKUP_TYPE="${REMOTE_BACKUP_TYPE:-s3}"  # s3, scp, rsync, azure, gcs
REMOTE_BACKUP_PATH="${REMOTE_BACKUP_PATH:-}"
REMOTE_RETENTION_DAYS="${REMOTE_RETENTION_DAYS:-90}"

# S3 settings (if using S3)
AWS_ACCESS_KEY_ID="${AWS_ACCESS_KEY_ID:-}"
AWS_SECRET_ACCESS_KEY="${AWS_SECRET_ACCESS_KEY:-}"
AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION:-us-east-1}"
S3_BUCKET="${S3_BUCKET:-}"
S3_PREFIX="${S3_PREFIX:-rickmorty-backups}"

# Logging settings
LOG_LEVEL="${LOG_LEVEL:-INFO}"  # DEBUG, INFO, WARNING, ERROR
LOG_DIR="${LOG_DIR:-/var/log/backup}"
LOG_RETENTION_DAYS="${LOG_RETENTION_DAYS:-90}"

# Validation functions
validate_config() {
    local errors=()
    
    # Check backup directory
    if [ ! -d "${BACKUP_BASE_DIR}" ]; then
        mkdir -p "${BACKUP_BASE_DIR}" || errors+=("Cannot create backup directory: ${BACKUP_BASE_DIR}")
    fi
    
    # Check write permissions
    if [ ! -w "${BACKUP_BASE_DIR}" ]; then
        errors+=("No write permission for backup directory: ${BACKUP_BASE_DIR}")
    fi
    
    # Check disk space
    local available_mb=$(df -m "${BACKUP_BASE_DIR}" | tail -1 | awk '{print $4}')
    if [ $available_mb -lt $MIN_DISK_SPACE_MB ]; then
        errors+=("Insufficient disk space. Available: ${available_mb}MB, Required: ${MIN_DISK_SPACE_MB}MB")
    fi
    
    # Validate database settings if backing up database
    if [ "${BACKUP_DATABASE}" = "true" ]; then
        if [ -z "${POSTGRES_PASSWORD:-}" ]; then
            errors+=("POSTGRES_PASSWORD is required for database backup")
        fi
    fi
    
    # Validate Redis settings if backing up Redis
    if [ "${BACKUP_REDIS}" = "true" ]; then
        if [ -z "${REDIS_PASSWORD:-}" ]; then
            log_warning "REDIS_PASSWORD not set, Redis backup may fail if authentication is required"
        fi
    fi
    
    # Validate encryption settings if enabled
    if [ "${ENCRYPT_BACKUPS}" = "true" ]; then
        if [ ! -f "${ENCRYPTION_KEY_FILE}" ]; then
            errors+=("Encryption key file not found: ${ENCRYPTION_KEY_FILE}")
        fi
    fi
    
    # Validate remote backup settings if enabled
    if [ "${REMOTE_BACKUP_ENABLED}" = "true" ]; then
        case "${REMOTE_BACKUP_TYPE}" in
            s3)
                if [ -z "${AWS_ACCESS_KEY_ID}" ] || [ -z "${AWS_SECRET_ACCESS_KEY}" ] || [ -z "${S3_BUCKET}" ]; then
                    errors+=("AWS credentials and S3 bucket required for S3 backup")
                fi
                ;;
            scp|rsync)
                if [ -z "${REMOTE_BACKUP_PATH}" ]; then
                    errors+=("REMOTE_BACKUP_PATH required for ${REMOTE_BACKUP_TYPE} backup")
                fi
                ;;
            *)
                errors+=("Unsupported remote backup type: ${REMOTE_BACKUP_TYPE}")
                ;;
        esac
    fi
    
    # Return error count
    if [ ${#errors[@]} -gt 0 ]; then
        for error in "${errors[@]}"; do
            log_error "Configuration error: ${error}"
        done
        return 1
    fi
    
    return 0
}

# Load environment-specific configuration
load_env_config() {
    local env_file="${SCRIPT_DIR}/config/.env"
    
    if [ -f "${env_file}" ]; then
        log_info "Loading environment configuration from ${env_file}"
        # Use while read to handle values with spaces
        while IFS='=' read -r key value || [ -n "$key" ]; do
            # Skip comments and empty lines
            [[ $key =~ ^#.*$ ]] || [[ -z $key ]] && continue
            # Remove quotes from value
            value="${value%\"}"
            value="${value#\"}"
            value="${value%\'}"
            value="${value#\'}"
            # Export variable
            export "$key=$value"
        done < "${env_file}"
    fi
}

# Initialize configuration
init_config() {
    load_env_config
    validate_config
}

# Export functions
export -f validate_config
export -f load_env_config
export -f init_config