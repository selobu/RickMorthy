#!/usr/bin/env node

/**
 * Simple test to check if API documentation endpoint works
 */

const http = require('http');

const testPorts = [3000, 4000, 8080];
const testEndpoint = '/api-docs';

async function testEndpointOnPort(port) {
  return new Promise((resolve) => {
    console.log(`\nTesting http://localhost:${port}${testEndpoint}...`);
    
    const req = http.request({
      hostname: 'localhost',
      port: port,
      path: testEndpoint,
      method: 'GET',
      timeout: 3000
    }, (res) => {
      console.log(`  Status: ${res.statusCode} ${res.statusMessage}`);
      console.log(`  Content-Type: ${res.headers['content-type'] || 'Not specified'}`);
      
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode === 200) {
          if (data.includes('swagger-ui') || data.includes('Swagger UI')) {
            console.log(`  ✅ SUCCESS: Swagger UI found at http://localhost:${port}${testEndpoint}`);
            console.log(`  📝 Open your browser to: http://localhost:${port}${testEndpoint}`);
            resolve({ success: true, port, url: `http://localhost:${port}${testEndpoint}` });
          } else {
            console.log(`  ⚠️  WARNING: Endpoint works but doesn't look like Swagger UI`);
            resolve({ success: false, port, reason: 'not_swagger' });
          }
        } else if (res.statusCode === 301 || res.statusCode === 302) {
          console.log(`  🔀 REDIRECT: To ${res.headers.location}`);
          resolve({ success: false, port, reason: 'redirect', location: res.headers.location });
        } else if (res.statusCode === 404) {
          console.log(`  ❌ NOT FOUND: Endpoint ${testEndpoint} not found`);
          resolve({ success: false, port, reason: 'not_found' });
        } else {
          console.log(`  ❌ ERROR: Unexpected status ${res.statusCode}`);
          resolve({ success: false, port, reason: 'unexpected_status' });
        }
      });
    });

    req.on('error', (err) => {
      if (err.code === 'ECONNREFUSED') {
        console.log(`  🔌 CONNECTION REFUSED: No server running on port ${port}`);
      } else if (err.code === 'ECONNRESET') {
        console.log(`  🔌 CONNECTION RESET: Server on port ${port} reset connection`);
      } else {
        console.log(`  🔌 ERROR: ${err.message}`);
      }
      resolve({ success: false, port, reason: 'connection_error', error: err.message });
    });

    req.on('timeout', () => {
      console.log(`  ⏰ TIMEOUT: No response from port ${port} after 3 seconds`);
      req.destroy();
      resolve({ success: false, port, reason: 'timeout' });
    });

    req.end();
  });
}

async function testHealthEndpoint(port) {
  return new Promise((resolve) => {
    const req = http.request({
      hostname: 'localhost',
      port: port,
      path: '/health',
      method: 'GET',
      timeout: 2000
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        if (res.statusCode === 200) {
          try {
            const health = JSON.parse(data);
            console.log(`  🩺 HEALTH: Service is ${health.status} (${health.service} v${health.version})`);
            resolve(true);
          } catch {
            console.log(`  🩺 HEALTH: HTTP ${res.statusCode} but invalid JSON`);
            resolve(false);
          }
        } else {
          console.log(`  🩺 HEALTH: HTTP ${res.statusCode} (not healthy)`);
          resolve(false);
        }
      });
    });

    req.on('error', () => {
      console.log(`  🩺 HEALTH: No response`);
      resolve(false);
    });

    req.on('timeout', () => {
      req.destroy();
      console.log(`  🩺 HEALTH: Timeout`);
      resolve(false);
    });

    req.end();
  });
}

async function main() {
  console.log('🔍 API Documentation Endpoint Tester\n');
  console.log('Testing common ports for Swagger UI documentation...\n');

  const results = [];
  
  for (const port of testPorts) {
    console.log(`\n📡 Testing port ${port}:`);
    console.log('─'.repeat(40));
    
    // First check health endpoint
    await testHealthEndpoint(port);
    
    // Then test API docs endpoint
    const result = await testEndpointOnPort(port);
    results.push(result);
  }

  console.log('\n' + '='.repeat(50));
  console.log('\n📋 TEST RESULTS SUMMARY:\n');

  const successfulPorts = results.filter(r => r.success).map(r => r.port);
  
  if (successfulPorts.length > 0) {
    console.log('✅ SUCCESS: API documentation is available at:');
    successfulPorts.forEach(port => {
      console.log(`   - http://localhost:${port}/api-docs`);
    });
    console.log('\n💡 Open one of these URLs in your browser to view the documentation.');
  } else {
    console.log('❌ No working API documentation endpoints found.');
    
    const notFoundPorts = results.filter(r => r.reason === 'not_found').map(r => r.port);
    const connectionErrorPorts = results.filter(r => r.reason === 'connection_error').map(r => r.port);
    
    if (notFoundPorts.length > 0) {
      console.log('\n🔧 Issue: Endpoint /api-docs returns 404 (Not Found)');
      console.log('   Possible causes:');
      console.log('   1. Server is running but API docs route is not configured');
      console.log('   2. Check src/app.ts for swagger-ui-express setup');
      console.log('   3. Verify src/docs/openapi-generated.yaml file exists');
    }
    
    if (connectionErrorPorts.length === testPorts.length) {
      console.log('\n🔧 Issue: No server running on tested ports');
      console.log('   Solution: Start the server with one of these commands:');
      console.log('   - npm run dev');
      console.log('   - npm start');
      console.log('   - node src/app.ts');
    }
    
    console.log('\n🔍 Debug steps:');
    console.log('   1. Check if server is running: `netstat -ano | findstr :3000`');
    console.log('   2. Check server logs for errors');
    console.log('   3. Verify package.json has correct scripts');
    console.log('   4. Make sure all dependencies are installed: `npm install`');
  }

  console.log('\n' + '='.repeat(50));
  console.log('\nFor more detailed diagnostics, run: node scripts/check-api-docs.js');
}

main().catch(console.error);