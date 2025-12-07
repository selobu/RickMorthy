#!/bin/bash

# Cleanup old backups script for Rick and Morty API
# This script removes backups older than the retention period

set -euo pipefail

# Load configuration and utilities
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/config/backup-config.sh"
source "${SCRIPT_DIR}/utils/logging.sh"
source "${SCRIPT_DIR}/utils/notifications.sh"

# Default values
DRY_RUN="${DRY_RUN:-false}"
VERBOSE="${VERBOSE:-false}"
FORCE_CLEANUP="${FORCE_CLEANUP:-false}"

# Function to parse command line arguments
parse_arguments() {
    while [[ $# -gt 0 ]]; do
        case $1 in
            --dry-run)
                DRY_RUN=true
                shift
                ;;
            --verbose)
                VERBOSE=true
                shift
                ;;
            --force)
                FORCE_CLEANUP=true
                shift
                ;;
            --retention-days)
                if [[ -n $2 ]] && [[ $2 =~ ^[0-9]+$ ]]; then
                    RETENTION_DAYS=$2
                    shift 2
                else
                    log_error "Error: --retention-days requires a numeric argument"
                    exit 1
                fi
                ;;
            --help)
                show_help
                exit 0
                ;;
            *)
                log_error "Unknown option: $1"
                show_help
                exit 1
                ;;
        esac
    done
}

# Function to show help
show_help() {
    cat << EOF
Usage: $0 [OPTIONS]

Clean up old backups from the backup directory.

Options:
    --dry-run           Show what would be deleted without actually deleting
    --verbose           Show detailed information about each backup
    --force             Force cleanup even if there are warnings
    --retention-days N  Override the default retention period (${RETENTION_DAYS} days)
    --help              Show this help message

Examples:
    $0                     # Clean up backups older than ${RETENTION_DAYS} days
    $0 --dry-run           # Show what would be deleted
    $0 --retention-days 7  # Clean up backups older than 7 days
EOF
}

# Function to validate backup directory
validate_backup_directory() {
    if [ ! -d "${BACKUP_BASE_DIR}" ]; then
        log_error "Backup directory does not exist: ${BACKUP_BASE_DIR}"
        return 1
    fi
    
    if [ ! -w "${BACKUP_BASE_DIR}" ]; then
        log_error "No write permission for backup directory: ${BACKUP_BASE_DIR}"
        return 1
    fi
    
    return 0
}

# Function to get list of backups
get_backup_list() {
    local backup_list=()
    
    if [ -d "${BACKUP_BASE_DIR}" ]; then
        # Find directories that match backup pattern
        while IFS= read -r -d '' backup; do
            backup_list+=("$backup")
        done < <(find "${BACKUP_BASE_DIR}" -maxdepth 1 -type d -name "backup_*" -print0 | sort -z)
    fi
    
    echo "${backup_list[@]}"
}

# Function to calculate backup age in days
calculate_backup_age() {
    local backup_dir="$1"
    local backup_name=$(basename "$backup_dir")
    
    # Extract timestamp from backup name (format: backup_YYYYMMDD_HHMMSS)
    if [[ $backup_name =~ backup_([0-9]{8})_([0-9]{6}) ]]; then
        local backup_date="${BASH_REMATCH[1]}"
        local current_date=$(date +%Y%m%d)
        
        # Calculate days difference
        local backup_seconds=$(date -d "${backup_date:0:4}-${backup_date:4:2}-${backup_date:6:2}" +%s 2>/dev/null || echo 0)
        local current_seconds=$(date +%s)
        
        if [ $backup_seconds -gt 0 ]; then
            local age_days=$(( (current_seconds - backup_seconds) / 86400 ))
            echo $age_days
            return 0
        fi
    fi
    
    # If we can't parse the date from the name, use directory modification time
    local backup_mtime=$(stat -c %Y "$backup_dir" 2>/dev/null || echo 0)
    local current_time=$(date +%s)
    local age_days=$(( (current_time - backup_mtime) / 86400 ))
    
    echo $age_days
    return 0
}

