# Quick Fix for npm Installation Issues

## Problem
You're getting two errors:
1. `npm notice Access token expired or revoked. Please try logging in again.`
2. `npm error 404 Not Found - GET https://registry.npmjs.org/@as-integrations%2fexpress - Not found`

## Solution

### Option 1: Quick Fix (Recommended)
Run these commands in order:

```bash
# 1. Clear npm cache
npm cache clean --force

# 2. Remove existing node_modules and lock file
rm -rf node_modules package-lock.json

# 3. Use public registry (no authentication needed)
npm config set registry https://registry.npmjs.org/

# 4. Install dependencies
npm install
```

### Option 2: Manual Package.json Update
If Option 1 doesn't work, the package version needs correction:

1. **Edit `package.json`** and change line 27 from:
   ```json
   "@as-integrations/express": "^2.1.0",
   ```
   to:
   ```json
   "@as-integrations/express": "^4.0.0",
   ```

2. Then run:
   ```bash
   npm cache clean --force
   rm -rf node_modules package-lock.json
   npm install
   ```

### Option 3: Use the Provided Scripts
Run either:
- **Windows**: Double-click `fix-install.bat`
- **Linux/Mac**: Run `bash fix-install.sh`

## Why This Happened

1. **Authentication Issue**: Your npm token expired. Using the public registry without authentication fixes this.
2. **Package Version Issue**: `@as-integrations/express@^2.1.0` doesn't exist. The correct version for `@apollo/server@^4.10.0` is `^4.0.0`.

## Verification

After fixing, check if installation worked:
```bash
npm list @as-integrations/express
```

Should show version `4.x.x`.

## Alternative: Use Docker (No npm install needed)

If you continue having npm issues, use Docker instead:

```bash
docker-compose up --build
```

This will build and run everything in containers without needing local npm installation.