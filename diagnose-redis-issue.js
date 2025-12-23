#!/usr/bin/env node

/**
 * Diagnostic script to understand the "Redis is already connecting/connected" error
 */

const Redis = require('ioredis');

async function diagnoseRedisIssue() {
  console.log('🔍 Diagnosing Redis Connection Issue');
  console.log('='.repeat(60));
  
  // Use the same URL as in the test script
  const redisUrl = 'redis://:redis123@localhost:6379';
  
  console.log(`Redis URL: ${redisUrl.replace(/:(.*?)@/, ':****@')}`);
  console.log('');
  
  console.log('1. Creating Redis client WITHOUT lazyConnect...');
  const client1 = new Redis(redisUrl, {
    connectTimeout: 5000,
    maxRetriesPerRequest: 1,
    enableReadyCheck: true,
    lazyConnect: false  // ioredis will try to connect immediately
  });
  
  console.log('2. Creating Redis client WITH lazyConnect...');
  const client2 = new Redis(redisUrl, {
    connectTimeout: 5000,
    maxRetriesPerRequest: 1,
    enableReadyCheck: true,
    lazyConnect: true  // ioredis will NOT try to connect immediately
  });
  
  console.log('');
  console.log('3. Testing client1 (without lazyConnect)...');
  try {
    // This might fail if connection is already in progress
    await client1.connect();
    console.log('   ✓ client1.connect() succeeded');
    await client1.quit();
    console.log('   ✓ client1 disconnected');
  } catch (error) {
    console.log(`   ✗ client1.connect() failed: ${error.message}`);
    console.log(`   Error type: ${error.constructor.name}`);
  }
  
  console.log('');
  console.log('4. Testing client2 (with lazyConnect)...');
  try {
    // This should work since we haven't tried to connect yet
    await client2.connect();
    console.log('   ✓ client2.connect() succeeded');
    await client2.quit();
    console.log('   ✓ client2 disconnected');
  } catch (error) {
    console.log(`   ✗ client2.connect() failed: ${error.message}`);
    console.log(`   Error type: ${error.constructor.name}`);
  }
  
  console.log('');
  console.log('5. Testing duplicate connect() calls...');
  const client3 = new Redis(redisUrl, {
    connectTimeout: 5000,
    lazyConnect: true
  });
  
  try {
    console.log('   First connect() call...');
    await client3.connect();
    console.log('   ✓ First connect() succeeded');
    
    console.log('   Second connect() call (should fail)...');
    await client3.connect();  // This should throw "Redis is already connecting/connected"
    console.log('   ✓ Second connect() succeeded (unexpected!)');
  } catch (error) {
    console.log(`   ✗ Second connect() failed as expected: ${error.message}`);
  } finally {
    await client3.quit();
  }
  
  console.log('');
  console.log('6. Checking if Redis server is actually running...');
  try {
    const testClient = new Redis(redisUrl, {
      connectTimeout: 3000,
      maxRetriesPerRequest: 0
    });
    
    // Try to ping
    const pingResult = await testClient.ping();
    console.log(`   ✓ Redis server is responding: ${pingResult}`);
    await testClient.quit();
  } catch (error) {
    console.log(`   ✗ Cannot connect to Redis server: ${error.message}`);
    console.log('');
    console.log('💡 SUGGESTION: Make sure Redis is running:');
    console.log('   - Check if Docker container is running: docker ps | grep redis');
    console.log('   - Or start Redis: docker-compose up -d redis');
  }
  
  console.log('');
  console.log('='.repeat(60));
  console.log('Diagnosis Complete');
}

diagnoseRedisIssue().catch(console.error);