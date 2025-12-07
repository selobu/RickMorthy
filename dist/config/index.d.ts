export interface Config {
    port: number;
    nodeEnv: string;
    databaseUrl: string;
    databaseTestUrl: string;
    redisUrl: string;
    redisCacheTTL: number;
    rickAndMortyApiUrl: string;
    logLevel: string;
    enableCronJobs: boolean;
    cronUpdateSchedule: string;
    apiRateLimit: number;
    jwtSecret: string;
    cacheEnabled: boolean;
    cacheDefaultTTL: number;
    graphqlIntrospection: boolean;
    graphqlPlayground: boolean;
    graphqlTracing: boolean;
    enableMetrics: boolean;
    metricsPort: number;
    appVersion: string;
    healthCheckTimeout: number;
    healthCheckInterval: number;
}
declare const config: Config;
export { config };
//# sourceMappingURL=index.d.ts.map