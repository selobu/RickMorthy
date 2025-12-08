#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

/**
 * Copy non-TypeScript assets to dist directory
 */
function copyAssets() {
  const srcDir = path.join(__dirname, '..', 'src');
  const distDir = path.join(__dirname, '..', 'dist');
  
  console.log('📦 Copying assets to dist directory...');
  
  // Files and directories to copy (relative to src)
  const assetsToCopy = [
    'docs/openapi.yaml',
    'graphql/schema/character.graphql',
    'graphql/schema/schema.graphql'
  ];
  
  let copiedCount = 0;
  
  assetsToCopy.forEach(assetPath => {
    const srcPath = path.join(srcDir, assetPath);
    const distPath = path.join(distDir, assetPath);
    
    // Create directory if it doesn't exist
    const distDirPath = path.dirname(distPath);
    if (!fs.existsSync(distDirPath)) {
      fs.mkdirSync(distDirPath, { recursive: true });
    }
    
    // Copy file
    if (fs.existsSync(srcPath)) {
      fs.copyFileSync(srcPath, distPath);
      console.log(`  ✓ ${assetPath}`);
      copiedCount++;
    } else {
      console.log(`  ✗ ${assetPath} (not found in src)`);
    }
  });
  
  console.log(`\n✅ Copied ${copiedCount} assets to dist directory`);
}

// Run if called directly
if (require.main === module) {
  copyAssets();
}

module.exports = copyAssets;