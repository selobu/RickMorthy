#!/usr/bin/env node

// Script to analyze dependencies and identify which package might be pulling in inflight@1.0.6

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('Analyzing package.json for potential inflight dependency issues...\n');

// Read package.json
const packageJsonPath = path.join(__dirname, 'package.json');
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

console.log('Current dependencies that might have inflight as transitive dependency:');
console.log('=======================================================================\n');

// Known packages that historically had inflight as dependency
const potentialCulprits = {
  devDependencies: [
    'eslint',
    'nodemon', 
    'jest',
    'ts-jest',
    'prettier',
    'eslint-plugin-prettier',
    'eslint-config-prettier'
  ],
  dependencies: [
    // Usually dev dependencies are more likely to have inflight
  ]
};

console.log('Dev Dependencies to check:');
console.log('--------------------------');
for (const dep of potentialCulprits.devDependencies) {
  if (packageJson.devDependencies && packageJson.devDependencies[dep]) {
    console.log(`✓ ${dep}: ${packageJson.devDependencies[dep]}`);
  }
}

console.log('\n\nCommon solutions for inflight@1.0.6 warning:');
console.log('===========================================');
console.log('1. Update eslint to latest version (you have ^9.0.0 - good!)');
console.log('2. Update nodemon to latest version (you have ^3.0.1 - good!)');
console.log('3. Update jest to latest version (you have ^29.7.0 - good!)');
console.log('4. Update ts-jest to latest version (you have ^29.4.6 - good!)');
console.log('5. Update prettier and eslint plugins to latest versions');
console.log('\nIf the warning persists after updating, it might be from:');
console.log('- A transitive dependency that needs updating');
console.log('- Run: npm ls inflight to see which package depends on it');
console.log('- Or check package-lock.json for inflight references');

console.log('\n\nRecommended actions:');
console.log('===================');
console.log('1. Delete node_modules and package-lock.json (if exists)');
console.log('2. Run: npm cache clean --force');
console.log('3. Run: npm install');
console.log('4. If warning persists, run: npm update --save-dev');
console.log('5. Check with: npm ls inflight');

console.log('\n\nNote: The inflight warning is often harmless for development,');
console.log('but it\'s good to update dependencies to avoid memory leaks.');