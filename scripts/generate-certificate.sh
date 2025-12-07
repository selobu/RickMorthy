#!/bin/bash

# Let's Encrypt Certificate Generation Script for Rick and Morty API
# This script automates SSL/TLS certificate generation using Certbot

set -e  # Exit on error

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Default configuration
DOMAIN=""
EMAIL=""
CERTBOT_MODE="standalone"
WEBROOT_PATH="/var/www/html"
CERT_PATH="/etc/letsencrypt/live"
RENEWAL_DAYS=30
DRY_RUN=false
FORCE_RENEW=false
STAGING=false

# Function to print colored output
print_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to display usage
usage() {
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "Generate or renew Let's Encrypt SSL certificates for Rick and Morty API"
    echo ""
    echo "Options:"
    echo "  -d, --domain DOMAIN        Domain name (required for new certificates)"
    echo "  -e, --email EMAIL          Email for certificate expiration notifications"
    echo "  -m, --mode MODE            Certbot mode: standalone, webroot, nginx, apache (default: standalone)"
    echo "  -w, --webroot PATH         Webroot path for webroot mode (default: /var/www/html)"
    echo "  -r, --renew-days DAYS      Renew if certificate expires in DAYS days (default: 30)"
    echo "  -f, --force-renew          Force certificate renewal even if not expired"
    echo "  -s, --staging              Use Let's Encrypt staging server (for testing)"
    echo "  -n, --dry-run              Perform a trial run without making changes"
    echo "  -h, --help                 Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 -d api.example.com -e admin@example.com"
    echo "  $0 -d api.example.com -e admin@example.com -m webroot -w /var/www/html"
    echo "  $0 --renew-days 30         # Renew certificates expiring in 30 days"
    echo "  $0 --force-renew           # Force renewal of all certificates"
    echo ""
}

# Function to check if running as root
check_root() {
    if [[ $EUID -ne 0 ]]; then
        print_error "This script must be run as root (or with sudo)"
        exit 1
    fi
}

# Function to check if Certbot is installed
check_certbot() {
    if ! command -v certbot &> /dev/null; then
        print_info "Certbot not found. Installing Certbot..."
        
        # Detect OS and install Certbot
        if [[ -f /etc/debian_version ]]; then
            # Debian/Ubuntu
            apt-get update
            apt-get install -y certbot
        elif [[ -f /etc/redhat-release ]]; then
            # RHEL/CentOS/Fedora
            yum install -y certbot
        elif [[ -f /etc/arch-release ]]; then
            # Arch Linux
            pacman -S --noconfirm certbot
        else
            print_error "Unsupported OS. Please install Certbot manually:"
            print_error "Visit: https://certbot.eff.org/instructions"
            exit 1
        fi
        
        print_success "Certbot installed successfully"
    fi
}

# Function to generate new certificate
generate_certificate() {
    print_info "Generating SSL certificate for domain: $DOMAIN"
    
    # Build Certbot command
    CERTBOT_CMD="certbot certonly"
    
    # Add email if provided
    if [[ -n "$EMAIL" ]]; then
        CERTBOT_CMD="$CERTBOT_CMD --email $EMAIL --agree-tos"
    else
        CERTBOT_CMD="$CERTBOT_CMD --register-unsafely-without-email"
    fi
    
    # Add staging flag if enabled
    if [[ "$STAGING" == true ]]; then
        CERTBOT_CMD="$CERTBOT_CMD --staging"
        print_warning "Using Let's Encrypt staging server (for testing only)"
    fi
    
    # Add dry run flag if enabled
    if [[ "$DRY_RUN" == true ]]; then
        CERTBOT_CMD="$CERTBOT_CMD --dry-run"
        print_warning "Performing dry run - no certificates will be issued"
    fi
    
    # Add mode-specific options
    case "$CERTBOT_MODE" in
        standalone)
            CERTBOT_CMD="$CERTBOT_CMD --standalone --preferred-challenges http"
            print_info "Using standalone mode (requires port 80 to be free)"
            ;;
        webroot)
            CERTBOT_CMD="$CERTBOT_CMD --webroot --webroot-path $WEBROOT_PATH"
            print_info "Using webroot mode with path: $WEBROOT_PATH"
            ;;
        nginx)
            CERTBOT_CMD="$CERTBOT_CMD --nginx"
            print_info "Using nginx mode (nginx plugin required)"
            ;;
        apache)
            CERTBOT_CMD="$CERTBOT_CMD --apache"
            print_info "Using apache mode (apache plugin required)"
            ;;
        *)
            print_error "Invalid mode: $CERTBOT_MODE"
            exit 1
            ;;
    esac
    
    # Add domain
    CERTBOT_CMD="$CERTBOT_CMD -d $DOMAIN"
    
    print_info "Running command: $CERTBOT_CMD"
    echo ""
    
    # Execute Certbot command
    if eval "$CERTBOT_CMD"; then
        print_success "Certificate generated successfully!"
        print_info "Certificate location: $CERT_PATH/$DOMAIN/"
        print_info "Files generated:"
        print_info "  - Full chain: $CERT_PATH/$DOMAIN/fullchain.pem"
        print_info "  - Private key: $CERT_PATH/$DOMAIN/privkey.pem"
        print_info "  - Certificate: $CERT_PATH/$DOMAIN/cert.pem"
        print_info "  - Chain: $CERT_PATH/$DOMAIN/chain.pem"
        
        # Set proper permissions
        chmod 600 "$CERT_PATH/$DOMAIN/privkey.pem"
        chmod 644 "$CERT_PATH/$DOMAIN/fullchain.pem"
        
        # Create symlinks for easier access
        create_symlinks
    else
        print_error "Failed to generate certificate"
        exit 1
    fi
}

