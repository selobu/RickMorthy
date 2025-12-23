#!/usr/bin/env ts-node

/**
 * TypeScript Redis Connection Test
 * 
 * Standalone script to test Redis connection with TypeScript support
 * 
 * Usage:
 *   npx ts-node scripts/test-redis-connection.ts
 *   REDIS_URL=redis://:password@localhost:6379 npx ts-node scripts/test-redis-connection.ts
 */

import Redis from 'ioredis';

interface TestResult {
  success: boolean;
  step: string;
  duration?: number;
  error?: string;
  details?: any;
}

interface ConnectionTestSummary {
  overallSuccess: boolean;
  results: TestResult[];
  totalDuration: number;
  redisInfo?: {
    version: string;
    mode: string;
    uptime: string;
    memory: string;
    clients: string;
  };
}

class RedisConnectionTester {
  private client: Redis | null = null;
  private results: TestResult[] = [];
  private startTime: number = 0;

  constructor(private redisUrl: string) {}

  private async measureStep<T>(
    stepName: string,
    operation: () => Promise<T>
  ): Promise<T> {
    const stepStart = Date.now();
    
    try {
      const result = await operation();
      const duration = Date.now() - stepStart;
      
      this.results.push({
        success: true,
        step: stepName,
        duration
      });
      
      console.log(`✓ ${stepName} (${duration}ms)`);
      return result;
      
    } catch (error) {
      const duration = Date.now() - stepStart;
      
      this.results.push({
        success: false,
        step: stepName,
        duration,
        error: error instanceof Error ? error.message : String(error)
      });
      
      console.log(`✗ ${stepName} failed (${duration}ms): ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    }
  }

  private maskPassword(url: string): string {
    return url.replace(/:(.*?)@/, ':****@');
  }

  async runTests(): Promise<ConnectionTestSummary> {
    this.startTime = Date.now();
    this.results = [];
    
    console.log('🔍 Redis Connection Test');
    console.log('='.repeat(60));
    console.log(`Redis URL: ${this.maskPassword(this.redisUrl)}`);
    console.log(`Timestamp: ${new Date().toISOString()}`);
    console.log('');
    
    try {
      // Step 1: Create Redis client
      await this.measureStep('Creating Redis client', async () => {
        this.client = new Redis(this.redisUrl, {
          connectTimeout: 10000,
          maxRetriesPerRequest: 1,
          enableReadyCheck: true,
          retryStrategy: (times) => {
            console.log(`   Retry attempt ${times}`);
            if (times > 3) return null;
            return Math.min(times * 1000, 5000);
          }
        });

        // Set up event listeners for debugging
        this.client.on('connect', () => console.log('   Event: connecting...'));
        this.client.on('ready', () => console.log('   Event: ready'));
        this.client.on('error', (err) => console.log(`   Event: error - ${err.message}`));
      });

      // Step 2: Connect to Redis
      await this.measureStep('Connecting to Redis', async () => {
        await this.client!.connect();
      });

      // Step 3: Test PING command
      await this.measureStep('Testing PING command', async () => {
        const result = await this.client!.ping();
        if (result !== 'PONG') {
          throw new Error(`Expected PONG, got: ${result}`);
        }
      });

      // Step 4: Test basic operations
      const testKey = `test:connection:${Date.now()}`;
      const testValue = `test-value-${Date.now()}`;
      
      await this.measureStep('Testing SET operation', async () => {
        await this.client!.set(testKey, testValue, 'EX', 60);
      });

      await this.measureStep('Testing GET operation', async () => {
        const retrieved = await this.client!.get(testKey);
        if (retrieved !== testValue) {
          throw new Error(`Value mismatch. Expected: ${testValue}, Got: ${retrieved}`);
        }
      });

      await this.measureStep('Testing TTL operation', async () => {
        const ttl = await this.client!.ttl(testKey);
        if (ttl <= 0) {
          throw new Error(`Invalid TTL: ${ttl}`);
        }
      });

      await this.measureStep('Testing DEL operation', async () => {
        const deleted = await this.client!.del(testKey);
        if (deleted !== 1) {
          throw new Error(`Expected to delete 1 key, deleted: ${deleted}`);
        }
      });

      // Step 5: Get Redis info
      let redisInfo = null;
      try {
        redisInfo = await this.measureStep('Getting Redis INFO', async () => {
          const info = await this.client!.info();
          const lines = info.split('\n');
          
          return {
            version: lines.find(l => l.startsWith('redis_version:'))?.split(':')[1]?.trim() || 'unknown',
            mode: lines.find(l => l.startsWith('redis_mode:'))?.split(':')[1]?.trim() || 'unknown',
            uptime: lines.find(l => l.startsWith('uptime_in_seconds:'))?.split(':')[1]?.trim() || 'unknown',
            memory: lines.find(l => l.startsWith('used_memory_human:'))?.split(':')[1]?.trim() || 'unknown',
            clients: lines.find(l => l.startsWith('connected_clients:'))?.split(':')[1]?.trim() || 'unknown'
          };
        });
      } catch (error) {
        console.log('   Note: INFO command failed, but continuing with other tests');
      }

      // Step 6: Check database size
      await this.measureStep('Checking database size', async () => {
        const size = await this.client!.dbsize();
        console.log(`   Database contains ${size} keys`);
      });

      const totalDuration = Date.now() - this.startTime;
      const overallSuccess = this.results.every(r => r.success);

      console.log('');
      console.log('='.repeat(60));
      console.log(overallSuccess ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED');
      console.log('='.repeat(60));
      
      console.log(`\n📊 Summary:`);
      console.log(`Total duration: ${totalDuration}ms`);
      console.log(`Tests run: ${this.results.length}`);
      console.log(`Tests passed: ${this.results.filter(r => r.success).length}`);
      console.log(`Tests failed: ${this.results.filter(r => !r.success).length}`);
      
      if (redisInfo) {
        console.log(`\n📈 Redis Info:`);
        console.log(`  Version: ${redisInfo.version}`);
        console.log(`  Mode: ${redisInfo.mode}`);
        console.log(`  Uptime: ${redisInfo.uptime} seconds`);
        console.log(`  Memory: ${redisInfo.memory}`);
        console.log(`  Clients: ${redisInfo.clients}`);
      }

      return {
        overallSuccess,
        results: this.results,
        totalDuration,
        redisInfo
      };

    } catch (error) {
      const totalDuration = Date.now() - this.startTime;
      
      console.log('');
      console.log('='.repeat(60));
      console.log('❌ TEST FAILED');
      console.log('='.repeat(60));
      console.log(`\nTotal duration: ${totalDuration}ms`);
      console.log(`Tests completed: ${this.results.length}`);
      
      return {
        overallSuccess: false,
        results: this.results,
        totalDuration
      };
      
    } finally {
      await this.cleanup();
    }
  }

  private async cleanup(): Promise<void> {
    if (this.client) {
      try {
        console.log('\n🧹 Cleaning up...');
        await this.client.quit();
        console.log('Redis client disconnected');
      } catch (error) {
        console.log(`Error during cleanup: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  printTroubleshootingTips(): void {
    console.log('\n🔧 Troubleshooting Tips:');
    console.log('='.repeat(60));
    console.log('1. Check if Redis server is running:');
    console.log('   - Linux/Mac: Run `redis-cli ping`');
    console.log('   - Windows: Check Redis Windows Service');
    console.log('   - Docker: Run `docker ps | grep redis`');
    console.log('');
    console.log('2. Verify connection details:');
    console.log('   - Host: Should be reachable from this machine');
    console.log('   - Port: Default is 6379');
    console.log('   - Password: Check if Redis requires authentication');
    console.log('');
    console.log('3. Check Redis configuration:');
    console.log('   - bind: Should allow connections from this host');
    console.log('   - protected-mode: Should be "no" for remote connections');
    console.log('   - requirepass: Password if authentication is enabled');
    console.log('');
    console.log('4. Network/Firewall:');
    console.log('   - Check firewall rules on Redis server');
    console.log('   - Verify network connectivity');
    console.log('   - Check for VPN/proxy interference');
    console.log('');
    console.log('5. Common Redis URL formats:');
    console.log('   - redis://localhost:6379');
    console.log('   - redis://:password@localhost:6379');
    console.log('   - redis://username:password@localhost:6379');
    console.log('   - redis://hostname:port/database');
  }
}

async function main() {
  // Get Redis URL from environment or use default
  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  
  const tester = new RedisConnectionTester(redisUrl);
  
  try {
    const summary = await tester.runTests();
    
    if (!summary.overallSuccess) {
      tester.printTroubleshootingTips();
    }
    
    process.exit(summary.overallSuccess ? 0 : 1);
    
  } catch (error) {
    console.error('Fatal error during testing:', error);
    tester.printTroubleshootingTips();
    process.exit(1);
  }
}

// Run if this script is executed directly
if (require.main === module) {
  main().catch(error => {
    console.error('Unhandled error:', error);
    process.exit(1);
  });
}

export { RedisConnectionTester, type ConnectionTestSummary, type TestResult };