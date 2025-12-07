"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Scheduler = void 0;
exports.startCronJobs = startCronJobs;
const node_cron_1 = __importDefault(require("node-cron"));
const character_service_1 = require("../services/character.service");
const redis_1 = require("../cache/redis");
const logger_1 = require("../utils/logger");
class Scheduler {
    characterService;
    cacheService;
    jobs = new Map();
    constructor() {
        this.characterService = new character_service_1.CharacterService();
        this.cacheService = new redis_1.CacheService();
    }
    startAllJobs() {
        logger_1.logger.info('Starting all scheduled jobs');
        this.startCharacterSyncJob();
        this.startCacheCleanupJob();
        this.startHealthCheckJob();
        logger_1.logger.info(`Started ${this.jobs.size} scheduled jobs`);
    }
    startCharacterSyncJob() {
        const job = node_cron_1.default.schedule('0 0,12 * * *', async () => {
            logger_1.logger.info('Starting scheduled character sync job');
            try {
                await this.characterService.syncCharactersFromApi();
                logger_1.logger.info('Character sync job completed successfully');
            }
            catch (error) {
                logger_1.logger.error('Character sync job failed:', error);
            }
        }, {
            scheduled: true,
            timezone: 'UTC'
        });
        this.jobs.set('character-sync', job);
        logger_1.logger.info('Character sync job scheduled (every 12 hours at 00:00 and 12:00 UTC)');
    }
    startCacheCleanupJob() {
        const job = node_cron_1.default.schedule('30 */6 * * *', async () => {
            logger_1.logger.info('Starting scheduled cache cleanup job');
            try {
                const pattern = 'characters:*';
                const deleted = await this.cacheService.deletePattern(pattern);
                logger_1.logger.info(`Cache cleanup completed. Deleted ${deleted} entries matching pattern: ${pattern}`);
                const characterPattern = 'character:*';
                const characterDeleted = await this.cacheService.deletePattern(characterPattern);
                if (characterDeleted > 0) {
                    logger_1.logger.info(`Deleted ${characterDeleted} individual character cache entries`);
                }
            }
            catch (error) {
                logger_1.logger.error('Cache cleanup job failed:', error);
            }
        }, {
            scheduled: true,
            timezone: 'UTC'
        });
        this.jobs.set('cache-cleanup', job);
        logger_1.logger.info('Cache cleanup job scheduled (every 6 hours at minute 30)');
    }
    startHealthCheckJob() {
        const job = node_cron_1.default.schedule('15 * * * *', async () => {
            logger_1.logger.info('Starting scheduled health check job');
            try {
                const redisHealth = await this.cacheService.healthCheck();
                const dbHealthy = true;
                const apiHealthy = await this.checkExternalApiHealth();
                const healthStatus = {
                    timestamp: new Date().toISOString(),
                    redis: redisHealth,
                    database: { healthy: dbHealthy },
                    externalApi: { healthy: apiHealthy },
                    overall: redisHealth.healthy && dbHealthy && apiHealthy
                };
                logger_1.logger.info('Health check completed', healthStatus);
                await this.cacheService.set('system:health:latest', JSON.stringify(healthStatus), 7200);
            }
            catch (error) {
                logger_1.logger.error('Health check job failed:', error);
            }
        }, {
            scheduled: true,
            timezone: 'UTC'
        });
        this.jobs.set('health-check', job);
        logger_1.logger.info('Health check job scheduled (every hour at minute 15)');
    }
    async checkExternalApiHealth() {
        try {
            const { RickMortyApiService } = await Promise.resolve().then(() => __importStar(require('../services/rickmorty-api.service')));
            const apiService = new RickMortyApiService();
            const result = await apiService.testConnection();
            return result;
        }
        catch (error) {
            logger_1.logger.warn('External API health check failed:', error);
            return false;
        }
    }
    startManualCharacterSync() {
        logger_1.logger.info('Starting manual character sync');
        return this.characterService.syncCharactersFromApi();
    }
    startManualCacheCleanup() {
        logger_1.logger.info('Starting manual cache cleanup');
        return this.cacheService.deletePattern('characters:*');
    }
    getJobStatus() {
        const statuses = [];
        for (const [name, job] of this.jobs) {
            statuses.push({
                name,
                nextRun: job.nextDate()?.toDate() || null,
                running: job.getStatus() === 'scheduled'
            });
        }
        return statuses;
    }
    stopJob(jobName) {
        const job = this.jobs.get(jobName);
        if (job) {
            job.stop();
            logger_1.logger.info(`Stopped job: ${jobName}`);
            return true;
        }
        logger_1.logger.warn(`Job not found: ${jobName}`);
        return false;
    }
    startJob(jobName) {
        const job = this.jobs.get(jobName);
        if (job) {
            job.start();
            logger_1.logger.info(`Started job: ${jobName}`);
            return true;
        }
        logger_1.logger.warn(`Job not found: ${jobName}`);
        return false;
    }
    stopAllJobs() {
        logger_1.logger.info('Stopping all scheduled jobs');
        for (const [name, job] of this.jobs) {
            job.stop();
            logger_1.logger.debug(`Stopped job: ${name}`);
        }
        this.jobs.clear();
        logger_1.logger.info('All jobs stopped');
    }
    async getSystemStats() {
        const jobStatuses = this.getJobStatus();
        const cacheStats = await this.cacheService.getStats();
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
    async initializeFirstSync() {
        logger_1.logger.info('Starting initial character sync');
        try {
            const characterService = new character_service_1.CharacterService();
            const stats = await characterService.getCharacterStats();
            if (stats.total === 0) {
                logger_1.logger.info('No characters found in database, performing initial sync');
                await characterService.syncCharactersFromApi();
                await this.cacheService.set('system:last-sync', new Date().toISOString(), 0);
                logger_1.logger.info('Initial character sync completed');
            }
            else {
                logger_1.logger.info(`Database already contains ${stats.total} characters, skipping initial sync`);
            }
        }
        catch (error) {
            logger_1.logger.error('Initial sync failed:', error);
            throw error;
        }
    }
}
exports.Scheduler = Scheduler;
function startCronJobs() {
    const scheduler = new Scheduler();
    scheduler.startAllJobs();
    logger_1.logger.info('Cron jobs started via startCronJobs function');
}
//# sourceMappingURL=scheduler.js.map