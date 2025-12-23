// Simple test to check if Node.js can run
console.log('Testing Node.js execution...');
console.log('Node version:', process.version);
console.log('Platform:', process.platform);
console.log('Arch:', process.arch);

// Test if we can require basic modules
try {
  const path = require('path');
  const fs = require('fs');
  console.log('✓ Basic modules loaded successfully');
} catch (error) {
  console.error('✗ Error loading modules:', error.message);
}

// Test TypeScript compilation
console.log('\nTesting TypeScript compilation...');
const { exec } = require('child_process');
exec('npx tsc --version', (error, stdout, stderr) => {
  if (error) {
    console.error('✗ TypeScript not available:', error.message);
  } else {
    console.log('✓ TypeScript version:', stdout.trim());
  }
});

// Test nodemon
console.log('\nTesting nodemon...');
exec('npx nodemon --version', (error, stdout, stderr) => {
  if (error) {
    console.error('✗ Nodemon not available:', error.message);
  } else {
    console.log('✓ Nodemon version:', stdout.trim());
  }
});

console.log('\nTest completed.');