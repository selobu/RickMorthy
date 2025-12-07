#!/bin/bash

# Health check utilities for backup scripts

# Load configuration
if [ -f "$(dirname "${BASH_SOURCE[0]}")/../config/backup-config.sh" ]; then
    source "$(dirname "${BASH_SOURCE[0]}")/../config/backup-config.sh"
fi

# Load logging utilities
if [ -f "$(dirname "${BASH_SOURCE[0]}")/logging.sh" ]; then
    source "$(dirname "${BASH_SOURCE[0]}")/logging.sh"
fi

# Health check status codes
HEALTH_OK=0
HEALTH_WARNING=1
HEALTH_ERROR=2
HEALTH_CRITICAL=3

# Initialize health checks
init_health_checks() {
    log_info "Initializing health checks"
    
    # Check for required tools
    local required_tools=("pg_dump" "redis-cli" "tar" "gzip" "openssl")
    local missing_tools=""
    
    for tool in "${required_tools[@]}"; do
        if ! command -v "$tool" &>/dev/null; then
            missing_tools="${missing_tools} $tool"
        fi
    done
    
    if [ -n "$missing_tools" ]; then
        log_warning "Missing tools:${missing_tools}"
        return $HEALTH_WARNING
    fi
    
    log_info "Health checks initialized"
    return $HEALTH_OK
}

# Check disk space
check_disk_space() {
    local path="$1"
    local required_mb="${2:-${MIN_DISK_SPACE_MB:-1024}}"
    
    if [ ! -d "$path" ]; then
        log_error "Disk space check failed: Directory not found: $path"
        return $HEALTH_ERROR
    fi
    
    local available_mb
    if command -v df &>/dev/null; then
        available_mb=$(df -m "$path" 2>/dev/null | tail -1 | awk '{print $4}')
    else
        log_warning "df command not available, skipping disk space check"
        return $HEALTH_WARNING
    fi
    
    if [ -z "$available_mb" ]; then
        log_error "Failed to get disk space information for: $path"
        return $HEALTH_ERROR
    fi
    
    log_debug "Disk space check: $path - Available: ${available_mb}MB, Required: ${required_mb}MB"
    
    if [ $available_mb -lt $required_mb ]; then
        log_error "Insufficient disk space: ${available_mb}MB available, ${required_mb}MB required"
        return $HEALTH_CRITICAL
    fi
    
    log_info "Disk space OK: ${available_mb}MB available"
    return $HEALTH_OK
}

# Check PostgreSQL connectivity
check_postgres() {
    local host="${1:-${POSTGRES_HOST:-localhost}}"
    local port="${2:-${POSTGRES_PORT:-5432}}"
    local user="${3:-${POSTGRES_USER:-rickmorty}}"
    local db="${4:-${POSTGRES_DB:-rickmorty_db}}"
    local password="${5:-${POSTGRES_PASSWORD:-}}"
    
    log_debug "Checking PostgreSQL connection: ${user}@${host}:${port}/${db}"
    
    # Set password environment variable
    export PGPASSWORD="$password"
    
    # Test connection
    if ! command -v psql &>/dev/null; then
        log_error "PostgreSQL client (psql) not found"
        return $HEALTH_ERROR
    fi
    
    local query="SELECT 1;"
    local output
    output=$(psql -h "$host" -p "$port" -U "$user" -d "$db" -c "$query" 2>&1)
    local exit_code=$?
    
    # Clear password
    unset PGPASSWORD
    
    if [ $exit_code -eq 0 ]; then
        log_info "PostgreSQL connection OK"
        return $HEALTH_OK
    else
        log_error "PostgreSQL connection failed: $output"
        return $HEALTH_ERROR
    fi
}

# Check Redis connectivity
check_redis() {
    local host="${1:-${REDIS_HOST:-localhost}}"
    local port="${2:-${REDIS_PORT:-6379}}"
    local password="${3:-${REDIS_PASSWORD:-}}"
    
    log_debug "Checking Redis connection: ${host}:${port}"
    
    if ! command -v redis-cli &>/dev/null; then
        log_error "Redis client (redis-cli) not found"
        return $HEALTH_ERROR
    fi
    
    # Build command
    local redis_cmd="redis-cli -h $host -p $port"
    
    if [ -n "$password" ]; then
        redis_cmd="$redis_cmd -a $password"
    fi
    
    # Test connection
    local output
    output=$($redis_cmd ping 2>&1)
    local exit_code=$?
    
    if [ $exit_code -eq 0 ] && [ "$output" = "PONG" ]; then
        log_info "Redis connection OK"
        return $HEALTH_OK
    else
        log_error "Redis connection failed: $output"
        return $HEALTH_ERROR
    fi
}

