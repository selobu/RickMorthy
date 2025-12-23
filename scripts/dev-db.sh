#!/bin/bash

# Development Database Manager Script
# This script helps manage Docker Compose databases for local development

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
ENV_FILE="$PROJECT_ROOT/.env.development.local"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Load environment variables
if [ -f "$ENV_FILE" ]; then
    echo -e "${BLUE}Loading environment from $ENV_FILE${NC}"
    export $(grep -v '^#' "$ENV_FILE" | xargs)
else
    echo -e "${YELLOW}Warning: $ENV_FILE not found, using defaults${NC}"
fi

# Function to print usage
usage() {
    echo -e "${BLUE}Usage: $0 [command]${NC}"
    echo "Commands:"
    echo "  start     - Start development databases"
    echo "  stop      - Stop development databases"
    echo "  restart   - Restart development databases"
    echo "  status    - Show status of development databases"
    echo "  logs      - Show logs from development databases"
    echo "  reset     - Stop, remove volumes, and start fresh"
    echo "  psql      - Connect to PostgreSQL with psql"
    echo "  redis-cli - Connect to Redis with redis-cli"
    echo "  migrate   - Run database migrations"
    echo "  seed      - Seed the database"
    echo "  help      - Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 start      # Start databases"
    echo "  $0 logs       # Show database logs"
    echo "  $0 psql       # Connect to PostgreSQL"
}

# Function to start databases
start() {
    echo -e "${GREEN}Starting development databases...${NC}"
    cd "$PROJECT_ROOT"
    docker-compose -f docker-compose.dev-db.yml up -d
    
    echo -e "${GREEN}Waiting for databases to be ready...${NC}"
    
    # Wait for PostgreSQL
    echo -n "Waiting for PostgreSQL..."
    until docker exec rickmorty-postgres-dev pg_isready -U "$POSTGRES_USER" > /dev/null 2>&1; do
        echo -n "."
        sleep 1
    done
    echo -e " ${GREEN}✓${NC}"
    
    # Wait for Redis
    echo -n "Waiting for Redis..."
    until docker exec rickmorty-redis-dev redis-cli -a "$REDIS_PASSWORD" ping > /dev/null 2>&1; do
        echo -n "."
        sleep 1
    done
    echo -e " ${GREEN}✓${NC}"
    
    echo -e "${GREEN}Development databases started successfully!${NC}"
    echo ""
    echo -e "${BLUE}Connection Details:${NC}"
    echo "PostgreSQL: postgresql://$POSTGRES_USER:****@localhost:$POSTGRES_PORT/$POSTGRES_DB"
    echo "Redis: redis://:****@localhost:$REDIS_PORT"
    echo "Adminer (DB UI): http://localhost:$ADMINER_PORT"
    echo "Redis Commander: http://localhost:$REDIS_COMMANDER_PORT"
}

# Function to stop databases
stop() {
    echo -e "${YELLOW}Stopping development databases...${NC}"
    cd "$PROJECT_ROOT"
    docker-compose -f docker-compose.dev-db.yml down
    echo -e "${GREEN}Development databases stopped.${NC}"
}

# Function to restart databases
restart() {
    stop
    start
}

# Function to show status
status() {
    cd "$PROJECT_ROOT"
    echo -e "${BLUE}Development Database Status:${NC}"
    docker-compose -f docker-compose.dev-db.yml ps
    
    echo ""
    echo -e "${BLUE}Container Details:${NC}"
    docker ps --filter "name=rickmorty" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
}

# Function to show logs
logs() {
    cd "$PROJECT_ROOT"
    echo -e "${BLUE}Development Database Logs:${NC}"
    docker-compose -f docker-compose.dev-db.yml logs -f "$@"
}

# Function to reset databases
reset() {
    echo -e "${RED}WARNING: This will remove all database data!${NC}"
    read -p "Are you sure you want to reset the databases? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        stop
        echo -e "${YELLOW}Removing volumes...${NC}"
        cd "$PROJECT_ROOT"
        docker-compose -f docker-compose.dev-db.yml down -v
        echo -e "${GREEN}Volumes removed.${NC}"
        start
    else
        echo -e "${YELLOW}Reset cancelled.${NC}"
    fi
}

# Function to connect to PostgreSQL
psql_connect() {
    echo -e "${BLUE}Connecting to PostgreSQL...${NC}"
    docker exec -it rickmorty-postgres-dev psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"
}

# Function to connect to Redis
redis_connect() {
    echo -e "${BLUE}Connecting to Redis...${NC}"
    docker exec -it rickmorty-redis-dev redis-cli -a "$REDIS_PASSWORD"
}

# Function to run migrations
migrate() {
    echo -e "${BLUE}Running database migrations...${NC}"
    cd "$PROJECT_ROOT"
    npm run migrate
}

# Function to seed database
seed() {
    echo -e "${BLUE}Seeding database...${NC}"
    cd "$PROJECT_ROOT"
    npm run seed
}

# Main command handling
case "$1" in
    start)
        start
        ;;
    stop)
        stop
        ;;
    restart)
        restart
        ;;
    status)
        status
        ;;
    logs)
        logs "${@:2}"
        ;;
    reset)
        reset
        ;;
    psql)
        psql_connect
        ;;
    redis-cli)
        redis_connect
        ;;
    migrate)
        migrate
        ;;
    seed)
        seed
        ;;
    help|--help|-h)
        usage
        ;;
    *)
        if [ -z "$1" ]; then
            usage
        else
            echo -e "${RED}Unknown command: $1${NC}"
            usage
            exit 1
        fi
        ;;
esac