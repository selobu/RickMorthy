const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

async function checkDockerServices() {
    console.log('🔍 Checking Docker services...');
    
    try {
        // Check if Docker is running
        const { stdout: dockerInfo } = await execAsync('docker info');
        console.log('✅ Docker is running');
        
        // Check if containers are running
        const { stdout: containers } = await execAsync('docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"');
        console.log('📦 Running containers:');
        console.log(containers);
        
        // Check specific containers
        const containerNames = ['rickmorty-postgres', 'rickmorty-redis', 'rickmorty-api'];
        for (const name of containerNames) {
            try {
                const { stdout: containerInfo } = await execAsync(`docker inspect ${name} --format "{{.State.Status}}"`);
                console.log(`📊 ${name}: ${containerInfo.trim()}`);
            } catch (error) {
                console.log(`❌ ${name}: Not found or not running`);
            }
        }
        
    } catch (error) {
        console.log('❌ Docker is not running or not installed');
        console.log('💡 Please start Docker Desktop or install Docker');
    }
}

async function checkDatabaseConnection() {
    console.log('\n🔍 Checking database connection...');
    
    try {
        // Try to connect to PostgreSQL
        const { stdout: pgResult } = await execAsync('docker exec rickmorty-postgres pg_isready -U rickmorty');
        console.log('✅ PostgreSQL is ready:', pgResult.trim());
        
        // Check if database exists
        const { stdout: dbCheck } = await execAsync('docker exec rickmorty-postgres psql -U rickmorty -d rickmorty_db -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = \'public\';"');
        console.log('📊 Database tables check:', dbCheck.trim());
        
        // Check characters table
        try {
            const { stdout: charCount } = await execAsync('docker exec rickmorty-postgres psql -U rickmorty -d rickmorty_db -c "SELECT COUNT(*) FROM characters;"');
            console.log('👥 Characters in database:', charCount.trim());
        } catch (error) {
            console.log('❌ Characters table might not exist');
        }
        
    } catch (error) {
        console.log('❌ Cannot connect to PostgreSQL:', error.message);
    }
}

async function checkRedisConnection() {
    console.log('\n🔍 Checking Redis connection...');
    
    try {
        const { stdout: redisPing } = await execAsync('docker exec rickmorty-redis redis-cli -a redis123 ping');
        console.log('✅ Redis is responding:', redisPing.trim());
    } catch (error) {
        console.log('❌ Cannot connect to Redis:', error.message);
    }
}

async function checkApplicationLogs() {
    console.log('\n🔍 Checking application logs...');
    
    try {
        const { stdout: logs } = await execAsync('docker logs rickmorty-api --tail 50');
        console.log('📝 Last 50 lines of application logs:');
        console.log(logs);
    } catch (error) {
        console.log('❌ Cannot get application logs:', error.message);
    }
}

async function runDiagnostics() {
    console.log('🚀 Starting diagnostics for Rick and Morty API...\n');
    
    await checkDockerServices();
    await checkDatabaseConnection();
    await checkRedisConnection();
    await checkApplicationLogs();
    
    console.log('\n📋 Summary of issues:');
    console.log('1. If Docker services are not running, start them with: docker-compose up -d');
    console.log('2. If database is not initialized, run: npm run migrate && npm run seed');
    console.log('3. If Redis is not responding, check Redis container logs');
    console.log('4. Check application logs for specific error messages');
    console.log('\n💡 Quick fix: Run the following commands:');
    console.log('   docker-compose down');
    console.log('   docker-compose up -d');
    console.log('   docker exec rickmorty-api npm run migrate');
    console.log('   docker exec rickmorty-api npm run seed');
}

runDiagnostics().catch(console.error);