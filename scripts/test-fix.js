#!/usr/bin/env node

// Quick test to verify the Redis connection script works
const { RedisConnectionTester } = require('./test-redis-connection.js');

async function test() {
  console.log('Testing Redis connection script fix...\n');
  
  const tester = new RedisConnectionTester(
    'redis://:redis123@localhost:6379',
    5, // 5 second timeout
    true // verbose
  );

  try {
    console.log('Attempting to connect...');
    const connected = await tester.connect();
    
    if (connected) {
      console.log('\n✅ Connection successful!');
      
      // Test ping
      console.log('\nTesting PING...');
      const pingResult = await tester.testPing();
      console.log(`PING result: ${pingResult.success ? '✅' : '❌'}`);
      
      // Disconnect
      await tester.disconnect();
      console.log('\n✅ Test completed successfully!');
    } else {
      console.log('\n❌ Connection failed');
    }
  } catch (error) {
    console.error(`\n❌ Test failed with error: ${error.message}`);
    console.error(error.stack);
  }
}

// Run test
if (require.main === module) {
  test().catch(error => {
    console.error('Unhandled error:', error);
    process.exit(1);
  });
}