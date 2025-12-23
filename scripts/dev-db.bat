@echo off
REM Development Database Manager Script for Windows
REM This script helps manage Docker Compose databases for local development

setlocal enabledelayedexpansion

set SCRIPT_DIR=%~dp0
set PROJECT_ROOT=%SCRIPT_DIR%..
set ENV_FILE=%PROJECT_ROOT%\.env.development.local

REM Colors (Windows doesn't support ANSI colors in standard cmd, but we'll use them for PowerShell)
if "%1"=="--powershell" (
    set RED=[Console]::ForegroundColor='Red'
    set GREEN=[Console]::ForegroundColor='Green'
    set YELLOW=[Console]::ForegroundColor='Yellow'
    set BLUE=[Console]::ForegroundColor='Blue'
    set NC=[Console]::ResetColor
) else (
    set RED=
    set GREEN=
    set YELLOW=
    set BLUE=
    set NC=
)

REM Load environment variables
if exist "%ENV_FILE%" (
    echo Loading environment from %ENV_FILE%
    for /f "usebackq tokens=1,2 delims==" %%i in ("%ENV_FILE%") do (
        if not "%%i"=="" if not "%%i:~0,1%"=="#" (
            set %%i=%%j
        )
    )
) else (
    echo Warning: %ENV_FILE% not found, using defaults
)

REM Function to print usage
:usage
echo Usage: %~n0 [command]
echo Commands:
echo   start     - Start development databases
echo   stop      - Stop development databases
echo   restart   - Restart development databases
echo   status    - Show status of development databases
echo   logs      - Show logs from development databases
echo   reset     - Stop, remove volumes, and start fresh
echo   psql      - Connect to PostgreSQL with psql
echo   redis-cli - Connect to Redis with redis-cli
echo   migrate   - Run database migrations
echo   seed      - Seed the database
echo   help      - Show this help message
echo.
echo Examples:
echo   %~n0 start      # Start databases
echo   %~n0 logs       # Show database logs
echo   %~n0 psql       # Connect to PostgreSQL
goto :eof

REM Function to start databases
:start
echo Starting development databases...
cd /d "%PROJECT_ROOT%"
docker-compose -f docker-compose.dev-db.yml up -d

echo Waiting for databases to be ready...

REM Wait for PostgreSQL
echo -n Waiting for PostgreSQL...
:wait_postgres
docker exec rickmorty-postgres-dev pg_isready -U "%POSTGRES_USER%" >nul 2>&1
if errorlevel 1 (
    echo -n .
    timeout /t 1 /nobreak >nul
    goto wait_postgres
)
echo  ✓

REM Wait for Redis
echo -n Waiting for Redis...
:wait_redis
docker exec rickmorty-redis-dev redis-cli -a "%REDIS_PASSWORD%" ping >nul 2>&1
if errorlevel 1 (
    echo -n .
    timeout /t 1 /nobreak >nul
    goto wait_redis
)
echo  ✓

echo Development databases started successfully!
echo.
echo Connection Details:
echo PostgreSQL: postgresql://%POSTGRES_USER%:****@localhost:%POSTGRES_PORT%/%POSTGRES_DB%
echo Redis: redis://:****@localhost:%REDIS_PORT%
echo Adminer ^(DB UI^): http://localhost:%ADMINER_PORT%
echo Redis Commander: http://localhost:%REDIS_COMMANDER_PORT%
goto :eof

REM Function to stop databases
:stop
echo Stopping development databases...
cd /d "%PROJECT_ROOT%"
docker-compose -f docker-compose.dev-db.yml down
echo Development databases stopped.
goto :eof

REM Function to restart databases
:restart
call :stop
call :start
goto :eof

REM Function to show status
:status
cd /d "%PROJECT_ROOT%"
echo Development Database Status:
docker-compose -f docker-compose.dev-db.yml ps

echo.
echo Container Details:
docker ps --filter "name=rickmorty" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
goto :eof

REM Function to show logs
:logs
cd /d "%PROJECT_ROOT%"
echo Development Database Logs:
docker-compose -f docker-compose.dev-db.yml logs -f %2 %3 %4 %5 %6 %7 %8 %9
goto :eof

REM Function to reset databases
:reset
echo WARNING: This will remove all database data!
set /p confirm=Are you sure you want to reset the databases? (y/N): 
if /i "!confirm!"=="y" (
    call :stop
    echo Removing volumes...
    cd /d "%PROJECT_ROOT%"
    docker-compose -f docker-compose.dev-db.yml down -v
    echo Volumes removed.
    call :start
) else (
    echo Reset cancelled.
)
goto :eof

REM Function to connect to PostgreSQL
:psql
echo Connecting to PostgreSQL...
docker exec -it rickmorty-postgres-dev psql -U "%POSTGRES_USER%" -d "%POSTGRES_DB%"
goto :eof

REM Function to connect to Redis
:redis-cli
echo Connecting to Redis...
docker exec -it rickmorty-redis-dev redis-cli -a "%REDIS_PASSWORD%"
goto :eof

REM Function to run migrations
:migrate
echo Running database migrations...
cd /d "%PROJECT_ROOT%"
call npm run migrate
goto :eof

REM Function to seed database
:seed
echo Seeding database...
cd /d "%PROJECT_ROOT%"
call npm run seed
goto :eof

REM Main command handling
if "%1"=="" goto usage

if "%1"=="start" goto start
if "%1"=="stop" goto stop
if "%1"=="restart" goto restart
if "%1"=="status" goto status
if "%1"=="logs" goto logs
if "%1"=="reset" goto reset
if "%1"=="psql" goto psql
if "%1"=="redis-cli" goto redis-cli
if "%1"=="migrate" goto migrate
if "%1"=="seed" goto seed
if "%1"=="help" goto usage
if "%1"=="--help" goto usage
if "%1"=="-h" goto usage

echo Unknown command: %1
goto usage