# Function to get backup information
get_backup_info() {
    local backup_dir="$1"
    local metadata_file="${backup_dir}/metadata.json"
    
    local info=""
    
    if [ -f "$metadata_file" ]; then
        # Try to get info from metadata
        local backup_id=$(jq -r '.backup_id' "$metadata_file" 2>/dev/null || echo "unknown")
        local timestamp=$(jq -r '.start_time' "$metadata_file" 2>/dev/null || echo "0")
        local size=$(du -sh "$backup_dir" 2>/dev/null | cut -f1)
        
        if [ "$timestamp" != "0" ] && [ "$timestamp" != "null" ]; then
            local date_str=$(date -d "@$timestamp" "+%Y-%m-%d %H:%M:%S" 2>/dev/null || echo "unknown")
            info="${backup_id} | ${date_str} | ${size}"
        else
            info="$(basename "$backup_dir") | unknown date | ${size}"
        fi
    else
        # Fallback to directory info
        local size=$(du -sh "$backup_dir" 2>/dev/null | cut -f1)
        local mtime=$(stat -c %y "$backup_dir" 2>/dev/null | cut -d' ' -f1 || echo "unknown")
        info="$(basename "$backup_dir") | ${mtime} | ${size}"
    fi
    
    echo "$info"
}

# Function to check if backup should be kept
should_keep_backup() {
    local backup_dir="$1"
    local age_days="$2"
    
    # Always keep backups younger than retention period
    if [ $age_days -lt $RETENTION_DAYS ]; then
        echo "keep"
        return 0
    fi
    
    # Check for special backup markers
    local keep_file="${backup_dir}/KEEP"
    local metadata_file="${backup_dir}/metadata.json"
    
    # Check for KEEP file
    if [ -f "$keep_file" ]; then
        echo "keep_marker"
        return 0
    fi
    
    # Check for monthly backups (keep first backup of each month)
    if [ $age_days -le 365 ]; then  # Only consider backups from the last year
        local backup_name=$(basename "$backup_dir")
        if [[ $backup_name =~ backup_([0-9]{8})_([0-9]{6}) ]]; then
            local backup_date="${BASH_REMATCH[1]}"
            local year_month="${backup_date:0:6}"  # YYYYMM
            
            # Check if this is the first backup of this month
            local first_backup_of_month=$(find "${BACKUP_BASE_DIR}" -maxdepth 1 -type d -name "backup_${year_month}*" | sort | head -1)
            if [ "$(realpath "$backup_dir")" = "$(realpath "$first_backup_of_month")" ]; then
                echo "keep_monthly"
                return 0
            fi
        fi
    fi
    
    echo "delete"
    return 0
}

# Function to cleanup backup
cleanup_backup() {
    local backup_dir="$1"
    local reason="$2"
    
    if [ "$DRY_RUN" = "true" ]; then
        log_info "[DRY RUN] Would delete: $backup_dir (reason: $reason)"
        return 0
    fi
    
    log_info "Deleting backup: $backup_dir (reason: $reason)"
    
    # Try to delete the backup
    if rm -rf "$backup_dir"; then
        log_success "Successfully deleted backup: $(basename "$backup_dir")"
        return 0
    else
        log_error "Failed to delete backup: $(basename "$backup_dir")"
        return 1
    fi
}

