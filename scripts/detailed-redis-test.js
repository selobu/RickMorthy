#!/usr/bin/env node

/**
 * Detailed Redis connection test
 * Tests multiple connection methods to identify the issue
 */

const Redis = require('ioredis');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

async function testDirectConnection() {
    console.log('🔌 Test 1: Direct connection to localhost:6379');
    
    const client = new Redis({
        host: 'localhost',
        port: 6379,
        password: 'redis123',
        connectTimeout: 5000,
        maxRetriesPerRequest: 1
    });
    
    try {
        const start = Date.now();
        const pong = await client.ping();
        const latency = Date.now() - start;
        
        console.log(`✅ Connected successfully: ${pong} (${latency}ms)`);
        console.log(`   Client status: ${client.status}`);
        return true;
    } catch (error) {
        console.log(`❌ Connection failed: ${error.message}`);
        console.log(`   Client status: ${client.status}`);
        return false;
    } finally {
        await client.quit();
    }
}

async function testDockerExec() {
    console.log('\n🐳 Test 2: Direct Docker exec test');
    
    try {
        const { stdout } = await execAsync('docker exec rickmorty-redis redis-cli -a redis123 ping');
        console.log(`✅ Docker exec successful: ${stdout.trim()}`);
        return true;
    } catch (error) {
        console.log(`❌ Docker exec failed: ${error.message}`);
        return false;
    }
}

async function testURLConnection() {
    console.log('\n🔗 Test 3: Connection using URL format');
    
    const client = new Redis('redis://:redis123@localhost:6379', {
        connectTimeout: 5000,
        maxRetriesPerRequest: 1
    });
    
    try {
        const start = Date.now();
        const pong = await client.ping();
        const latency = Date.now() - start;
        
        console.log(`✅ URL connection successful: ${pong} (${latency}ms)`);
        return true;
    } catch (error) {
        console.log(`❌ URL connection failed: ${error.message}`);
        return false;
    } finally {
        await client.quit();
    }
}

async function testWithShorterTimeout() {
    console.log('\n⏱️ Test 4: Connection with 2-second timeout');
    
    const client = new Redis({
        host: 'localhost',
        port: 6379,
        password: 'redis123',
        connectTimeout: 2000, // Only 2 seconds
        maxRetriesPerRequest: 0 // No retries
    });
    
    try {
        const pong = await Promise.race([
            client.ping(),
            new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Timeout after 2 seconds')), 2000)
            )
        ]);
        
        console.log(`✅ Quick connection successful: ${pong}`);
        return true;
    } catch (error) {
        console.log(`❌ Quick connection failed: ${error.message}`);
        return false;
    } finally {
        await client.quit();
    }
}

async function checkContainerNetworking() {
    console.log('\n🌐 Test 5: Container networking check');
    
    try {
        // Get container IP
        const { stdout: ipOutput } = await execAsync('docker inspect -f "{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}" rickmorty-redis');
        const containerIp = ipOutput.trim();
        
        console.log(`📡 Redis container IP: ${containerIp}`);
        
        // Try connecting to container IP directly
        if (containerIp) {
            const client = new Redis({
                host: containerIp,
                port: 6379,
                password: 'redis123',
                connectTimeout: 3000
            });
            
            try {
                const pong = await client.ping();
                console.log(`✅ Connected to container IP ${containerIp}: ${pong}`);
                return true;
            } catch (error) {
                console.log(`❌ Failed to connect to container IP: ${error.message}`);
                return false;
            } finally {
                await client.quit();
            }
        }
    } catch (error) {
        console.log(`❌ Could not get container IP: ${error.message}`);
        return false;
    }
}

async function main() {
    console.log('🔍 Detailed Redis Connection Diagnostics\n');
    
    const results = {
        direct: await testDirectConnection(),
        dockerExec: await testDockerExec(),
        url: await testURLConnection(),
        quick: await testWithShorterTimeout(),
        containerIp: await checkContainerNetworking()
    };
    
    console.log('\n📊 Summary:');
    console.log('='.repeat(40));
    
    Object.entries(results).forEach(([test, passed]) => {
        console.log(`${passed ? '✅' : '❌'} ${test}: ${passed ? 'PASS' : 'FAIL'}`);
    });
    
    const allPassed = Object.values(results).every(r => r);
    
    if (allPassed) {
        console.log('\n🎉 All tests passed! Redis is working correctly.');
        console.log('💡 The issue might be with the test-redis-connection.js script itself.');
    } else {
        console.log('\n🔧 Issues detected. Most likely causes:');
        console.log('1. Firewall blocking Redis port');
        console.log('2. Redis authentication issue');
        console.log('3. Network configuration between host and container');
    }
    
    console.log('\n🚀 Try running the original test with verbose mode:');
    console.log('node scripts/test-redis-connection.js --verbose');
}

main().catch(console.error);