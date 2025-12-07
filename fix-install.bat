@echo off
echo 🔧 Fixing npm installation issues for Rick and Morty API...
echo.

echo 1. Clearing npm cache...
call npm cache clean --force

echo 2. Checking npm authentication status...
call npm whoami 2>nul
if %errorlevel% neq 0 (
    echo    Not logged in to npm registry. Using public registry...
    call npm config set registry https://registry.npmjs.org/
)

echo 3. Updating package.json with correct versions...
echo Creating backup of package.json...
copy package.json package.json.backup 2>nul

echo Updating @as-integrations/express to version 4.0.0...
powershell -Command "(Get-Content package.json) -replace '\"@as-integrations/express\": \"\^2\.1\.0\"', '\"@as-integrations/express\": \"^4.0.0\"' | Set-Content package.json"

echo 4. Installing dependencies...
call npm install --no-audit --progress=false

if %errorlevel% equ 0 (
    echo ✅ Installation completed successfully!
    echo.
    echo If you still have issues:
    echo 1. Run: npm logout
    echo 2. Run: npm login (optional - skip if using public packages)
    echo 3. Run this script again
) else (
    echo ❌ Installation failed. Restoring original package.json...
    copy package.json.backup package.json 2>nul
    echo.
    echo Try these manual steps:
    echo 1. Delete node_modules folder
    echo 2. Delete package-lock.json
    echo 3. Run: npm cache clean --force
    echo 4. Run: npm install
)

pause