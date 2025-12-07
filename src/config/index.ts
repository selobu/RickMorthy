import dotenv from 'dotenv';

dotenv.config();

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

const config: Config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:5432/rick_and_morty_db',
  databaseTestUrl: process.env.DATABASE_TEST_URL || 'postgresql://postgres:postgres@127.0.0.1:5432/rick_and_morty_test_db',
  redisUrl: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
  redisCacheTTL: parseInt(process.env.REDIS_CACHE_TTL || '3600', 10),
  rickAndMortyApiUrl: process.env.RICK_AND_MORTY_API_URL || 'https://rickandmortyapi.com/graphql',
  logLevel: process.env.LOG_LEVEL || 'info',
  enableCronJobs: process.env.ENABLE_CRON_JOBS === 'true',
  cronUpdateSchedule: process.env.CRON_UPDATE_SCHEDULE || '0 */12 * * *',
  apiRateLimit: parseInt(process.env.API_RATE_LIMIT || '100', 10),
  jwtSecret: process.env.JWT_SECRET || 'your_jwt_secret_key_here_change_in_production',
  cacheEnabled: process.env.CACHE_ENABLED === 'true',
  cacheDefaultTTL: parseInt(process.env.CACHE_DEFAULT_TTL || '300', 10),
  graphqlIntrospection: process.env.GRAPHQL_INTROSPECTION !== 'false',
  graphqlPlayground: process.env.GRAPHQL_PLAYGROUND !== 'false',
  graphqlTracing: process.env.GRAPHQL_TRACING === 'true',
  enableMetrics: process.env.ENABLE_METRICS === 'true',
  metricsPort: parseInt(process.env.METRICS_PORT || '9090', 10),
  appVersion: process.env.APP_VERSION || '1.0.0',
  healthCheckTimeout: parseInt(process.env.HEALTH_CHECK_TIMEOUT || '5000', 10),
  healthCheckInterval: parseInt(process.env.HEALTH_CHECK_INTERVAL || '30000', 10),
};

// Validate required configuration
const requiredEnvVars = ['DATABASE_URL'];
if (config.nodeEnv === 'production') {
  requiredEnvVars.push('REDIS_URL', 'JWT_SECRET');
}

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.warn(`Warning: ${envVar} is not set in environment variables`);
    if (config.nodeEnv === 'production' && (envVar === 'JWT_SECRET' || envVar === 'REDIS_URL')) {
      console.error(`Error: ${envVar} is required in production environment`);
      process.exit(1);
    }
  }
}

// Log configuration summary in development
if (config.nodeEnv === 'development') {
  console.log('Configuration loaded:');
  console.log(`- Environment: ${config.nodeEnv}`);
  console.log(`- Port: ${config.port}`);
  console.log(`- Database: ${config.databaseUrl.replace(/:[^:]*@/, ':****@')}`);
  console.log(`- Redis: ${config.redisUrl.replace(/:[^:]*@/, ':****@')}`);
  console.log(`- Cache TTL: ${config.redisCacheTTL}s`);
  console.log(`- Cron Jobs: ${config.enableCronJobs ? 'Enabled' : 'Disabled'}`);
}

export { config };