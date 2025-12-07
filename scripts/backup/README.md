# Backup and Recovery Procedures

This directory contains backup and recovery scripts for the Rick and Morty API project.

## Overview

The backup system provides comprehensive data protection for:
- PostgreSQL database (character data)
- Redis cache (cached queries and sessions)
- Application configuration and logs
- Docker volumes

## Backup Strategy

### 1. Database Backups
- **Full backups**: Daily at 2:00 AM
- **Incremental backups**: Hourly (WAL files)
- **Retention**: 30 days for daily backups, 7 days for hourly

### 2. Redis Backups
- **Snapshot backups**: Every 6 hours
- **AOF persistence**: Enabled with append-only mode
- **Retention**: 14 days

### 3. Application Backups
- **Configuration**: Daily
- **Logs**: Rotated daily, backed up weekly
- **Docker volumes**: Weekly

## Directory Structure

```
scripts/backup/
├── README.md                    # This file
├── backup.sh                    # Main backup script
├── restore.sh                   # Main restore script
├── backup-database.sh           # Database backup script
├── backup-redis.sh              # Redis backup script
├── backup-app.sh                # Application backup script
├── verify-backup.sh             # Backup verification script
├── cleanup-old-backups.sh       # Cleanup old backups
├── config/
│   ├── backup-config.sh         # Backup configuration
│   └── env.example              # Environment variables template
├── utils/
│   ├── logging.sh               # Logging utilities
│   ├── notifications.sh         # Notification utilities
│   └── health-check.sh          # Health check utilities
└── docs/
    ├── recovery-procedures.md   # Detailed recovery procedures
    └── disaster-recovery.md     # Disaster recovery plan
```

## Quick Start

### 1. Configure Environment
```bash
cp config/env.example config/.env
# Edit config/.env with your settings
```

### 2. Run Manual Backup
```bash
./backup.sh
```

### 3. Schedule Automatic Backups
```bash
# Add to crontab
crontab -e
# Add: 0 2 * * * /path/to/scripts/backup/backup.sh >> /var/log/backup.log 2>&1
```

## Recovery Procedures

### 1. Database Recovery
```bash
./restore.sh --database --backup-file=/path/to/backup.sql
```

### 2. Redis Recovery
```bash
./restore.sh --redis --backup-file=/path/to/backup.rdb
```

### 3. Full System Recovery
```bash
./restore.sh --full --backup-dir=/path/to/backup
```

## Monitoring and Alerts

- Backup logs: `/var/log/backup.log`
- Email notifications on backup failure
- Health checks before and after backup
- Backup verification with checksums

## Best Practices

1. **Test Recovery Regularly**: Test restore procedures quarterly
2. **Offsite Storage**: Store backups in multiple locations
3. **Encryption**: Encrypt sensitive backup data
4. **Monitoring**: Monitor backup success/failure rates
5. **Documentation**: Keep recovery procedures up to date

## Security Considerations

- Backup files contain sensitive data
- Use encryption for offsite backups
- Restrict access to backup scripts and files
- Rotate backup encryption keys regularly
- Audit backup access and operations

## Troubleshooting

See individual script documentation for troubleshooting steps.

## Support

For issues with backup and recovery procedures, contact the system administrator or DevOps team.