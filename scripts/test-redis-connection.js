#!/usr/bin/env node

/**
 * Redis Connection Test Script
 * 
 * This script provides an independent way to test Redis connection
 * without running the entire application.
 * 
 * Usage:
 *   node scripts/test-redis-connection.js
 *   node scripts/test-redis-connection.js --url redis://:password@localhost:6379
 *   node scripts/test-redis-connection.js --help
 * 
 * Environment Variables:
 *   REDIS_URL - Full Redis URL (e.g., redis://:password@host:port)
 *   REDIS_HOST - Redis host (default: localhost)
 *   REDIS_PORT - Redis port (default: 6379)
 *   REDIS_PASSWORD - Redis password (default: redis123)
 * 
 * The script will use REDIS_URL if available, otherwise it will construct
 * the URL from individual environment variables following the docker-compose
 * configuration pattern.
 */

const Redis = require('ioredis');
const { program } = require('commander');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Configure CLI
program
  .name('test-redis-connection')
  .description('Test Redis connection independently')
  .option('-u, --url <url>', 'Redis URL (default: from REDIS_URL env var or constructed from REDIS_HOST, REDIS_PORT, REDIS_PASSWORD)')
  .option('-t, --timeout <seconds>', 'Connection timeout in seconds', '10')
  .option('-v, --verbose', 'Enable verbose logging', false)
  .option('--test-operations', 'Test basic Redis operations', false)
  .parse(process.argv);

const options = program.opts();

class RedisConnectionTester {
  constructor(url, timeoutSeconds = 10, verbose = false) {
    this.url = url;
    this.timeoutMs = timeoutSeconds * 1000;
    this.verbose = verbose;
    this.client = null;
    this.connected = false;
  }

