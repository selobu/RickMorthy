import { Umzug, SequelizeStorage } from 'umzug';
import { logger } from '../utils/logger';
import { connectDatabase, getSequelizeInstance } from './connection';

async function runMigrations() {
  // Connect to database first
  await connectDatabase();
  const sequelize = getSequelizeInstance();
  
  const umzug = new Umzug({
    migrations: {
      glob: 'src/database/migrations/*.ts',
      resolve: ({ name, path, context }) => {
        // Get the migration module
        const migration = require(path!);
        return {
          name,
          up: async () => migration.up(context),
          down: async () => migration.down(context),
        };
      },
    },
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize }),
    logger: console,
  });

  try {
    logger.info('Starting database migrations...');
    
    // Check migration status
    const pendingMigrations = await umzug.pending();
    logger.info(`Pending migrations: ${pendingMigrations.length}`);
    
    // Run migrations
    const migrations = await umzug.up();
    
    if (migrations.length === 0) {
      logger.info('No new migrations to run');
    } else {
      logger.info(`Applied ${migrations.length} migration(s):`);
      migrations.forEach(migration => {
        logger.info(`  - ${migration.name}`);
      });
    }
    
    // Show migration status
    const executedMigrations = await umzug.executed();
    logger.info(`Total executed migrations: ${executedMigrations.length}`);
    
  } catch (error) {
    // Extract safe error information to avoid circular reference issues
    const safeError = error instanceof Error ? {
      name: error.name,
      message: error.message,
      stack: error.stack
    } : String(error);
    logger.error('Migration failed:', safeError);
    throw error;
  }
}

async function rollbackLastMigration() {
  // Connect to database first
  await connectDatabase();
  const sequelize = getSequelizeInstance();
  
  const umzug = new Umzug({
    migrations: {
      glob: 'src/database/migrations/*.ts',
      resolve: ({ name, path, context }) => {
        // Get the migration module
        const migration = require(path!);
        return {
          name,
          up: async () => migration.up(context),
          down: async () => migration.down(context),
        };
      },
    },
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize }),
    logger: console,
  });

  try {
    logger.info('Rolling back last migration...');
    
    const migrations = await umzug.down();
    
    if (migrations.length === 0) {
      logger.info('No migrations to rollback');
    } else {
      logger.info(`Rolled back migration: ${migrations[0].name}`);
    }
    
  } catch (error) {
    logger.error('Rollback failed:', error);
    throw error;
  }
}

async function createMigration(name: string) {
  const timestamp = new Date().getTime();
  const migrationName = `${timestamp}-${name}.ts`;
  const migrationPath = `src/database/migrations/${migrationName}`;
  
  const migrationContent = `import { QueryInterface, DataTypes } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
  // Write your migration code here
  // Example: await queryInterface.createTable('new_table', { ... });
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  // Write your rollback code here
  // Example: await queryInterface.dropTable('new_table');
}
`;

  // Note: In a real implementation, you would write this to a file
  logger.info(`Migration template created: ${migrationName}`);
  logger.info(`Save the following content to ${migrationPath}:`);
  console.log('\n' + migrationContent);
}

// Command line interface
if (require.main === module) {
  const command = process.argv[2];
  
  (async () => {
    try {
      // Initialize database connection
      const { connectDatabase } = await import('./connection');
      const sequelize = await connectDatabase();
      logger.info('Database connected for migrations');
      
      switch (command) {
        case 'up':
          await runMigrations();
          break;
        case 'down':
          await rollbackLastMigration();
          break;
        case 'create':
          const migrationName = process.argv[3];
          if (!migrationName) {
            logger.error('Migration name is required: npm run migrate:create <name>');
            process.exit(1);
          }
          await createMigration(migrationName);
          break;
        case 'status':
          const sequelizeForStatus = getSequelizeInstance();
          const umzug = new Umzug({
            migrations: {
              glob: 'src/database/migrations/*.ts',
              resolve: ({ name, path, context }) => {
                // Get the migration module
                const migration = require(path!);
                return {
                  name,
                  up: async () => migration.up(context),
                  down: async () => migration.down(context),
                };
              },
            },
            context: sequelizeForStatus.getQueryInterface(),
            storage: new SequelizeStorage({ sequelize: sequelizeForStatus }),
            logger: console,
          });
          
          const executed = await umzug.executed();
          const pending = await umzug.pending();
          
          logger.info('Migration Status:');
          logger.info(`Executed: ${executed.length}`);
          executed.forEach(m => logger.info(`  ✓ ${m.name}`));
          logger.info(`Pending: ${pending.length}`);
          pending.forEach(m => logger.info(`  ○ ${m.name}`));
          break;
        default:
          logger.info('Usage:');
          logger.info('  npm run migrate up      - Run all pending migrations');
          logger.info('  npm run migrate down    - Rollback last migration');
          logger.info('  npm run migrate status  - Show migration status');
          logger.info('  npm run migrate create <name> - Create new migration');
          break;
      }
      
      await sequelize.close();
      process.exit(0);
    } catch (error) {
      // Extract safe error information to avoid circular reference issues
      const safeError = error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : String(error);
      logger.error('Migration command failed:', safeError);
      process.exit(1);
    }
  })();
}

export { runMigrations, rollbackLastMigration, createMigration };