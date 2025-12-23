#!/usr/bin/env node

/**
 * Simple Redis Connection Test
 * 
 * Minimal script to test Redis connection without external dependencies
 * 
 * Usage:
 *   node scripts/simple-redis-test.js
 *   REDIS_URL=redis://:password@localhost:6379 node scripts/simple-redis-test.js
 */

const Redis = require('ioredis');

async function testRedisConnection() {
  console.log('🔍 Testing Redis Connection');
  console.log('='.repeat(50));
  
  // Get Redis URL from environment or use default
  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  
  // Mask password in logs
  const displayUrl = redisUrl.includes('@') ? 
    redisUrl.replace(/:(.*?)@/, ':****@') : 
    redisUrl;
  
  console.log(`Redis URL: ${displayUrl}`);
  console.log(`Node.js: ${process.version}`);
  console.log(`ioredis: ${require('ioredis/package.json').version}`);
  console.log('');
  
  let client = null;
  let connected = false;
  
  try {
    console.log('1. Creating Redis client...');
    client = new Redis(redisUrl, {
      connectTimeout: 10000,
      maxRetriesPerRequest: 1,
      enableReadyCheck: true,
      retryStrategy: (times) => {
        console.log(`   Retry attempt ${times}`);
        if (times > 3) {
          console.log('   Max retries reached');
          return null;
        }
        return Math.min(times * 1000, 5000);
      }
    });
    
    // Set up basic event listeners
    client.on('connect', () => {
      console.log('   Event: connecting...');
    });
    
    client.on('ready', () => {
      console.log('   Event: ready');
      connected = true;
    });
    
    client.on('error', (error) => {
      console.log(`   Event: error - ${error.message}`);
    });
    
    console.log('2. Attempting to connect...');
    const startTime = Date.now();
    
    // Try to connect with timeout
    await Promise.race([
      client.connect(),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Connection timeout after 10 seconds')), 10000)
      )
    ]);
    
    const connectTime = Date.now() - startTime;
    console.log(`   ✓ Connected successfully in ${connectTime}ms`);
    
    console.log('3. Testing PING command...');
    const pingStart = Date.now();
    const pingResult = await client.ping();
    const pingTime = Date.now() - pingStart;
    
    if (pingResult === 'PONG') {
      console.log(`   ✓ PING successful (${pingTime}ms): ${pingResult}`);
    } else {
      console.log(`   ✗ Unexpected PING response: ${pingResult}`);
    }
    
    console.log('4. Testing basic SET/GET operations...');
    const testKey = 'test:simple:check';
    const testValue = `test-${Date.now()}`;
    
    // SET
    await client.set(testKey, testValue, 'EX', 30);
    console.log('   ✓ SET command successful');
    
    // GET
    const retrieved = await client.get(testKey);
    if (retrieved === testValue) {
      console.log('   ✓ GET command successful (value matches)');
    } else {
      console.log(`   ✗ GET value mismatch: expected "${testValue}", got "${retrieved}"`);
    }
    
    // TTL
    const ttl = await client.ttl(testKey);
    console.log(`   ✓ TTL check: ${ttl} seconds remaining`);
    
    // Clean up
    await client.del(testKey);
    console.log('   ✓ Cleanup: test key deleted');
    
    console.log('5. Getting Redis info...');
    try {
      const info = await client.info();
      const lines = info.split('\n');
      
      // Extract key info
      const version = lines.find(l => l.startsWith('redis_version:'))?.split(':')[1] || 'unknown';
      const mode = lines.find(l => l.startsWith('redis_mode:'))?.split(':')[1] || 'unknown';
      const uptime = lines.find(l => l.startsWith('uptime_in_seconds:'))?.split(':')[1] || 'unknown';
      const memory = lines.find(l => l.startsWith('used_memory_human:'))?.split(':')[1] || 'unknown';
      const clients = lines.find(l => l.startsWith('connected_clients:'))?.split(':')[1] || 'unknown';
      
      console.log(`   Redis Version: ${version}`);
      console.log(`   Redis Mode: ${mode}`);
      console.log(`   Uptime: ${uptime} seconds`);
      console.log(`   Memory Used: ${memory}`);
      console.log(`   Connected Clients: ${clients}`);
    } catch (infoError) {
      console.log(`   ✗ INFO command failed: ${infoError.message}`);
    }
    
    console.log('6. Checking database size...');
    try {
      const dbSize = await client.dbsize();
      console.log(`   ✓ Database contains ${dbSize} keys`);
    } catch (dbError) {
      console.log(`   ✗ DBSIZE command failed: ${dbError.message}`);
    }
    
    console.log('');
    console.log('='.repeat(50));
    console.log('✅ All tests completed successfully!');
    console.log('='.repeat(50));
    
    return { success: true, client };
    
  } catch (error) {
    console.log('');
    console.log('='.repeat(50));
    console.log('❌ Connection test failed!');
    console.log(`Error: ${error.message}`);
    console.log('='.repeat(50));
    
    // Provide troubleshooting tips
    console.log('\n🔧 Troubleshooting tips:');
    console.log('1. Check if Redis server is running:');
    console.log('   - On Linux/Mac: `redis-cli ping`');
    console.log('   - On Windows: Check Redis service status');
    console.log('2. Verify Redis URL format:');
    console.log('   - redis://localhost:6379 (no auth)');
    console.log('   - redis://:password@localhost:6379 (with auth)');
    console.log('   - redis://username:password@localhost:6379 (with username/password)');
    console.log('3. Check firewall/network settings');
    console.log('4. Verify Redis configuration (bind, protected-mode, requirepass)');
    
    return { success: false, error: error.message };
    
  } finally {
    if (client) {
      try {
        console.log('\nCleaning up...');
        await client.quit();
        console.log('Redis client disconnected');
      } catch (quitError) {
        console.log(`Error disconnecting: ${quitError.message}`);
      }
    }
  }
}

// Run the test
if (require.main === module) {
  testRedisConnection()
    .then(result => {
      process.exit(result.success ? 0 : 1);
    })
    .catch(error => {
      console.error('Unexpected error:', error);
      process.exit(1);
    });
}

module.exports = { testRedisConnection };