@echo off
REM Development Environment Setup Script for Windows
REM This script sets up the complete development environment

setlocal enabledelayedexpansion

set SCRIPT_DIR=%~dp0
set PROJECT_ROOT=%SCRIPT_DIR%..

echo ========================================
echo   Rick and Morty API - Dev Setup
echo ========================================
echo.

REM Check prerequisites
echo Checking prerequisites...

REM Check Docker
where docker >nul 2>&1
if errorlevel 1 (
    echo Error: Docker is not installed
    echo Please install Docker from: https://docs.docker.com/get-docker/
    exit /b 1
)
echo ✓ Docker is installed

REM Check Docker Compose
where docker-compose >nul 2>&1
if errorlevel 1 (
    echo Error: Docker Compose is not installed
    echo Please install Docker Compose from: https://docs.docker.com/compose/install/
    exit /b 1
)
echo ✓ Docker Compose is installed

REM Check Node.js
where node >nul 2>&1
if errorlevel 1 (
    echo Error: Node.js is not installed
    echo Please install Node.js 18+ from: https://nodejs.org/
    exit /b 1
)
echo ✓ Node.js is installed

REM Check npm
where npm >nul 2>&1
if errorlevel 1 (
    echo Error: npm is not installed
    exit /b 1
)
echo ✓ npm is installed

echo.

REM Setup environment file
echo Setting up environment...
if exist "%PROJECT_ROOT%\.env" (
    echo .env file already exists, skipping...
) else (
    if exist "%PROJECT_ROOT%\.env.development.local" (
        copy "%PROJECT_ROOT%\.env.development.local" "%PROJECT_ROOT%\.env"
        echo Created .env from .env.development.local
    ) else (
        echo Error: .env.development.local not found
        exit /b 1
    )
)

REM Install dependencies
echo Installing dependencies...
cd /d "%PROJECT_ROOT%"
call npm install
if errorlevel 1 (
    echo Error: Failed to install dependencies
    exit /b 1
)
echo ✓ Dependencies installed

REM Start databases
echo Starting development databases...
call "%SCRIPT_DIR%dev-db.bat" start
if errorlevel 1 (
    echo Error: Failed to start databases
    exit /b 1
)

REM Run migrations
echo Running database migrations...
call "%SCRIPT_DIR%dev-db.bat" migrate
if errorlevel 1 (
    echo Warning: Migrations may have failed, continuing...
)

REM Seed database
echo Seeding database...
call "%SCRIPT_DIR%dev-db.bat" seed
if errorlevel 1 (
    echo Warning: Seeding may have failed, continuing...
)

echo.
echo ========================================
echo   Development Environment Ready!
echo ========================================
echo.
echo Next Steps:
echo 1. Start the API in development mode:
echo    npm run dev
echo.
echo 2. Access the following URLs:
echo    - GraphQL Playground: http://localhost:4000/graphql
echo    - Swagger UI: http://localhost:4000/api-docs
echo    - Adminer ^(DB UI^): http://localhost:8080
echo    - Redis Commander: http://localhost:8081
echo.
echo 3. Useful commands:
echo    - Stop databases: scripts\dev-db.bat stop
echo    - View logs: scripts\dev-db.bat logs
echo    - Reset databases: scripts\dev-db.bat reset
echo.
echo For more details, see:
echo    - DEVELOPMENT_SETUP.md
echo    - README.md
echo.