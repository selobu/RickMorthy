#!/usr/bin/env node

const Redis = require('ioredis');

async function test() {
  console.log('Testing ioredis connection...');
  
  const client = new Redis('redis://:redis123@localhost:6379', {
    connectTimeout: 5000,
    maxRetriesPerRequest: 1
  });
  
  console.log('Client created, status:', client.status);
  
  // Set up event listeners
  client.on('connect', () => console.log('connect event'));
  client.on('ready', () => console.log('ready event'));
  client.on('error', (err) => console.log('error event:', err.message));
  client.on('close', () => console.log('close event'));
  
  try {
    // Try to ping
    console.log('Attempting ping...');
    const result = await client.ping();
    console.log('PING result:', result);
    
    await client.quit();
    console.log('Disconnected');
  } catch (error) {
    console.error('Error:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    client.disconnect();
  }
}

test().catch(console.error);