#!/usr/bin/env node

/**
 * Quick Redis connection check
 * This script will quickly test if Redis is accessible
 */

const net = require('net');

async function checkRedisPort() {
    console.log('🔍 Checking if Redis port 6379 is open on localhost...');
    
    return new Promise((resolve) => {
        const socket = net.createConnection(6379, 'localhost');
        
        socket.setTimeout(2000); // 2 second timeout
        
        socket.on('connect', () => {
            console.log('✅ Port 6379 is open - something is listening');
            socket.end();
            resolve(true);
        });
        
        socket.on('timeout', () => {
            console.log('❌ Connection timeout - nothing listening on port 6379');
            socket.destroy();
            resolve(false);
        });
        
        socket.on('error', (error) => {
            console.log(`❌ Connection error: ${error.message}`);
            resolve(false);
        });
    });
}

async function checkDockerContainers() {
    console.log('\n🐳 Checking Docker containers...');
    const { exec } = require('child_process');
    const { promisify } = require('util');
    const execAsync = promisify(exec);
    
    try {
        // Check if Docker is running
        await execAsync('docker info');
        console.log('✅ Docker is running');
        
        // Check Redis container
        try {
            const { stdout } = await execAsync('docker ps --filter "name=rickmorty-redis" --format "{{.Names}}\t{{.Status}}"');
            if (stdout.trim()) {
                console.log(`✅ Redis container: ${stdout.trim()}`);
            } else {
                console.log('❌ Redis container not running');
                console.log('💡 Try: docker-compose up -d redis');
            }
        } catch (error) {
            console.log('❌ Redis container not found');
        }
    } catch (error) {
        console.log('❌ Docker is not running or not installed');
    }
}

async function main() {
    console.log('🚀 Quick Redis Diagnostic\n');
    
    const portOpen = await checkRedisPort();
    
    if (!portOpen) {
        console.log('\n📋 Next steps:');
        console.log('1. If using Docker: Run "docker-compose up -d redis"');
        console.log('2. If Redis installed locally: Start Redis service');
        console.log('3. On Windows: Check Redis service in Services.msc');
        console.log('4. On macOS/Linux: Run "redis-server" in terminal');
    }
    
    await checkDockerContainers();
    
    console.log('\n🔧 To run the full test with more details:');
    console.log('node scripts/test-redis-connection.js --verbose --test-operations');
}

main().catch(console.error);