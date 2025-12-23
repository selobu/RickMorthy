const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

async function compileTypeScript() {
    console.log('🔧 Compiling TypeScript...');
    
    try {
        // First, check if TypeScript is installed
        const { stdout: tsVersion } = await execAsync('npx tsc --version');
        console.log(`📦 TypeScript version: ${tsVersion.trim()}`);
        
        // Try to compile
        const { stdout, stderr } = await execAsync('npx tsc --noEmit');
        
        if (stderr) {
            console.log('❌ Compilation errors:');
            console.log(stderr);
        } else {
            console.log('✅ TypeScript compilation successful (no errors)');
        }
        
        // Now try to actually build
        console.log('\n🔨 Building project...');
        const buildResult = await execAsync('npm run build');
        console.log('✅ Build output:');
        console.log(buildResult.stdout);
        if (buildResult.stderr) {
            console.log('⚠️  Build warnings:');
            console.log(buildResult.stderr);
        }
        
    } catch (error) {
        console.log('❌ Error during compilation:');
        console.log('Message:', error.message);
        console.log('Stdout:', error.stdout);
        console.log('Stderr:', error.stderr);
    }
}

compileTypeScript().catch(console.error);