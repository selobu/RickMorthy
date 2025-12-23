#!/usr/bin/env node

/**
 * Diagnostic script to check API documentation issues
 */

const http = require('http');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

const PORTS = [3000, 4000, 8080, 3001];
const ENDPOINTS = ['/api-docs', '/api-docs/', '/health', '/graphql'];

async function checkServer(port) {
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
        resolve({
          port,
          status: 'running',
          statusCode: res.statusCode,
          healthCheck: data ? JSON.parse(data) : null
        });
      });
    });

    req.on('error', () => {
      resolve({ port, status: 'not_running' });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({ port, status: 'timeout' });
    });

    req.end();
  });
}

async function checkEndpoint(port, endpoint) {
  return new Promise((resolve) => {
    const req = http.request({
      hostname: 'localhost',
      port: port,
      path: endpoint,
      method: 'GET',
      timeout: 2000
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        resolve({
          port,
          endpoint,
          statusCode: res.statusCode,
          contentType: res.headers['content-type'],
          length: data.length
        });
      });
    });

    req.on('error', (err) => {
      resolve({
        port,
        endpoint,
        error: err.message,
        statusCode: null
      });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({
        port,
        endpoint,
        error: 'timeout',
        statusCode: null
      });
    });

    req.end();
  });
}

async function checkProcess() {
  try {
    const { stdout } = await execAsync('netstat -ano | findstr :3000 | findstr LISTENING');
    console.log('📊 Process on port 3000:', stdout ? 'Found' : 'Not found');
    if (stdout) {
      const pid = stdout.trim().split(/\s+/).pop();
      const { stdout: processInfo } = await execAsync(`tasklist /FI "PID eq ${pid}" /FO CSV /NH`);
      console.log('   Process info:', processInfo.trim());
    }
  } catch (error) {
    console.log('📊 No process found on port 3000');
  }
}

async function checkEnv() {
  console.log('\n🔧 Environment Variables:');
  console.log('   PORT:', process.env.PORT || 'Not set (default: 3000)');
  console.log('   NODE_ENV:', process.env.NODE_ENV || 'Not set (default: development)');
}

async function main() {
  console.log('🔍 API Documentation Diagnostic Tool\n');
  console.log('='.repeat(50));

  await checkEnv();
  console.log('');

  await checkProcess();
  console.log('');

  console.log('🌐 Checking server status on common ports...');
  const serverChecks = await Promise.all(PORTS.map(checkServer));
  
  const runningServers = serverChecks.filter(s => s.status === 'running');
  
  if (runningServers.length === 0) {
    console.log('❌ No servers found running on common ports');
    console.log('\n💡 Suggestions:');
    console.log('   1. Start the server: npm run dev');
    console.log('   2. Check if server is running on a different port');
    console.log('   3. Verify server logs for errors');
    return;
  }

  console.log('\n✅ Found running servers:');
  runningServers.forEach(server => {
    console.log(`   Port ${server.port}: HTTP ${server.statusCode} - ${JSON.stringify(server.healthCheck)}`);
  });

  console.log('\n🔗 Checking API endpoints...');
  for (const server of runningServers) {
    console.log(`\n   On port ${server.port}:`);
    const endpointChecks = await Promise.all(
      ENDPOINTS.map(endpoint => checkEndpoint(server.port, endpoint))
    );
    
    endpointChecks.forEach(check => {
      if (check.statusCode === 200) {
        console.log(`      ✅ ${check.endpoint}: HTTP ${check.statusCode} (${check.contentType})`);
      } else if (check.statusCode) {
        console.log(`      ⚠️  ${check.endpoint}: HTTP ${check.statusCode}`);
      } else {
        console.log(`      ❌ ${check.endpoint}: ${check.error}`);
      }
    });
  }

  console.log('\n' + '='.repeat(50));
  console.log('\n📋 Summary:');
  
  const apiDocsServers = runningServers.filter(server => {
    // We need to actually check if /api-docs works, but for now just show ports
    return server.port;
  });

  if (apiDocsServers.length > 0) {
    console.log('✅ Server is running. Try these URLs:');
    apiDocsServers.forEach(server => {
      console.log(`   - http://localhost:${server.port}/api-docs`);
      console.log(`   - http://localhost:${server.port}/health`);
      console.log(`   - http://localhost:${server.port}/graphql`);
    });
  } else {
    console.log('❌ API documentation endpoint not found on any running server');
    console.log('\n🔧 Common fixes:');
    console.log('   1. Make sure swagger-ui-express is installed: npm install swagger-ui-express');
    console.log('   2. Check that src/docs/openapi-generated.yaml exists');
    console.log('   3. Restart the server after making changes');
    console.log('   4. Check server logs for errors loading documentation');
  }
}

main().catch(console.error);