# Check application directory
check_application() {
    local app_dir="${1:-${APP_DIR}}"
    
    if [ -z "$app_dir" ]; then
        log_error "Application directory not configured"
        return $HEALTH_ERROR
    fi
    
    if [ ! -d "$app_dir" ]; then
        log_error "Application directory not found: $app_dir"
        return $HEALTH_ERROR
    fi
    
    # Check for required files
    local required_files=("package.json" "src/app.ts" "docker-compose.yml")
    local missing_files=""
    
    for file in "${required_files[@]}"; do
        if [ ! -f "$app_dir/$file" ]; then
            missing_files="${missing_files} $file"
        fi
    done
    
    if [ -n "$missing_files" ]; then
        log_warning "Missing application files:${missing_files}"
        return $HEALTH_WARNING
    fi
    
    log_info "Application directory OK"
    return $HEALTH_OK
}

# Check Docker services
check_docker() {
    if ! command -v docker &>/dev/null; then
        log_warning "Docker not found, skipping Docker checks"
        return $HEALTH_WARNING
    fi
    
    # Check if Docker daemon is running
    if ! docker info &>/dev/null; then
        log_error "Docker daemon not running"
        return $HEALTH_ERROR
    fi
    
    # Check for required containers (if docker-compose file exists)
    local compose_file="${DOCKER_COMPOSE_FILE}"
    if [ -n "$compose_file" ] && [ -f "$compose_file" ]; then
        log_debug "Checking Docker Compose services from: $compose_file"
        
        if command -v docker-compose &>/dev/null; then
            # Check if services are running
            local services
            services=$(docker-compose -f "$compose_file" ps --services 2>/dev/null)
            
            if [ $? -eq 0 ]; then
                for service in $services; do
                    local status
                    status=$(docker-compose -f "$compose_file" ps --format json 2>/dev/null | \
                             jq -r ".[] | select(.Service==\"$service\") | .State" 2>/dev/null || echo "unknown")
                    
                    if [ "$status" != "running" ]; then
                        log_warning "Docker service '$service' is not running (status: $status)"
                        return $HEALTH_WARNING
                    fi
                done
            fi
        fi
    fi
    
    log_info "Docker services OK"
    return $HEALTH_OK
}

# Check backup directory
check_backup_dir() {
    local backup_dir="${1:-${BACKUP_BASE_DIR}}"
    
    if [ -z "$backup_dir" ]; then
        log_error "Backup directory not configured"
        return $HEALTH_ERROR
    fi
    
    # Check if directory exists and is writable
    if [ ! -d "$backup_dir" ]; then
        log_info "Backup directory does not exist, attempting to create: $backup_dir"
        mkdir -p "$backup_dir" 2>/dev/null
    fi
    
    if [ ! -d "$backup_dir" ]; then
        log_error "Cannot create backup directory: $backup_dir"
        return $HEALTH_ERROR
    fi
    
    if [ ! -w "$backup_dir" ]; then
        log_error "Backup directory not writable: $backup_dir"
        return $HEALTH_ERROR
    fi
    
    log_info "Backup directory OK: $backup_dir"
    return $HEALTH_OK
}

