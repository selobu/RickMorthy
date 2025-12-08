#!/bin/bash

# Debug script for Docker Compose issues

echo "=== Docker Compose Debug Script ==="
echo ""

# Check if Docker Compose is running
echo "1. Checking Docker Compose status..."
docker-compose ps

echo ""
echo "2. Checking API container logs..."
docker-compose logs api

echo ""
echo "3. Checking environment variables in API container..."
docker-compose exec api env | grep -E "(POSTGRES|REDIS|DATABASE|NODE_ENV|PORT)"

echo ""
echo "4. Checking if API container can reach database..."
docker-compose exec api sh -c "nc -zv postgres 5432 && echo 'Database reachable' || echo 'Database NOT reachable'"

echo ""
echo "5. Checking if API container can reach Redis..."
docker-compose exec api sh -c "nc -zv redis 6379 && echo 'Redis reachable' || echo 'Redis NOT reachable'"

echo ""
echo "6. Checking application files in container..."
docker-compose exec api ls -la /app/

echo ""
echo "=== Debug complete ==="