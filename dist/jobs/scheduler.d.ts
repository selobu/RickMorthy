import { SyncStats } from '../services/character.service';
export declare class Scheduler {
    private characterService;
    private cacheService;
    private jobs;
    constructor();
    startAllJobs(): void;
    private startCharacterSyncJob;
    private startCacheCleanupJob;
    private startHealthCheckJob;
    private checkExternalApiHealth;
    startManualCharacterSync(): Promise<SyncStats>;
    startManualCacheCleanup(): Promise<number>;
    getJobStatus(): Array<{
        name: string;
        nextRun: Date | null;
        lastRun?: Date;
        running: boolean;
    }>;
    stopJob(jobName: string): boolean;
    startJob(jobName: string): boolean;
    stopAllJobs(): void;
    getSystemStats(): Promise<{
        jobs: Array<{
            name: string;
            status: string;
        }>;
        cache: any;
        lastSync?: string;
    }>;
    initializeFirstSync(): Promise<void>;
}
export declare function startCronJobs(): void;
//# sourceMappingURL=scheduler.d.ts.map