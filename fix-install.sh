#!/bin/bash

# Fix npm installation issues for Rick and Morty API

echo "🔧 Fixing npm installation issues..."

# Step 1: Clear npm cache
echo "1. Clearing npm cache..."
npm cache clean --force

# Step 2: Check if we're logged in
echo "2. Checking npm authentication status..."
npm whoami 2>/dev/null
if [ $? -ne 0 ]; then
    echo "   Not logged in to npm registry. Trying public registry..."
    # Use public registry without authentication
    npm config set registry https://registry.npmjs.org/
fi

# Step 3: Create a temporary package.json with corrected versions
echo "3. Creating corrected package.json..."
cat > package-corrected.json << 'EOF'
{
  "name": "rick-and-morty-api",
  "version": "1.0.0",
  "description": "GraphQL API for searching Rick and Morty characters with caching and database storage",
  "main": "dist/app.js",
  "scripts": {
    "dev": "nodemon src/app.ts",
    "build": "tsc",
    "start": "node dist/app.js",
    "test": "jest",
    "test:unit": "jest --testPathPattern=unit",
    "test:integration": "jest --testPathPattern=integration",
    "test:e2e": "jest --testPathPattern=e2e",
    "test:coverage": "jest --coverage",
    "lint": "eslint src/**/*.ts",
    "lint:fix": "eslint src/**/*.ts --fix",
    "format": "prettier --write src/**/*.ts",
    "migrate": "ts-node src/database/migrate.ts",
    "seed": "ts-node src/database/seed.ts",
    "type-check": "tsc --noEmit"
  },
  "keywords": ["graphql", "api", "rick-and-morty", "nodejs", "express", "redis", "postgresql"],
  "author": "",
  "license": "MIT",
  "dependencies": {
    "express": "^4.18.2",
    "@apollo/server": "^4.10.0",
    "@as-integrations/express": "^4.0.0",
    "graphql": "^16.8.0",
    "sequelize": "^6.35.0",
    "pg": "^8.11.3",
    "pg-hstore": "^2.3.4",
    "ioredis": "^5.3.2",
    "dotenv": "^16.3.1",
    "cors": "^2.8.5",
    "helmet": "^7.0.0",
    "compression": "^1.7.4",
    "node-cron": "^3.0.2",
    "winston": "^3.10.0",
    "umzug": "^3.5.0",
    "type-graphql": "^2.0.0-rc.2",
    "reflect-metadata": "^0.2.0",
    "swagger-ui-express": "^5.0.0",
    "yaml": "^2.3.4"
  },
  "devDependencies": {
    "typescript": "^5.2.2",
    "ts-node": "^10.9.1",
    "@types/node": "^20.8.0",
    "@types/express": "^4.17.20",
    "@types/cors": "^2.8.15",
    "@types/compression": "^1.7.2",
    "nodemon": "^3.0.1",
    "jest": "^29.7.0",
    "ts-jest": "^29.1.1",
    "@types/jest": "^29.5.5",
    "supertest": "^6.3.3",
    "@types/supertest": "^2.0.15",
    "eslint": "^8.51.0",
    "@typescript-eslint/eslint-plugin": "^6.7.3",
    "@typescript-eslint/parser": "^6.7.3",
    "prettier": "^3.0.3",
    "eslint-config-prettier": "^9.0.0",
    "eslint-plugin-prettier": "^5.0.0",
    "jest-mock-extended": "^3.0.5"
  },
  "engines": {
    "node": ">=16.0.0"
  }
}
EOF

echo "4. Installing dependencies with corrected versions..."
npm install --no-audit --progress=false

echo "✅ Installation fix script completed!"
echo ""
echo "If you still have issues, try:"
echo "1. npm logout"
echo "2. npm login (or skip login for public packages)"
echo "3. Run this script again"