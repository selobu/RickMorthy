# Recovery Procedures

This document outlines the step-by-step procedures for recovering the Rick and Morty API from backups.

## Table of Contents

1. [Emergency Contact Information](#emergency-contact-information)
2. [Recovery Scenarios](#recovery-scenarios)
3. [Pre-Recovery Checklist](#pre-recovery-checklist)
4. [Database Recovery](#database-recovery)
5. [Redis Recovery](#redis-recovery)
6. [Application Recovery](#application-recovery)
7. [Docker Volumes Recovery](#docker-volumes-recovery)
8. [Full System Recovery](#full-system-recovery)
9. [Post-Recovery Validation](#post-recovery-validation)
10. [Testing Recovery Procedures](#testing-recovery-procedures)

## Emergency Contact Information

| Role | Name | Contact | Availability |
|------|------|---------|--------------|
| System Administrator | | | 24/7 |
| Database Administrator | | | Business Hours |
| DevOps Engineer | | | 24/7 |
| Application Developer | | | Business Hours |

## Recovery Scenarios

### Scenario 1: Database Corruption
- **Symptoms**: Database queries failing, data inconsistencies
- **Impact**: Medium - Application may function with degraded performance
- **Recovery Time Objective (RTO)**: 2 hours
- **Recovery Point Objective (RPO)**: 15 minutes

### Scenario 2: Complete System Failure
- **Symptoms**: Entire system unavailable
- **Impact**: High - Complete service outage
- **RTO**: 4 hours
- **RPO**: 1 hour

### Scenario 3: Data Loss (Accidental Deletion)
- **Symptoms**: Specific data missing
- **Impact**: Variable - Depends on data importance
- **RTO**: 1 hour
- **RPO**: Point-in-time recovery possible

### Scenario 4: Security Breach
- **Symptoms**: Unauthorized access, data tampering
- **Impact**: Critical - Potential data loss and system compromise
- **RTO**: Immediate
- **RPO**: Last clean backup

## Pre-Recovery Checklist

Before starting any recovery procedure:

1. **Assess the Situation**
   - Determine the scope of the issue
   - Identify which components are affected
   - Estimate data loss window

2. **Notify Stakeholders**
   - Inform system administrators
   - Notify application owners
   - Update status page if available

3. **Gather Resources**
   - Identify the most recent valid backup
   - Ensure sufficient disk space for recovery
   - Have recovery scripts and documentation ready

4. **Document Everything**
   - Record start time of recovery
   - Note any error messages
   - Take screenshots if applicable

5. **Test Connectivity**
   - Verify network connectivity to backup storage
   - Test access to recovery systems
   - Ensure authentication credentials are available

## Database Recovery

### Step 1: Stop Database Services
```bash
# Stop PostgreSQL service
sudo systemctl stop postgresql

# Or if using Docker
docker-compose stop postgres
```

### Step 2: Identify Backup to Restore
```bash
# List available backups
ls -la /var/backups/rickmorty/

# Check backup metadata
cat /var/backups/rickmorty/backup_20240101_120000/database/metadata.json | jq .
```

### Step 3: Prepare for Restoration
```bash
# Create temporary directory
mkdir -p /tmp/db_recovery

# Copy backup files
cp -r /var/backups/rickmorty/backup_20240101_120000/database/* /tmp/db_recovery/

# Verify backup integrity
cd /tmp/db_recovery
sha256sum -c checksums.sha256
```

### Step 4: Restore Database

#### Option A: Using pg_restore (Custom Format)
```bash
# Drop existing database (if safe to do so)
sudo -u postgres dropdb rickmorty_db

# Create new database
sudo -u postgres createdb rickmorty_db

# Restore from backup
sudo -u postgres pg_restore -d rickmorty_db database.sql
```

#### Option B: Using psql (Plain SQL Format)
```bash
# Drop and recreate database
sudo -u postgres dropdb rickmorty_db
sudo -u postgres createdb rickmorty_db

# Restore from SQL dump
sudo -u postgres psql rickmorty_db < database.sql
```

#### Option C: Using Directory Format
```bash
# Drop and recreate database
sudo -u postgres dropdb rickmorty_db
sudo -u postgres createdb rickmorty_db

# Restore from directory format
sudo -u postgres pg_restore -d rickmorty_db -j 4 database.sql.d/
```

### Step 5: Verify Database Restoration
```bash
# Connect to database
sudo -u postgres psql rickmorty_db

# Run verification queries
SELECT COUNT(*) FROM characters;
SELECT COUNT(*) FROM episodes;
SELECT COUNT(*) FROM locations;

# Check database size
SELECT pg_size_pretty(pg_database_size('rickmorty_db'));

# Exit
\q
```

### Step 6: Start Database Services
```bash
# Start PostgreSQL service
sudo systemctl start postgresql

# Or if using Docker
docker-compose start postgres
```

## Redis Recovery

### Step 1: Stop Redis Services
```bash
# Stop Redis service
sudo systemctl stop redis-server

# Or if using Docker
docker-compose stop redis
```

### Step 2: Identify Backup to Restore
```bash
# Check Redis backup
ls -la /var/backups/rickmorty/backup_20240101_120000/redis/

# Check backup mode
cat /var/backups/rickmorty/backup_20240101_120000/redis/metadata.json | jq -r '.backup.mode'
```

### Step 3: Restore Redis Data

#### For RDB Backups:
```bash
# Copy RDB file to Redis data directory
sudo cp /var/backups/rickmorty/backup_20240101_120000/redis/dump.rdb /var/lib/redis/

# Set correct permissions
sudo chown redis:redis /var/lib/redis/dump.rdb
sudo chmod 660 /var/lib/redis/dump.rdb
```

#### For AOF Backups:
```bash
# Copy AOF file to Redis data directory
sudo cp /var/backups/rickmorty/backup_20240101_120000/redis/appendonly.aof /var/lib/redis/

# Set correct permissions
sudo chown redis:redis /var/lib/redis/appendonly.aof
sudo chmod 660 /var/lib/redis/appendonly.aof
```

### Step 4: Start Redis Services
```bash
# Start Redis service
sudo systemctl start redis-server

# Or if using Docker
docker-compose start redis
```

### Step 5: Verify Redis Restoration
```bash
# Connect to Redis
redis-cli

# Check Redis info
INFO keyspace
INFO memory

# Test with sample keys
SET test_recovery "success"
GET test_recovery
DEL test_recovery

# Exit
exit
```

## Application Recovery

### Step 1: Stop Application Services
```bash
# Stop application
sudo systemctl stop rickmorty-api

# Or if using Docker
docker-compose stop api
```

### Step 2: Restore Application Files
```bash
# Navigate to application directory
cd /opt/rickmorty-api

# Restore configuration files
cp /var/backups/rickmorty/backup_20240101_120000/application/.env .
cp /var/backups/rickmorty/backup_20240101_120000/application/.env.example .
cp /var/backups/rickmorty/backup_20240101_120000/application/docker-compose.yml .

# Restore other important files
for file in package.json tsconfig.json jest.config.js; do
    if [ -f "/var/backups/rickmorty/backup_20240101_120000/application/$file" ]; then
        cp "/var/backups/rickmorty/backup_20240101_120000/application/$file" .
    fi
done
```

### Step 3: Restore Dependencies
```bash
# Install Node.js dependencies
npm install

# Or if using Docker, rebuild image
docker-compose build api
```

### Step 4: Start Application Services
```bash
# Start application
sudo systemctl start rickmorty-api

# Or if using Docker
docker-compose up -d api
```

### Step 5: Verify Application Restoration
```bash
# Check application status
curl http://localhost:3000/health

# Test API endpoints
curl http://localhost:3000/api/characters
curl http://localhost:3000/api/episodes

# Check application logs
sudo journalctl -u rickmorty-api -f
# Or for Docker
docker-compose logs -f api
```

## Docker Volumes Recovery

### Step 1: Stop Docker Services
```bash
# Stop all Docker containers
docker-compose down
```

### Step 2: Restore Docker Volumes
```bash
# List volumes to restore
cat /var/backups/rickmorty/backup_20240101_120000/docker/metadata.json | jq -r '.backup.volumes[]'

# Restore each volume
for volume in rickmorty_postgres_data rickmorty_redis_data; do
    if [ -f "/var/backups/rickmorty/backup_20240101_120000/docker/${volume}.tar.gz" ]; then
        echo "Restoring volume: $volume"
        
        # Remove existing volume
        docker volume rm $volume 2>/dev/null || true
        
        # Create new volume
        docker volume create $volume
        
        # Restore data
        docker run --rm -v $volume:/data -v /var/backups/rickmorty/backup_20240101_120000/docker:/backup alpine \
            sh -c "cd /data && tar xzf /backup/${volume}.tar.gz"
    fi
done
```

### Step 3: Start Docker Services
```bash
# Start all services
docker-compose up -d
```

## Full System Recovery

### Step 1: Prepare Recovery Environment
```bash
# Create recovery directory
mkdir -p /recovery
cd /recovery

# Copy entire backup
cp -r /var/backups/rickmorty/backup_20240101_120000/* .
```

### Step 2: Verify Backup Integrity
```bash
# Run comprehensive verification
./scripts/backup/verify-backup.sh /recovery/backup_20240101_120000
```

### Step 3: Restore in Order
1. **Infrastructure**: Docker volumes, network configuration
2. **Data Layer**: Database, Redis
3. **Application Layer**: Code, configuration, dependencies
4. **Monitoring**: Logs, metrics, alerts

### Step 4: Execute Recovery Script
```bash
# Use the restore script
./scripts/backup/restore.sh /recovery/backup_20240101_120000
```

## Post-Recovery Validation

### 1. System Health Checks
```bash
# Run health checks
./scripts/backup/utils/health-check.sh

# Check service status
systemctl list-units --type=service --state=running | grep -E "(postgres|redis|rickmorty)"
```

### 2. Data Integrity Verification
```bash
# Verify database consistency
sudo -u postgres psql rickmorty_db -c "VACUUM ANALYZE;"

# Check Redis data
redis-cli --scan --pattern "*" | wc -l

# Verify application data
curl -s http://localhost:3000/api/health | jq .
```

### 3. Performance Testing
```bash
# Run basic performance tests
ab -n 100 -c 10 http://localhost:3000/api/characters

# Check response times
curl -w "@curl-format.txt" -o /dev/null -s http://localhost:3000/api/characters
```

### 4. Security Validation
```bash
# Check for open ports
sudo netstat -tulpn | grep -E "(3000|5432|6379)"

# Verify firewall rules
sudo iptables -L -n

# Check SSL/TLS certificates
openssl s_client -connect localhost:3000 -servername rickmorty-api.example.com </dev/null 2>/dev/null | openssl x509 -noout -dates
```

## Testing Recovery Procedures

### Regular Testing Schedule
- **Monthly**: Database recovery test
- **Quarterly**: Full application recovery test
- **Biannually**: Complete system recovery drill
- **Annually**: Disaster recovery exercise

### Test Documentation
For each test, document:
1. Test date and time
2. Participants
3. Backup version used
4. Recovery time achieved
5. Issues encountered
6. Lessons learned
7. Improvement actions

### Success Criteria
- Recovery completed within RTO
- Data loss within RPO
- All services functional post-recovery
- No data corruption detected
- Performance meets SLAs

## Appendices

### A. Recovery Scripts Location
- Main restore script: `scripts/backup/restore.sh`
- Database restore: `scripts/backup/restore-database.sh`
- Redis restore: `scripts/backup/restore-redis.sh`
- Application restore: `scripts/backup/restore-app.sh`

### B. Backup Retention Policy
- Daily backups: 30 days
- Weekly backups: 12 weeks
- Monthly backups: 12 months
- Yearly backups: 7 years

### C. Recovery Time Estimates
| Component | Estimated Recovery Time |
|-----------|-------------------------|
| Database | 15-30 minutes |
| Redis | 5-10 minutes |
| Application | 10-20 minutes |
| Full System | 1-2 hours |

### D. Troubleshooting Common Issues

#### Issue: Database Restoration Fails
**Solution**: 
1. Check PostgreSQL version compatibility
2. Verify backup file integrity
3. Ensure sufficient disk space
4. Check PostgreSQL logs: `/var/log/postgresql/postgresql-*.log`

#### Issue: Redis Won't Start After Restoration
**Solution**:
1. Check file permissions on RDB/AOF files
2. Verify Redis configuration
3. Check Redis logs: `/var/log/redis/redis-server.log`
4. Try starting Redis with `redis-server --daemonize no` for debugging

#### Issue: Application Dependencies Missing
**Solution**:
1. Run `npm install` or `yarn install`
2. Check `package.json` version compatibility
3. Verify Node.js version
4. Clear npm cache: `npm cache clean --force`

---

**Last Updated**: $(date +%Y-%m-%d)
**Next Review Date**: $(date -d "+6 months" +%Y-%m-%d)
**Document Version**: 1.0