# Check network connectivity
check_network() {
    local test_hosts=("8.8.8.8" "google.com" "github.com")
    local reachable_hosts=0
    
    log_debug "Checking network connectivity"
    
    for host in "${test_hosts[@]}"; do
        if ping -c 1 -W 2 "$host" &>/dev/null; then
            reachable_hosts=$((reachable_hosts + 1))
            log_debug "Host reachable: $host"
        else
            log_debug "Host unreachable: $host"
        fi
    done
    
    if [ $reachable_hosts -eq 0 ]; then
        log_error "Network connectivity check failed: No hosts reachable"
        return $HEALTH_ERROR
    elif [ $reachable_hosts -lt ${#test_hosts[@]} ]; then
        log_warning "Partial network connectivity: $reachable_hosts/${#test_hosts[@]} hosts reachable"
        return $HEALTH_WARNING
    fi
    
    log_info "Network connectivity OK"
    return $HEALTH_OK
}

# Check system resources
check_system_resources() {
    local warnings=0
    
    # Check memory
    if command -v free &>/dev/null; then
        local total_mem_mb
        local available_mem_mb
        
        total_mem_mb=$(free -m | awk '/^Mem:/ {print $2}')
        available_mem_mb=$(free -m | awk '/^Mem:/ {print $7}')
        
        local mem_percent=$(( (available_mem_mb * 100) / total_mem_mb ))
        
        if [ $mem_percent -lt 10 ]; then
            log_warning "Low memory available: ${available_mem_mb}MB (${mem_percent}%)"
            warnings=$((warnings + 1))
        else
            log_debug "Memory OK: ${available_mem_mb}MB available (${mem_percent}%)"
        fi
    fi
    
    # Check CPU load
    if command -v uptime &>/dev/null; then
        local load_avg
        load_avg=$(uptime | awk -F'load average:' '{print $2}' | awk -F, '{print $1}' | tr -d ' ')
        
        local cpu_cores
        if command -v nproc &>/dev/null; then
            cpu_cores=$(nproc)
        else
            cpu_cores=1
        fi
        
        # Convert load average to percentage of CPU cores
        local load_percent=$(echo "scale=0; ($load_avg * 100) / $cpu_cores" | bc 2>/dev/null || echo 0)
        
        if [ $load_percent -gt 80 ]; then
            log_warning "High CPU load: ${load_avg} (${load_percent}% of ${cpu_cores} cores)"
            warnings=$((warnings + 1))
        else
            log_debug "CPU load OK: ${load_avg} (${load_percent}% of ${cpu_cores} cores)"
        fi
    fi
    
    if [ $warnings -gt 0 ]; then
        log_warning "System resources check: $warnings warnings"
        return $HEALTH_WARNING
    fi
    
    log_info "System resources OK"
    return $HEALTH_OK
}

# Comprehensive pre-backup health check
pre_backup_health_check() {
    log_section_start "Pre-backup Health Check"
    
    local overall_status=$HEALTH_OK
    local checks=()
    local statuses=()
    
    # Run all checks
    checks+=("Disk Space") && check_disk_space "$BACKUP_BASE_DIR" && statuses+=($?) || statuses+=($?)
    checks+=("PostgreSQL") && check_postgres && statuses+=($?) || statuses+=($?)
    checks+=("Redis") && check_redis && statuses+=($?) || statuses+=($?)
    checks+=("Application") && check_application && statuses+=($?) || statuses+=($?)
    checks+=("Docker") && check_docker && statuses+=($?) || statuses+=($?)
    checks+=("Backup Directory") && check_backup_dir && statuses+=($?) || statuses+=($?)
    checks+=("Network") && check_network && statuses+=($?) || statuses+=($?)
    checks+=("System Resources") && check_system_resources && statuses+=($?) || statuses+=($?)
    
    # Summarize results
    log_info "=== Health Check Summary ==="
    
    for i in "${!checks[@]}"; do
        local check_name="${checks[$i]}"
        local check_status="${statuses[$i]}"
        
        case $check_status in
            $HEALTH_OK)
                log_info "  ✓ $check_name: OK"
                ;;
            $HEALTH_WARNING)
                log_warning "  ⚠ $check_name: WARNING"
                if [ $overall_status -lt $HEALTH_WARNING ]; then
                    overall_status=$HEALTH_WARNING
                fi
                ;;
            $HEALTH_ERROR|$HEALTH_CRITICAL)
                log_error "  ✗ $check_name: ERROR"
                if [ $overall_status -lt $HEALTH_ERROR ]; then
                    overall_status=$HEALTH_ERROR
                fi
                ;;
        esac
    done
    
    # Determine final status
    case $overall_status in
        $HEALTH_OK)
            log_info "All health checks passed"
            log_section_end "Pre-backup Health Check" "success"
            ;;
        $HEALTH_WARNING)
            log_warning "Health checks completed with warnings"
            log_section_end "Pre-backup Health Check" "warning"
            ;;
        $HEALTH_ERROR|$HEALTH_CRITICAL)
            log_error "Health checks failed"
            log_section_end "Pre-backup Health Check" "error"
            ;;
    esac
    
    return $overall_status
}

# Post-backup health check
post_backup_health_check() {
    local backup_file="$1"
    
    log_section_start "Post-backup Health Check"
    
    if [ ! -f "$backup_file" ]; then
        log_error "Backup file not found: $backup_file"
        log_section_end "Post-backup Health Check" "error"
        return $HEALTH_ERROR
    fi
    
    # Check backup file size
    local file_size
    if command -v stat &>/dev/null; then
        file_size=$(stat -c%s "$backup_file" 2>/dev/null)
    elif command -v wc &>/dev/null; then
        file_size=$(wc -c < "$backup_file" 2>/dev/null)
    else
        file_size=0
    fi
    
    if [ $file_size -eq 0 ]; then
        log_error "Backup file is empty: $backup_file"
        log_section_end "Post-backup Health Check" "error"
        return $HEALTH_ERROR
    fi
    
    local file_size_mb=$((file_size / 1024 / 1024))
    log_info "Backup file size: ${file_size_mb}MB"
    
    # Check backup file integrity (if it's a tar.gz file)
    if [[ "$backup_file" == *.tar.gz ]] || [[ "$backup_file" == *.tgz ]]; then
        log_debug "Verifying tar.gz backup integrity"
        if tar -tzf "$backup_file" &>/dev/null; then
            log_info "Backup archive integrity verified"
        else
            log_error "Backup archive integrity check failed"
            log_section_end "Post-backup Health Check" "error"
            return $HEALTH_ERROR
        fi
    fi
    
    log_info "Post-backup health check passed"
    log_section_end "Post-backup Health Check" "success"
    return $HEALTH_OK
}

# Quick health check (minimal checks)
quick_health_check() {
    log_debug "Running quick health check"
    
    local status=$HEALTH_OK
    
    # Only check critical components
    check_disk_space "$BACKUP_BASE_DIR" 100 || status=$HEALTH_ERROR
    check_backup_dir || status=$HEALTH_ERROR
    
    if [ $status -eq $HEALTH_OK ]; then
        log_info "Quick health check passed"
    else
        log_error "Quick health check failed"
    fi
    
    return $status
}

# Export functions
export -f init_health_checks
export -f check_disk_space
export -f check_postgres
export -f check_redis
export -f check_application
export -f check_docker
export -f check_backup_dir
export -f check_network
export -f check_system_resources
export -f pre_backup_health_check
export -f post_backup_health_check
export -f quick_health_check