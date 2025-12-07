#!/bin/bash

# Notification utilities for backup scripts

# Load configuration
if [ -f "$(dirname "${BASH_SOURCE[0]}")/../config/backup-config.sh" ]; then
    source "$(dirname "${BASH_SOURCE[0]}")/../config/backup-config.sh"
fi

# Load logging utilities
if [ -f "$(dirname "${BASH_SOURCE[0]}")/logging.sh" ]; then
    source "$(dirname "${BASH_SOURCE[0]}")/logging.sh"
fi

# Notification types
NOTIFICATION_SUCCESS="success"
NOTIFICATION_WARNING="warning"
NOTIFICATION_ERROR="error"
NOTIFICATION_INFO="info"

# Initialize notifications
init_notifications() {
    if [ "${NOTIFICATIONS_ENABLED}" != "true" ]; then
        log_info "Notifications are disabled"
        return 0
    fi
    
    log_info "Initializing notifications"
    
    # Check for required tools
    local missing_tools=""
    
    # Check for email capability
    if command -v mail &>/dev/null; then
        log_debug "Email notifications available (mail command)"
    elif command -v sendmail &>/dev/null; then
        log_debug "Email notifications available (sendmail command)"
    else
        log_warning "Email notifications may not work: mail/sendmail not found"
    fi
    
    # Check for curl (for webhook notifications)
    if command -v curl &>/dev/null; then
        log_debug "Webhook notifications available (curl command)"
    else
        log_warning "Webhook notifications may not work: curl not found"
    fi
    
    log_info "Notifications initialized"
}

# Send email notification
send_email() {
    local subject="$1"
    local body="$2"
    local recipients="${3:-${NOTIFICATION_EMAIL}}"
    
    if [ -z "$recipients" ]; then
        log_warning "No email recipients configured"
        return 1
    fi
    
    log_debug "Sending email to: ${recipients}"
    log_debug "Subject: ${subject}"
    
    # Try different mail commands
    if command -v mail &>/dev/null; then
        echo "$body" | mail -s "$subject" "$recipients" 2>/dev/null
    elif command -v sendmail &>/dev/null; then
        (
            echo "Subject: $subject"
            echo "To: $recipients"
            echo ""
            echo "$body"
        ) | sendmail "$recipients" 2>/dev/null
    else
        log_error "Cannot send email: mail/sendmail commands not found"
        return 1
    fi
    
    local exit_code=$?
    if [ $exit_code -eq 0 ]; then
        log_info "Email sent successfully to: ${recipients}"
    else
        log_error "Failed to send email to: ${recipients}"
    fi
    
    return $exit_code
}

# Send Slack notification
send_slack() {
    local message="$1"
    local webhook_url="${2:-${NOTIFICATION_SLACK_WEBHOOK}}"
    local channel="${3:-}"
    local username="${4:-Backup Bot}"
    local icon_emoji="${5:-:floppy_disk:}"
    
    if [ -z "$webhook_url" ]; then
        log_warning "No Slack webhook URL configured"
        return 1
    fi
    
    if ! command -v curl &>/dev/null; then
        log_error "Cannot send Slack notification: curl not found"
        return 1
    fi
    
    log_debug "Sending Slack notification"
    
    # Build payload
    local payload="{\"text\":\"${message}\""
    
    if [ -n "$channel" ]; then
        payload="${payload},\"channel\":\"${channel}\""
    fi
    
    if [ -n "$username" ]; then
        payload="${payload},\"username\":\"${username}\""
    fi
    
    if [ -n "$icon_emoji" ]; then
        payload="${payload},\"icon_emoji\":\"${icon_emoji}\""
    fi
    
    payload="${payload}}"
    
    # Send request
    local response
    response=$(curl -s -X POST -H "Content-Type: application/json" \
        -d "$payload" "$webhook_url" 2>&1)
    
    local exit_code=$?
    
    if [ $exit_code -eq 0 ] && [ "$response" = "ok" ]; then
        log_info "Slack notification sent successfully"
        return 0
    else
        log_error "Failed to send Slack notification: ${response}"
        return 1
    fi
}

