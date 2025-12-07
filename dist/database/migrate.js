"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.runMigrations = runMigrations;
exports.rollbackLastMigration = rollbackLastMigration;
exports.createMigration = createMigration;
const umzug_1 = require("umzug");
const logger_1 = require("../utils/logger");
const connection_1 = require("./connection");
async function runMigrations() {
    const sequelize = (0, connection_1.getSequelizeInstance)();
    const umzug = new umzug_1.Umzug({
        migrations: {
            glob: 'src/database/migrations/*.ts',
            resolve: ({ name, path, context }) => {
                const migration = require(path);
                return {
                    name,
                    up: async () => migration.up(context),
                    down: async () => migration.down(context),
                };
            },
        },
        context: sequelize.getQueryInterface(),
        storage: new umzug_1.SequelizeStorage({ sequelize }),
        logger: console,
    });
    try {
        logger_1.logger.info('Starting database migrations...');
        const pendingMigrations = await umzug.pending();
        logger_1.logger.info(`Pending migrations: ${pendingMigrations.length}`);
        const migrations = await umzug.up();
        if (migrations.length === 0) {
            logger_1.logger.info('No new migrations to run');
        }
        else {
            logger_1.logger.info(`Applied ${migrations.length} migration(s):`);
            migrations.forEach(migration => {
                logger_1.logger.info(`  - ${migration.name}`);
            });
        }
        const executedMigrations = await umzug.executed();
        logger_1.logger.info(`Total executed migrations: ${executedMigrations.length}`);
    }
    catch (error) {
        const safeError = error instanceof Error ? {
            name: error.name,
            message: error.message,
            stack: error.stack
        } : String(error);
        logger_1.logger.error('Migration failed:', safeError);
        throw error;
    }
}
async function rollbackLastMigration() {
    const sequelize = (0, connection_1.getSequelizeInstance)();
    const umzug = new umzug_1.Umzug({
        migrations: {
            glob: 'src/database/migrations/*.ts',
            resolve: ({ name, path, context }) => {
                const migration = require(path);
                return {
                    name,
                    up: async () => migration.up(context),
                    down: async () => migration.down(context),
                };
            },
        },
        context: sequelize.getQueryInterface(),
        storage: new umzug_1.SequelizeStorage({ sequelize }),
        logger: console,
    });
    try {
        logger_1.logger.info('Rolling back last migration...');
        const migrations = await umzug.down();
        if (migrations.length === 0) {
            logger_1.logger.info('No migrations to rollback');
        }
        else {
            logger_1.logger.info(`Rolled back migration: ${migrations[0].name}`);
        }
    }
    catch (error) {
        logger_1.logger.error('Rollback failed:', error);
        throw error;
    }
}
async function createMigration(name) {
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
    logger_1.logger.info(`Migration template created: ${migrationName}`);
    logger_1.logger.info(`Save the following content to ${migrationPath}:`);
    console.log('\n' + migrationContent);
}
if (require.main === module) {
    const command = process.argv[2];
    (async () => {
        try {
            const { connectDatabase } = await Promise.resolve().then(() => __importStar(require('./connection')));
            const sequelize = await connectDatabase();
            logger_1.logger.info('Database connected for migrations');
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
                        logger_1.logger.error('Migration name is required: npm run migrate:create <name>');
                        process.exit(1);
                    }
                    await createMigration(migrationName);
                    break;
                case 'status':
                    const sequelizeForStatus = (0, connection_1.getSequelizeInstance)();
                    const umzug = new umzug_1.Umzug({
                        migrations: {
                            glob: 'src/database/migrations/*.ts',
                            resolve: ({ name, path, context }) => {
                                const migration = require(path);
                                return {
                                    name,
                                    up: async () => migration.up(context),
                                    down: async () => migration.down(context),
                                };
                            },
                        },
                        context: sequelizeForStatus.getQueryInterface(),
                        storage: new umzug_1.SequelizeStorage({ sequelize: sequelizeForStatus }),
                        logger: console,
                    });
                    const executed = await umzug.executed();
                    const pending = await umzug.pending();
                    logger_1.logger.info('Migration Status:');
                    logger_1.logger.info(`Executed: ${executed.length}`);
                    executed.forEach(m => logger_1.logger.info(`  ✓ ${m.name}`));
                    logger_1.logger.info(`Pending: ${pending.length}`);
                    pending.forEach(m => logger_1.logger.info(`  ○ ${m.name}`));
                    break;
                default:
                    logger_1.logger.info('Usage:');
                    logger_1.logger.info('  npm run migrate up      - Run all pending migrations');
                    logger_1.logger.info('  npm run migrate down    - Rollback last migration');
                    logger_1.logger.info('  npm run migrate status  - Show migration status');
                    logger_1.logger.info('  npm run migrate create <name> - Create new migration');
                    break;
            }
            await sequelize.close();
            process.exit(0);
        }
        catch (error) {
            const safeError = error instanceof Error ? {
                name: error.name,
                message: error.message,
                stack: error.stack
            } : String(error);
            logger_1.logger.error('Migration command failed:', safeError);
            process.exit(1);
        }
    })();
}
//# sourceMappingURL=migrate.js.map