# Function to renew certificates
renew_certificates() {
    print_info "Checking for certificates that need renewal..."
    
    # Build Certbot renew command
    RENEW_CMD="certbot renew"
    
    if [[ "$FORCE_RENEW" == true ]]; then
        RENEW_CMD="$RENEW_CMD --force-renewal"
        print_info "Forcing renewal of all certificates"
    fi
    
    if [[ "$DRY_RUN" == true ]]; then
        RENEW_CMD="$RENEW_CMD --dry-run"
        print_warning "Performing dry run - no certificates will be renewed"
    fi
    
    if [[ "$STAGING" == true ]]; then
        RENEW_CMD="$RENEW_CMD --staging"
    fi
    
    # Add renewal days threshold
    RENEW_CMD="$RENEW_CMD --renew-hook \"systemctl reload nginx || systemctl reload apache2\""
    
    print_info "Running command: $RENEW_CMD"
    echo ""
    
    # Execute renew command
    if eval "$RENEW_CMD"; then
        print_success "Certificate renewal completed successfully!"
    else
        print_error "Certificate renewal failed"
        exit 1
    fi
}

# Function to create symlinks for easier certificate access
create_symlinks() {
    local cert_dir="$CERT_PATH/$DOMAIN"
    local symlink_dir="/etc/ssl/rickmorty"
    
    print_info "Creating symlinks for easier certificate access..."
    
    # Create directory if it doesn't exist
    mkdir -p "$symlink_dir"
    
    # Create symlinks
    ln -sf "$cert_dir/fullchain.pem" "$symlink_dir/fullchain.pem"
    ln -sf "$cert_dir/privkey.pem" "$symlink_dir/privkey.pem"
    ln -sf "$cert_dir/cert.pem" "$symlink_dir/cert.pem"
    ln -sf "$cert_dir/chain.pem" "$symlink_dir/chain.pem"
    
    # Set permissions
    chmod 755 "$symlink_dir"
    chmod 644 "$symlink_dir"/*.pem
    chmod 600 "$symlink_dir/privkey.pem"
    
    print_success "Symlinks created in: $symlink_dir"
}

# Function to display certificate information
show_certificate_info() {
    local cert_dir="$CERT_PATH/$DOMAIN"
    
    if [[ -f "$cert_dir/cert.pem" ]]; then
        print_info "Certificate information for $DOMAIN:"
        echo ""
        
        # Show certificate details
        openssl x509 -in "$cert_dir/cert.pem" -noout -text | grep -A1 "Subject:" | head -2
        openssl x509 -in "$cert_dir/cert.pem" -noout -dates
        openssl x509 -in "$cert_dir/cert.pem" -noout -issuer
        
        # Show days until expiration
        local expiry_date=$(openssl x509 -in "$cert_dir/cert.pem" -noout -enddate | cut -d= -f2)
        local expiry_epoch=$(date -d "$expiry_date" +%s)
        local current_epoch=$(date +%s)
        local days_left=$(( (expiry_epoch - current_epoch) / 86400 ))
        
        echo ""
        if [[ $days_left -lt 0 ]]; then
            print_error "Certificate expired $((days_left * -1)) days ago!"
        elif [[ $days_left -lt 7 ]]; then
            print_warning "Certificate expires in $days_left days - renewal recommended"
        elif [[ $days_left -lt 30 ]]; then
            print_warning "Certificate expires in $days_left days"
        else
            print_success "Certificate valid for $days_left more days"
        fi
    else
        print_error "No certificate found for domain: $DOMAIN"
    fi
}

# Function to setup auto-renewal cron job
setup_auto_renewal() {
    print_info "Setting up auto-renewal cron job..."
    
    # Create renewal script
    local renew_script="/usr/local/bin/renew-rickmorty-certs.sh"
    
    cat > "$renew_script" << EOF
#!/bin/bash
# Auto-renewal script for Rick and Morty API certificates

set -e

# Renew certificates
certbot renew --quiet --renew-hook "systemctl reload nginx 2>/dev/null || systemctl reload apache2 2>/dev/null || true"

# Log renewal
echo "\$(date): Certificate renewal attempted" >> /var/log/rickmorty-cert-renewal.log
EOF
    
    # Make script executable
    chmod +x "$renew_script"
    
    # Add cron job (run twice daily at random minutes)
    local minute1=$((RANDOM % 60))
    local minute2=$((RANDOM % 60))
    
    (crontab -l 2>/dev/null | grep -v "$renew_script"; echo "$minute1 2 * * * $renew_script") | crontab -
    (crontab -l 2>/dev/null | grep -v "$renew_script"; echo "$minute2 14 * * * $renew_script") | crontab -
    
    print_success "Auto-renewal cron job configured"
    print_info "Renewal script: $renew_script"
    print_info "Log file: /var/log/rickmorty-cert-renewal.log"
}

# Function to validate domain
validate_domain() {
    if [[ -z "$DOMAIN" ]]; then
        print_error "Domain is required for certificate generation"
        exit 1
    fi
    
    # Basic domain validation
    if [[ ! "$DOMAIN" =~ ^[a-zA-Z0-9][a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$ ]]; then
        print_error "Invalid domain format: $DOMAIN"
        exit 1
    fi
}

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        -d|--domain)
            DOMAIN="$2"
            shift 2
            ;;
        -e|--email)
            EMAIL="$2"
            shift 2
            ;;
        -m|--mode)
            CERTBOT_MODE="$2"
            shift 2
            ;;
        -w|--webroot)
            WEBROOT_PATH="$2"
            shift 2
            ;;
        -r|--renew-days)
            RENEWAL_DAYS="$2"
            shift 2
            ;;
        -f|--force-renew)
            FORCE_RENEW=true
            shift
            ;;
        -s|--staging)
            STAGING=true
            shift
            ;;
        -n|--dry-run)
            DRY_RUN=true
            shift
            ;;
        -h|--help)
            usage
            exit 0
            ;;
        *)
            print_error "Unknown option: $1"
            usage
            exit 1
            ;;
    esac
done

# Main execution
main() {
    print_info "Rick and Morty API Certificate Management Script"
    echo "=================================================="
    
    # Check if running as root
    check_root
    
    # Check if Certbot is installed
    check_certbot
    
    # Determine action based on arguments
    if [[ -n "$DOMAIN" ]]; then
        # Generate new certificate
        validate_domain
        generate_certificate
        show_certificate_info
        setup_auto_renewal
    elif [[ "$FORCE_RENEW" == true ]]; then
        # Force renew all certificates
        renew_certificates
    else
        # Default: renew certificates expiring soon
        renew_certificates
    fi
    
    print_success "Certificate management completed successfully!"
    echo ""
    print_info "Next steps:"
    print_info "1. Configure your web server (nginx/apache) to use the certificates"
    print_info "2. Test SSL configuration: openssl s_client -connect $DOMAIN:443"
    print_info "3. Monitor certificate expiration with: $0 --domain $DOMAIN"
}

# Run main function
main "$@"/clear