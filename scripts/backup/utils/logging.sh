#!/bin/bash

# Logging utilities for backup scripts

# Color codes for terminal output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Log levels
LOG_DEBUG=0
LOG_INFO=1
LOG_WARNING=2
LOG_ERROR=3

# Default log level
LOG_LEVEL=${LOG_LEVEL:-$LOG_INFO}

# Log file
LOG_FILE="${LOG_FILE:-/var/log/backup/backup.log}"

# Ensure log directory exists
ensure_log_dir() {
    local log_dir=$(dirname "${LOG_FILE}")
    if [ ! -d "${log_dir}" ]; then
        mkdir -p "${log_dir}" || {
            echo "ERROR: Cannot create log directory: ${log_dir}" >&2
            return 1
        }
    fi
}

# Get current timestamp
get_timestamp() {
    date '+%Y-%m-%d %H:%M:%S'
}

# Get log level name
get_log_level_name() {
    case $1 in
        $LOG_DEBUG) echo "DEBUG" ;;
        $LOG_INFO) echo "INFO" ;;
        $LOG_WARNING) echo "WARNING" ;;
        $LOG_ERROR) echo "ERROR" ;;
        *) echo "UNKNOWN" ;;
    esac
}

# Convert string log level to numeric
get_log_level_numeric() {
    case $(echo "$1" | tr '[:lower:]' '[:upper:]') in
        "DEBUG") echo $LOG_DEBUG ;;
        "INFO") echo $LOG_INFO ;;
        "WARNING") echo $LOG_WARNING ;;
        "ERROR") echo $LOG_ERROR ;;
        *) echo $LOG_INFO ;;
    esac
}

# Initialize logging
init_logging() {
    ensure_log_dir || return 1
    
    # Convert string log level to numeric if needed
    if [[ "$LOG_LEVEL" =~ ^[0-9]+$ ]]; then
        # Already numeric
        :
    else
        LOG_LEVEL=$(get_log_level_numeric "$LOG_LEVEL")
    fi
    
    log_info "Logging initialized. Level: $(get_log_level_name $LOG_LEVEL), File: ${LOG_FILE}"
}

# Write to log file
write_log() {
    local level=$1
    local message=$2
    local timestamp=$(get_timestamp)
    local level_name=$(get_log_level_name $level)
    
    # Write to file
    echo "[${timestamp}] [${level_name}] ${message}" >> "${LOG_FILE}"
    
    # Also write to console based on log level
    if [ $level -ge $LOG_WARNING ]; then
        # Always show warnings and errors
        case $level in
            $LOG_WARNING)
                echo -e "${YELLOW}[WARNING]${NC} ${message}" >&2
                ;;
            $LOG_ERROR)
                echo -e "${RED}[ERROR]${NC} ${message}" >&2
                ;;
            *)
                echo "[${level_name}] ${message}"
                ;;
        esac
    elif [ $level -ge $LOG_LEVEL ]; then
        # Show debug/info based on configured level
        case $level in
            $LOG_DEBUG)
                echo -e "${BLUE}[DEBUG]${NC} ${message}"
                ;;
            $LOG_INFO)
                echo -e "${GREEN}[INFO]${NC} ${message}"
                ;;
            *)
                echo "[${level_name}] ${message}"
                ;;
        esac
    fi
}

# Log functions
log_debug() {
    if [ $LOG_LEVEL -le $LOG_DEBUG ]; then
        write_log $LOG_DEBUG "$*"
    fi
}

log_info() {
    if [ $LOG_LEVEL -le $LOG_INFO ]; then
        write_log $LOG_INFO "$*"
    fi
}

log_warning() {
    write_log $LOG_WARNING "$*"
}

log_error() {
    write_log $LOG_ERROR "$*"
}

# Log with context (component, operation)
log_with_context() {
    local component=$1
    local operation=$2
    local message=$3
    local level=${4:-$LOG_INFO}
    
    local context="[${component}] [${operation}]"
    write_log $level "${context} ${message}"
}

# Log command execution
log_command() {
    local command="$*"
    log_debug "Executing: ${command}"
    
    # Execute command and capture output
    local output
    output=$(eval "$command" 2>&1)
    local exit_code=$?
    
    if [ $exit_code -eq 0 ]; then
        log_debug "Command succeeded: ${command}"
        if [ -n "$output" ]; then
            log_debug "Output: ${output}"
        fi
    else
        log_error "Command failed (exit code: ${exit_code}): ${command}"
        if [ -n "$output" ]; then
            log_error "Error output: ${output}"
        fi
    fi
    
    return $exit_code
}

# Log section start/end
log_section_start() {
    local section=$1
    log_info "=== Starting: ${section} ==="
}

log_section_end() {
    local section=$1
    local status=$2
    local message=$3
    
    case $status in
        "success")
            log_info "=== Completed successfully: ${section} ==="
            ;;
        "warning")
            log_warning "=== Completed with warnings: ${section} ==="
            ;;
        "error")
            log_error "=== Failed: ${section} ==="
            ;;
        *)
            log_info "=== Completed: ${section} ==="
            ;;
    esac
    
    if [ -n "$message" ]; then
        log_info "Details: ${message}"
    fi
}

# Log performance metrics
log_performance() {
    local operation=$1
    local start_time=$2
    local end_time=$3
    
    local duration=$((end_time - start_time))
    local duration_seconds=$((duration / 1000000))
    local duration_ms=$((duration % 1000000 / 1000))
    
    log_info "Performance: ${operation} took ${duration_seconds}.${duration_ms}s"
}

# Rotate log files
rotate_logs() {
    local max_size_mb=${1:-10}  # Default 10MB
    local max_files=${2:-5}     # Keep 5 rotated files
    
    if [ ! -f "${LOG_FILE}" ]; then
        return 0
    fi
    
    local file_size_mb=$(du -m "${LOG_FILE}" | cut -f1)
    
    if [ $file_size_mb -ge $max_size_mb ]; then
        log_info "Rotating log file (size: ${file_size_mb}MB)"
        
        # Rotate existing files
        for i in $(seq $((max_files - 1)) -1 1); do
            local old_file="${LOG_FILE}.${i}"
            local new_file="${LOG_FILE}.$((i + 1))"
            
            if [ -f "$old_file" ]; then
                mv "$old_file" "$new_file" 2>/dev/null
            fi
        done
        
        # Rotate current log
        mv "${LOG_FILE}" "${LOG_FILE}.1" 2>/dev/null
        
        # Create new log file
        touch "${LOG_FILE}"
        
        log_info "Log rotation completed"
    fi
}

# Clean old log files
clean_old_logs() {
    local retention_days=${1:-30}
    local log_dir=$(dirname "${LOG_FILE}")
    
    log_info "Cleaning log files older than ${retention_days} days"
    
    find "${log_dir}" -name "*.log.*" -type f -mtime +${retention_days} -delete 2>/dev/null
    local deleted_count=$?
    
    if [ $deleted_count -eq 0 ]; then
        log_info "Old log files cleaned"
    else
        log_debug "No old log files to clean"
    fi
}

# Export functions
export -f ensure_log_dir
export -f get_timestamp
export -f get_log_level_name
export -f get_log_level_numeric
export -f init_logging
export -f write_log
export -f log_debug
export -f log_info
export -f log_warning
export -f log_error
export -f log_with_context
export -f log_command
export -f log_section_start
export -f log_section_end
export -f log_performance
export -f rotate_logs
export -f clean_old_logs