# Send Microsoft Teams notification
send_teams() {
    local title="$1"
    local message="$2"
    local webhook_url="${3:-${NOTIFICATION_TEAMS_WEBHOOK}}"
    local theme_color="${4:-0078D7}"  # Default blue
    
    if [ -z "$webhook_url" ]; then
        log_warning "No Teams webhook URL configured"
        return 1
    fi
    
    if ! command -v curl &>/dev/null; then
        log_error "Cannot send Teams notification: curl not found"
        return 1
    fi
    
    log_debug "Sending Teams notification"
    
    # Build payload
    local payload="{
        \"@type\": \"MessageCard\",
        \"@context\": \"http://schema.org/extensions\",
        \"themeColor\": \"${theme_color}\",
        \"title\": \"${title}\",
        \"text\": \"${message}\",
        \"summary\": \"${title}\"
    }"
    
    # Send request
    local response
    response=$(curl -s -X POST -H "Content-Type: application/json" \
        -d "$payload" "$webhook_url" 2>&1)
    
    local exit_code=$?
    
    if [ $exit_code -eq 0 ]; then
        log_info "Teams notification sent successfully"
        return 0
    else
        log_error "Failed to send Teams notification: ${response}"
        return 1
    fi
}

# Send system notification (for desktop)
send_system_notification() {
    local title="$1"
    local message="$2"
    
    # Try different notification systems
    if command -v notify-send &>/dev/null; then
        # Linux (GNOME, KDE, etc.)
        notify-send "$title" "$message" --icon=dialog-information
        return $?
    elif command -v osascript &>/dev/null; then
        # macOS
        osascript -e "display notification \"$message\" with title \"$title\""
        return $?
    elif command -v growlnotify &>/dev/null; then
        # Growl (macOS/Windows)
        growlnotify -t "$title" -m "$message"
        return $?
    else
        log_debug "System notifications not available"
        return 1
    fi
}

# Format notification message based on type
format_notification() {
    local type="$1"
    local operation="$2"
    local message="$3"
    local details="$4"
    
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    local hostname=$(hostname -f 2>/dev/null || hostname)
    
    case $type in
        "$NOTIFICATION_SUCCESS")
            local emoji="✅"
            local status="SUCCESS"
            ;;
        "$NOTIFICATION_WARNING")
            local emoji="⚠️"
            local status="WARNING"
            ;;
        "$NOTIFICATION_ERROR")
            local emoji="❌"
            local status="ERROR"
            ;;
        *)
            local emoji="ℹ️"
            local status="INFO"
            ;;
    esac
    
    local formatted_message="${emoji} ${status}: ${operation}\n"
    formatted_message="${formatted_message}Timestamp: ${timestamp}\n"
    formatted_message="${formatted_message}Host: ${hostname}\n"
    formatted_message="${formatted_message}Message: ${message}\n"
    
    if [ -n "$details" ]; then
        formatted_message="${formatted_message}Details: ${details}\n"
    fi
    
    echo -e "$formatted_message"
}

# Format notification for different channels
format_for_email() {
    local type="$1"
    local operation="$2"
    local message="$3"
    local details="$4"
    
    local subject=""
    case $type in
        "$NOTIFICATION_SUCCESS")
            subject="[SUCCESS] Backup: ${operation}"
            ;;
        "$NOTIFICATION_WARNING")
            subject="[WARNING] Backup: ${operation}"
            ;;
        "$NOTIFICATION_ERROR")
            subject="[ERROR] Backup: ${operation}"
            ;;
        *)
            subject="[INFO] Backup: ${operation}"
            ;;
    esac
    
    local body=$(format_notification "$type" "$operation" "$message" "$details")
    
    echo -e "$subject\n$body"
}

format_for_slack() {
    local type="$1"
    local operation="$2"
    local message="$3"
    local details="$4"
    
    local formatted_message=""
    case $type in
        "$NOTIFICATION_SUCCESS")
            formatted_message=":white_check_mark: *Backup Successful: ${operation}*\n"
            ;;
        "$NOTIFICATION_WARNING")
            formatted_message=":warning: *Backup Warning: ${operation}*\n"
            ;;
        "$NOTIFICATION_ERROR")
            formatted_message=":x: *Backup Error: ${operation}*\n"
            ;;
        *)
            formatted_message=":information_source: *Backup Info: ${operation}*\n"
            ;;
    esac
    
    formatted_message="${formatted_message}> ${message}\n"
    
    if [ -n "$details" ]; then
        formatted_message="${formatted_message}> _Details: ${details}_\n"
    fi
    
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    formatted_message="${formatted_message}> _Timestamp: ${timestamp}_\n"
    
    echo -e "$formatted_message"
}