# Function to cleanup old backups
cleanup_old_backups() {
    log_info "Starting cleanup of old backups..."
    log_info "Backup directory: ${BACKUP_BASE_DIR}"
    log_info "Retention period: ${RETENTION_DAYS} days"
    log_info "Dry run: ${DRY_RUN}"
    
    if [ "$DRY_RUN" = "true" ]; then
        log_info "Running in dry-run mode - no backups will be deleted"
    fi
    
    # Validate backup directory
    if ! validate_backup_directory; then
        log_error "Backup directory validation failed"
        return 1
    fi
    
    # Get list of backups
    local backup_list=($(get_backup_list))
    local total_backups=${#backup_list[@]}
    
    log_info "Found ${total_backups} backups"
    
    if [ $total_backups -eq 0 ]; then
        log_info "No backups found to clean up"
        return 0
    fi
    
    # Analyze each backup
    local backups_to_delete=()
    local backups_to_keep=()
    local delete_count=0
    local keep_count=0
    
    for backup_dir in "${backup_list[@]}"; do
        local age_days=$(calculate_backup_age "$backup_dir")
        local decision=$(should_keep_backup "$backup_dir" "$age_days")
        local backup_info=$(get_backup_info "$backup_dir")
        
        case "$decision" in
            keep)
                if [ "$VERBOSE" = "true" ]; then
                    log_info "KEEP: $backup_info (age: ${age_days} days)"
                fi
                backups_to_keep+=("$backup_dir")
                keep_count=$((keep_count + 1))
                ;;
            keep_marker)
                log_info "KEEP (marker): $backup_info (age: ${age_days} days)"
                backups_to_keep+=("$backup_dir")
                keep_count=$((keep_count + 1))
                ;;
            keep_monthly)
                log_info "KEEP (monthly): $backup_info (age: ${age_days} days)"
                backups_to_keep+=("$backup_dir")
                keep_count=$((keep_count + 1))
                ;;
            delete)
                if [ "$VERBOSE" = "true" ]; then
                    log_info "DELETE: $backup_info (age: ${age_days} days)"
                fi
                backups_to_delete+=("$backup_dir")
                delete_count=$((delete_count + 1))
                ;;
        esac
    done
    
    # Show summary
    log_info "Cleanup summary:"
    log_info "  Total backups: ${total_backups}"
    log_info "  To keep: ${keep_count}"
    log_info "  To delete: ${delete_count}"
    
    # Check if we're about to delete all backups
    if [ $delete_count -eq $total_backups ] && [ "$FORCE_CLEANUP" != "true" ]; then
        log_error "Warning: This would delete ALL backups!"
        log_error "Use --force to proceed or check your retention period"
        return 1
    fi
    
    # Check if we're about to delete too many backups at once
    if [ $delete_count -gt 10 ] && [ "$FORCE_CLEANUP" != "true" ]; then
        log_warning "Warning: About to delete ${delete_count} backups at once"
        log_warning "Use --force to proceed"
        return 1
    fi
    
    # Delete backups
    local failed_deletions=0
    for backup_dir in "${backups_to_delete[@]}"; do
        local age_days=$(calculate_backup_age "$backup_dir")
        if ! cleanup_backup "$backup_dir" "age: ${age_days} days"; then
            failed_deletions=$((failed_deletions + 1))
        fi
    done
    
    # Calculate disk space freed
    if [ "$DRY_RUN" = "false" ] && [ $delete_count -gt 0 ]; then
        # Note: This is approximate since we've already deleted the directories
        log_info "Cleanup completed"
        
        if [ $failed_deletions -gt 0 ]; then
            log_warning "${failed_deletions} backups failed to delete"
        fi
    fi
    
    # Send notification if enabled
    if [ "$DRY_RUN" = "false" ] && [ "${NOTIFICATIONS_ENABLED}" = "true" ] && [ $delete_count -gt 0 ]; then
        send_notification "info" "Cleaned up ${delete_count} old backups (${failed_deletions} failed)"
    fi
    
    return $failed_deletions
}

# Function to cleanup old logs
cleanup_old_logs() {
    log_info "Cleaning up old backup logs..."
    
    local log_dir="${LOG_DIR:-/var/log/backup}"
    local log_retention_days="${LOG_RETENTION_DAYS:-90}"
    
    if [ ! -d "$log_dir" ]; then
        log_info "Log directory does not exist: $log_dir"
        return 0
    fi
    
    # Find and delete old log files
    local old_logs=$(find "$log_dir" -name "*.log" -type f -mtime +$log_retention_days)
    local old_log_count=$(echo "$old_logs" | wc -l)
    
    if [ $old_log_count -gt 0 ]; then
        log_info "Found ${old_log_count} old log files (older than ${log_retention_days} days)"
        
        if [ "$DRY_RUN" = "true" ]; then
            echo "$old_logs" | while read -r log_file; do
                log_info "[DRY RUN] Would delete log file: $log_file"
            done
        else
            echo "$old_logs" | while read -r log_file; do
                rm -f "$log_file" && log_info "Deleted log file: $log_file"
            done
        fi
    else
        log_info "No old log files to clean up"
    fi
}

# Main function
main() {
    parse_arguments "$@"
    
    log_info "=== Starting Backup Cleanup ==="
    
    # Cleanup old backups
    if ! cleanup_old_backups; then
        log_error "Backup cleanup failed"
        return 1
    fi
    
    # Cleanup old logs
    cleanup_old_logs
    
    log_info "=== Backup Cleanup Completed ==="
    return 0
}

# Run main function
main "$@"