  log(message, level = 'info') {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level.toUpperCase()}]`;
    
    if (level === 'error') {
      console.error(`${prefix} ${message}`);
    } else if (this.verbose || level === 'error' || level === 'warn') {
      console.log(`${prefix} ${message}`);
    }
  }

  async connect() {
    try {
      this.log(`Connecting to Redis at: ${this.url}`);
      this.log(`Timeout: ${this.timeoutMs}ms`);
      
      this.client = new Redis(this.url, {
        connectTimeout: this.timeoutMs,
        maxRetriesPerRequest: 1,
        enableReadyCheck: true,
        retryStrategy: (times) => {
          if (times > 3) {
            this.log('Max retry attempts reached', 'warn');
            return null;
          }
          const delay = Math.min(times * 1000, 5000);
          this.log(`Retry attempt ${times}, delay: ${delay}ms`, 'warn');
          return delay;
        }
      });

      // Set up event listeners for logging
      this.client.on('connect', () => {
        this.log('Redis connecting...');
      });

      this.client.on('ready', () => {
        this.connected = true;
        this.log('Redis connection ready');
      });

      this.client.on('error', (error) => {
        this.log(`Redis error: ${error.message}`, 'error');
        this.connected = false;
      });

      this.client.on('close', () => {
        this.log('Redis connection closed', 'warn');
        this.connected = false;
      });

      // Wait for connection with timeout - ioredis connects automatically
      // Check if already connected
      if (this.client.status === 'ready') {
        this.log('Redis already connected');
        this.connected = true;
        return true;
      }

      // If already connecting, wait for it
      if (this.client.status === 'connecting') {
        this.log('Redis is connecting, waiting...');
      }

      // Wait for connection with timeout
      return await new Promise((resolve, reject) => {
        let readyHandler, errorHandler;
        const timeoutId = setTimeout(() => {
          // Clean up listeners
          if (readyHandler) this.client.removeListener('ready', readyHandler);
          if (errorHandler) this.client.removeListener('error', errorHandler);
          reject(new Error(`Connection timeout after ${this.timeoutMs}ms`));
        }, this.timeoutMs);

        // Use existing 'ready' and 'error' listeners
        readyHandler = () => {
          clearTimeout(timeoutId);
          this.connected = true;
          resolve(true);
        };

        errorHandler = (error) => {
          clearTimeout(timeoutId);
          this.connected = false;
          reject(error);
        };

        this.client.once('ready', readyHandler);
        this.client.once('error', errorHandler);
      });
    } catch (error) {
      this.log(`Failed to connect: ${error.message}`, 'error');
      return false;
    }
  }

  async testPing() {
    try {
      this.log('Testing PING command...');
      const start = Date.now();
      const response = await this.client.ping();
      const latency = Date.now() - start;
      
      if (response === 'PONG') {
        this.log(`✓ PING successful (latency: ${latency}ms)`);
        return { success: true, latency, response };
      } else {
        this.log(`✗ Unexpected PING response: ${response}`, 'error');
        return { success: false, latency, response };
      }
    } catch (error) {
      this.log(`✗ PING failed: ${error.message}`, 'error');
      return { success: false, error: error.message };
    }
  }

  async testSetGet() {
    try {
      const testKey = 'test:connection:check';
      const testValue = `test-value-${Date.now()}`;
      
      this.log(`Testing SET/GET with key: ${testKey}`);
      
      // SET
      const setStart = Date.now();
      await this.client.set(testKey, testValue, 'EX', 60); // 60 seconds TTL
      const setLatency = Date.now() - setStart;
      this.log(`✓ SET successful (latency: ${setLatency}ms)`);
      
      // GET
      const getStart = Date.now();
      const retrievedValue = await this.client.get(testKey);
      const getLatency = Date.now() - getStart;
      
      if (retrievedValue === testValue) {
        this.log(`✓ GET successful (latency: ${getLatency}ms)`);
        
        // TTL
        const ttl = await this.client.ttl(testKey);
        this.log(`✓ TTL check: ${ttl} seconds remaining`);
        
        // Clean up
        await this.client.del(testKey);
        this.log(`✓ Cleanup: deleted test key`);
        
        return { 
          success: true, 
          setLatency, 
          getLatency, 
          ttl,
          valueMatches: true 
        };
      } else {
        this.log(`✗ GET failed: value mismatch. Expected: ${testValue}, Got: ${retrievedValue}`, 'error');
        return { success: false, valueMatches: false };
      }
    } catch (error) {
      this.log(`✗ SET/GET test failed: ${error.message}`, 'error');
      return { success: false, error: error.message };
    }
  }

  async testInfo() {
    try {
      this.log('Getting Redis INFO...');
      const info = await this.client.info();
      
      // Parse key metrics
      const lines = info.split('\n');
      const metrics = {};
      
      for (const line of lines) {
        if (line.includes(':')) {
          const [key, value] = line.split(':');
          if (key && value) {
            metrics[key.trim()] = value.trim();
          }
        }
      }
      
      // Display important metrics
      const importantMetrics = [
        'redis_version',
        'redis_mode',
        'os',
        'arch_bits',
        'uptime_in_seconds',
        'used_memory_human',
        'used_memory_peak_human',
        'connected_clients',
        'total_commands_processed'
      ];
      
      this.log('Redis INFO summary:');
      importantMetrics.forEach(metric => {
        if (metrics[metric]) {
          this.log(`  ${metric}: ${metrics[metric]}`);
        }
      });
      
      return { success: true, metrics };
    } catch (error) {
      this.log(`✗ INFO command failed: ${error.message}`, 'error');
      return { success: false, error: error.message };
    }
  }

  async testDatabaseSize() {
    try {
      this.log('Checking database size...');
      const size = await this.client.dbsize();
      this.log(`✓ Database size: ${size} keys`);
      return { success: true, size };
    } catch (error) {
      this.log(`✗ DBSIZE command failed: ${error.message}`, 'error');
      return { success: false, error: error.message };
    }
  }

  async runAllTests() {
    const results = {
      connection: false,
      ping: false,
      operations: false,
      info: false,
      dbsize: false,
      summary: {}
    };

    // Test connection
    this.log('\n' + '='.repeat(60));
    this.log('Starting Redis Connection Tests');
    this.log('='.repeat(60));
    
    const connected = await this.connect();
    results.connection = connected;
    results.summary.connection = connected ? 'Connected successfully' : 'Connection failed';
    
    if (!connected) {
      this.log('\n' + '='.repeat(60));
      this.log('Connection failed. Skipping further tests.');
      this.log('='.repeat(60));
      return results;
    }

    // Test PING
    this.log('\n' + '-'.repeat(60));
    this.log('Test 1: Basic Connectivity (PING)');
    this.log('-'.repeat(60));
    const pingResult = await this.testPing();
    results.ping = pingResult.success;
    results.summary.ping = pingResult.success ? 
      `PING successful (latency: ${pingResult.latency}ms)` : 
      'PING failed';

    // Test operations if requested
    if (options.testOperations) {
      this.log('\n' + '-'.repeat(60));
      this.log('Test 2: Basic Operations (SET/GET)');
      this.log('-'.repeat(60));
      const opsResult = await this.testSetGet();
      results.operations = opsResult.success;
      results.summary.operations = opsResult.success ? 
        'SET/GET operations successful' : 
        'SET/GET operations failed';
    }

    // Test INFO
    this.log('\n' + '-'.repeat(60));
    this.log('Test 3: Server Information (INFO)');
    this.log('-'.repeat(60));
    const infoResult = await this.testInfo();
    results.info = infoResult.success;
    results.summary.info = infoResult.success ? 
      'INFO command successful' : 
      'INFO command failed';

    // Test DBSIZE
    this.log('\n' + '-'.repeat(60));
    this.log('Test 4: Database Size (DBSIZE)');
    this.log('-'.repeat(60));
    const dbsizeResult = await this.testDatabaseSize();
    results.dbsize = dbsizeResult.success;
    results.summary.dbsize = dbsizeResult.success ? 
      `Database size: ${dbsizeResult.size} keys` : 
      'DBSIZE command failed';

    // Summary
    this.log('\n' + '='.repeat(60));
    this.log('Test Summary');
    this.log('='.repeat(60));
    
    const tests = [
      { name: 'Connection', result: results.connection },
      { name: 'PING', result: results.ping },
      ...(options.testOperations ? [{ name: 'Operations', result: results.operations }] : []),
      { name: 'INFO', result: results.info },
      { name: 'DBSIZE', result: results.dbsize }
    ];

    let allPassed = true;
    tests.forEach(test => {
      const status = test.result ? '✓ PASS' : '✗ FAIL';
      this.log(`${status} ${test.name}`);
      if (!test.result) allPassed = false;
    });

    this.log('\n' + (allPassed ? '✅ All tests passed!' : '❌ Some tests failed'));
    this.log('='.repeat(60));

    return results;
  }

  async disconnect() {
    if (this.client) {
      try {
        // Check if client is still connected before trying to quit
        if (this.client.status === 'ready' || this.client.status === 'connecting') {
          await this.client.quit();
          this.log('Disconnected from Redis');
        } else {
          this.log('Redis client already disconnected or in error state');
        }
      } catch (error) {
        this.log(`Error disconnecting: ${error.message}`, 'error');
      } finally {
        // Ensure client is properly disposed
        this.client.disconnect();
      }
    }
  }
}

async function main() {
  // Determine Redis URL
  let redisUrl = options.url;
  
  // If no URL provided via CLI, construct from environment variables
  if (!redisUrl) {
    if (process.env.REDIS_URL) {
      redisUrl = process.env.REDIS_URL;
      console.log(redisUrl);
    } else {
      // Construct URL from individual environment variables
      const host = process.env.REDIS_HOST || 'localhost';
      const port = process.env.REDIS_PORT || '6379';
      const password = process.env.REDIS_PASSWORD || 'redis123';
      console.log(host, port, password);
      
      // Format: redis://:password@host:port
      redisUrl = `redis://:${password}@${host}:${port}`;
    }
  }
  
  // Handle password masking in logs
  const displayUrl = redisUrl.includes('@') ? 
    redisUrl.replace(/:(.*?)@/, ':****@') : 
    redisUrl;
  
  console.log(`Redis Connection Tester`);
  console.log(`URL: ${displayUrl}`);
  console.log(`Timeout: ${options.timeout}s`);
  console.log(`Verbose: ${options.verbose}`);
  console.log(`Test Operations: ${options.testOperations}`);
  console.log('');
  
  const tester = new RedisConnectionTester(
    redisUrl,
    parseInt(options.timeout),
    options.verbose
  );

  try {
    console.log('Starting tests...\n');
    const results = await tester.runAllTests();
    
    // Exit with appropriate code
    const allTests = [
      results.connection,
      results.ping,
      ...(options.testOperations ? [results.operations] : []),
      results.info,
      results.dbsize
    ];
    
    const allPassed = allTests.every(test => test === true);
    
    // Add a small delay to ensure all output is flushed
    await new Promise(resolve => setTimeout(resolve, 100));
    
    process.exit(allPassed ? 0 : 1);
  } catch (error) {
    console.error(`\nFatal error: ${error.message}`);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await tester.disconnect();
  }
}

// Handle unhandled rejections
process.on('unhandledRejection', (error) => {
  console.error('Unhandled promise rejection:', error);
  process.exit(1);
});

// Run main function
if (require.main === module) {
  main();
}

module.exports = { RedisConnectionTester };