# Send notification based on type and configured channels
send_notification() {
    local type="$1"
    local operation="$2"
    local message="$3"
    local details="$4"
    
    if [ "${NOTIFICATIONS_ENABLED}" != "true" ]; then
        log_debug "Notifications disabled, skipping notification"
        return 0
    fi
    
    log_info "Sending ${type} notification for: ${operation}"
    
    # Send to all configured channels
    local sent_count=0
    local failed_count=0
    
    # Email notification
    if [ -n "${NOTIFICATION_EMAIL}" ]; then
        local email_content=$(format_for_email "$type" "$operation" "$message" "$details")
        local email_subject=$(echo "$email_content" | head -1)
        local email_body=$(echo "$email_content" | tail -n +2)
        
        if send_email "$email_subject" "$email_body"; then
            sent_count=$((sent_count + 1))
        else
            failed_count=$((failed_count + 1))
        fi
    fi
    
    # Slack notification
    if [ -n "${NOTIFICATION_SLACK_WEBHOOK}" ]; then
        local slack_message=$(format_for_slack "$type" "$operation" "$message" "$details")
        if send_slack "$slack_message"; then
            sent_count=$((sent_count + 1))
        else
            failed_count=$((failed_count + 1))
        fi
    fi
    
    # Teams notification
    if [ -n "${NOTIFICATION_TEAMS_WEBHOOK}" ]; then
        local teams_title=""
        case $type in
            "$NOTIFICATION_SUCCESS")
                teams_title="✅ Backup Successful: ${operation}"
                ;;
            "$NOTIFICATION_WARNING")
                teams_title="⚠️ Backup Warning: ${operation}"
                ;;
            "$NOTIFICATION_ERROR")
                teams_title="❌ Backup Error: ${operation}"
                ;;
            *)
                teams_title="ℹ️ Backup Info: ${operation}"
                ;;
        esac
        
        local teams_message="${message}\n\nDetails: ${details:-None}"
        if send_teams "$teams_title" "$teams_message"; then
            sent_count=$((sent_count + 1))
        else
            failed_count=$((failed_count + 1))
        fi
    fi
    
    # System notification (for interactive sessions)
    if [ -t 0 ] && [ -t 1 ]; then  # Check if running in terminal
        send_system_notification "Backup ${type}" "${operation}: ${message}" >/dev/null 2>&1
    fi
    
    log_info "Notifications sent: ${sent_count} successful, ${failed_count} failed"
    
    if [ $failed_count -gt 0 ]; then
        return 1
    fi
    
    return 0
}

# Send backup started notification
notify_backup_started() {
    local operation="$1"
    local message="Backup operation started"
    send_notification "$NOTIFICATION_INFO" "$operation" "$message"
}

# Send backup completed notification
notify_backup_completed() {
    local operation="$1"
    local status="$2"
    local details="$3"
    
    case $status in
        "success")
            send_notification "$NOTIFICATION_SUCCESS" "$operation" "Backup completed successfully" "$details"
            ;;
        "warning")
            send_notification "$NOTIFICATION_WARNING" "$operation" "Backup completed with warnings" "$details"
            ;;
        "error")
            send_notification "$NOTIFICATION_ERROR" "$operation" "Backup failed" "$details"
            ;;
        *)
            send_notification "$NOTIFICATION_INFO" "$operation" "Backup completed" "$details"
            ;;
    esac
}

# Send component backup notification
notify_component_backup() {
    local component="$1"
    local status="$2"
    local details="$3"
    
    local operation="Component Backup: ${component}"
    
    case $status in
        "success")
            send_notification "$NOTIFICATION_SUCCESS" "$operation" "Component backup successful" "$details"
            ;;
        "warning")
            send_notification "$NOTIFICATION_WARNING" "$operation" "Component backup completed with warnings" "$details"
            ;;
        "error")
            send_notification "$NOTIFICATION_ERROR" "$operation" "Component backup failed" "$details"
            ;;
    esac
}

# Export functions
export -f init_notifications
export -f send_email
export -f send_slack
export -f send_teams
export -f send_system_notification
export -f format_notification
export -f format_for_email
export -f format_for_slack
export -f send_notification
export -f notify_backup_started
export -f notify_backup_completed
export -f notify_component_backup