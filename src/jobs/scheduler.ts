import cron, { ScheduledTask } from 'node-cron';
import { CharacterService, SyncStats } from '../services/character.service';
import { CacheService } from '../cache/redis';
import { logger } from '../utils/logger';

export class Scheduler {
  private characterService: CharacterService;
  private cacheService: CacheService;
  private jobs: Map<string, ScheduledTask> = new Map();

  constructor() {
    this.characterService = new CharacterService();
    this.cacheService = new CacheService();
  }

  startAllJobs(): void {
    logger.info('Starting all scheduled jobs');
    
    // Start character sync job (every 12 hours)
    this.startCharacterSyncJob();
    
    // Start cache cleanup job (every 6 hours)
    this.startCacheCleanupJob();
    
    // Start health check job (every hour)
    this.startHealthCheckJob();
    
    logger.info(`Started ${this.jobs.size} scheduled jobs`);
  }

  private startCharacterSyncJob(): void {
    // Schedule to run every 12 hours at minute 0 of hour 0, 12
    const job = cron.schedule('0 0,12 * * *', async () => {
      logger.info('Starting scheduled character sync job');
      
      try {
        await this.characterService.syncCharactersFromApi();
        logger.info('Character sync job completed successfully');
      } catch (error) {
        logger.error('Character sync job failed:', error);
      }
    }, {
      scheduled: true,
      timezone: 'UTC'
    });

    this.jobs.set('character-sync', job);
    logger.info('Character sync job scheduled (every 12 hours at 00:00 and 12:00 UTC)');
  }

  private startCacheCleanupJob(): void {
    // Schedule to run every 6 hours at minute 30
    const job = cron.schedule('30 */6 * * *', async () => {
      logger.info('Starting scheduled cache cleanup job');
      
      try {
        // Clean up old cache entries
        const pattern = 'characters:*';
        const deleted = await this.cacheService.deletePattern(pattern);
        
        logger.info(`Cache cleanup completed. Deleted ${deleted} entries matching pattern: ${pattern}`);
        
        // Also clean up old individual character caches that might be stale
        const characterPattern = 'character:*';
        const characterDeleted = await this.cacheService.deletePattern(characterPattern);
        
        if (characterDeleted > 0) {
          logger.info(`Deleted ${characterDeleted} individual character cache entries`);
        }
      } catch (error) {
        logger.error('Cache cleanup job failed:', error);
      }
    }, {
      scheduled: true,
      timezone: 'UTC'
    });

    this.jobs.set('cache-cleanup', job);
    logger.info('Cache cleanup job scheduled (every 6 hours at minute 30)');
  }

  private startHealthCheckJob(): void {
    // Schedule to run every hour at minute 15
    const job = cron.schedule('15 * * * *', async () => {
      logger.info('Starting scheduled health check job');
      
      try {
        // Check Redis health
        const redisHealth = await this.cacheService.healthCheck();
        
        // Check database connection (simplified - would need actual DB check)
        const dbHealthy = true; // In real implementation, check DB connection
        
        // Check external API
        const apiHealthy = await this.checkExternalApiHealth();
        
        const healthStatus = {
          timestamp: new Date().toISOString(),
          redis: redisHealth,
          database: { healthy: dbHealthy },
          externalApi: { healthy: apiHealthy },
          overall: redisHealth.healthy && dbHealthy && apiHealthy
        };
        
        logger.info('Health check completed', healthStatus);
        
        // Store health status in cache for monitoring
        await this.cacheService.set(
          'system:health:latest',
          JSON.stringify(healthStatus),
          7200 // 2 hours TTL
        );
        
      } catch (error) {
        logger.error('Health check job failed:', error);
      }
    }, {
      scheduled: true,
      timezone: 'UTC'
    });

    this.jobs.set('health-check', job);
    logger.info('Health check job scheduled (every hour at minute 15)');
  }

  private async checkExternalApiHealth(): Promise<boolean> {
    try {
      // Simple check - try to fetch first page of characters
      const { RickMortyApiService } = await import('../services/rickmorty-api.service');
      const apiService = new RickMortyApiService();
      
      const result = await apiService.testConnection();
      return result;
    } catch (error) {
      logger.warn('External API health check failed:', error);
      return false;
    }
  }

  startManualCharacterSync(): Promise<SyncStats> {
    logger.info('Starting manual character sync');
    return this.characterService.syncCharactersFromApi();
  }

  startManualCacheCleanup(): Promise<number> {
    logger.info('Starting manual cache cleanup');
    return this.cacheService.deletePattern('characters:*');
  }

  getJobStatus(): Array<{
    name: string;
    nextRun: Date | null;
    lastRun?: Date;
    running: boolean;
  }> {
    const statuses: Array<{
      name: string;
      nextRun: Date | null;
      lastRun?: Date;
      running: boolean;
    }> = [];

    for (const [name, job] of this.jobs) {
      statuses.push({
        name,
        nextRun: job.nextDate()?.toDate() || null,
        running: job.getStatus() === 'scheduled'
      });
    }

    return statuses;
  }

  stopJob(jobName: string): boolean {
    const job = this.jobs.get(jobName);
    if (job) {
      job.stop();
      logger.info(`Stopped job: ${jobName}`);
      return true;
    }
    
    logger.warn(`Job not found: ${jobName}`);
    return false;
  }

  startJob(jobName: string): boolean {
    const job = this.jobs.get(jobName);
    if (job) {
      job.start();
      logger.info(`Started job: ${jobName}`);
      return true;
    }
    
    logger.warn(`Job not found: ${jobName}`);
    return false;
  }

  stopAllJobs(): void {
    logger.info('Stopping all scheduled jobs');
    
    for (const [name, job] of this.jobs) {
      job.stop();
      logger.debug(`Stopped job: ${name}`);
    }
    
    this.jobs.clear();
    logger.info('All jobs stopped');
  }

  async getSystemStats(): Promise<{
    jobs: Array<{ name: string; status: string }>;
    cache: any;
    lastSync?: string;
  }> {
    const jobStatuses = this.getJobStatus();
    
    const cacheStats = await this.cacheService.getStats();
    
    // Get last sync time from cache
    const lastSync = await this.cacheService.get('system:last-sync');
    
    return {
      jobs: jobStatuses.map(job => ({
        name: job.name,
        status: job.running ? 'running' : 'stopped',
        nextRun: job.nextRun?.toISOString()
      })),
      cache: cacheStats,
      lastSync: lastSync || undefined
    };
  }

  // One-time initialization sync
  async initializeFirstSync(): Promise<void> {
    logger.info('Starting initial character sync');
    
    try {
      // Check if we already have data
      const characterService = new CharacterService();
      const stats = await characterService.getCharacterStats();
      
      if (stats.total === 0) {
        logger.info('No characters found in database, performing initial sync');
        await characterService.syncCharactersFromApi();
        
        // Store sync timestamp
        await this.cacheService.set(
          'system:last-sync',
          new Date().toISOString(),
          0 // No expiration
        );
        
        logger.info('Initial character sync completed');
      } else {
        logger.info(`Database already contains ${stats.total} characters, skipping initial sync`);
      }
    } catch (error) {
      logger.error('Initial sync failed:', error);
      throw error;
    }
  }
}

// Export function to start cron jobs (used in app.ts)
export function startCronJobs(): void {
  const scheduler = new Scheduler();
  scheduler.startAllJobs();
  logger.info('Cron jobs started via startCronJobs function');
}