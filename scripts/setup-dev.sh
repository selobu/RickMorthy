#!/bin/bash

# Development Environment Setup Script
# This script sets up the complete development environment

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Rick and Morty API - Dev Setup       ${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Check prerequisites
echo -e "${BLUE}Checking prerequisites...${NC}"

# Check Docker
if ! command -v docker &> /dev/null; then
    echo -e "${RED}Error: Docker is not installed${NC}"
    echo "Please install Docker from: https://docs.docker.com/get-docker/"
    exit 1
fi
echo -e "${GREEN}✓ Docker is installed${NC}"

# Check Docker Compose
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}Error: Docker Compose is not installed${NC}"
    echo "Please install Docker Compose from: https://docs.docker.com/compose/install/"
    exit 1
fi
echo -e "${GREEN}✓ Docker Compose is installed${NC}"

# Check Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}Error: Node.js is not installed${NC}"
    echo "Please install Node.js 18+ from: https://nodejs.org/"
    exit 1
fi
echo -e "${GREEN}✓ Node.js is installed${NC}"

# Check npm
if ! command -v npm &> /dev/null; then
    echo -e "${RED}Error: npm is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✓ npm is installed${NC}"

echo ""

# Setup environment file
echo -e "${BLUE}Setting up environment...${NC}"
if [ -f "$PROJECT_ROOT/.env" ]; then
    echo -e "${YELLOW}.env file already exists, skipping...${NC}"
else
    if [ -f "$PROJECT_ROOT/.env.development.local" ]; then
        cp "$PROJECT_ROOT/.env.development.local" "$PROJECT_ROOT/.env"
        echo -e "${GREEN}Created .env from .env.development.local${NC}"
    else
        echo -e "${RED}Error: .env.development.local not found${NC}"
        exit 1
    fi
fi

# Make scripts executable
echo -e "${BLUE}Making scripts executable...${NC}"
chmod +x "$SCRIPT_DIR/dev-db.sh"
chmod +x "$SCRIPT_DIR/setup-dev.sh"
echo -e "${GREEN}Scripts are now executable${NC}"

# Install dependencies
echo -e "${BLUE}Installing dependencies...${NC}"
cd "$PROJECT_ROOT"
npm install
echo -e "${GREEN}Dependencies installed${NC}"

# Start databases
echo -e "${BLUE}Starting development databases...${NC}"
"$SCRIPT_DIR/dev-db.sh" start

# Run migrations
echo -e "${BLUE}Running database migrations...${NC}"
"$SCRIPT_DIR/dev-db.sh" migrate

# Seed database
echo -e "${BLUE}Seeding database...${NC}"
"$SCRIPT_DIR/dev-db.sh" seed

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  Development Environment Ready!       ${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${BLUE}Next Steps:${NC}"
echo "1. Start the API in development mode:"
echo "   ${YELLOW}npm run dev${NC}"
echo ""
echo "2. Access the following URLs:"
echo "   - GraphQL Playground: ${YELLOW}http://localhost:4000/graphql${NC}"
echo "   - Swagger UI: ${YELLOW}http://localhost:4000/api-docs${NC}"
echo "   - Adminer (DB UI): ${YELLOW}http://localhost:8080${NC}"
echo "   - Redis Commander: ${YELLOW}http://localhost:8081${NC}"
echo ""
echo "3. Useful commands:"
echo "   - Stop databases: ${YELLOW}./scripts/dev-db.sh stop${NC}"
echo "   - View logs: ${YELLOW}./scripts/dev-db.sh logs${NC}"
echo "   - Reset databases: ${YELLOW}./scripts/dev-db.sh reset${NC}"
echo ""
echo -e "${BLUE}For more details, see:${NC}"
echo "   - ${YELLOW}DEVELOPMENT_SETUP.md${NC}"
echo "   - ${YELLOW}README.md${NC}"
echo ""