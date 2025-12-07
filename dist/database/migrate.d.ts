declare function runMigrations(): Promise<void>;
declare function rollbackLastMigration(): Promise<void>;
declare function createMigration(name: string): Promise<void>;
export { runMigrations, rollbackLastMigration, createMigration };
//# sourceMappingURL=migrate.d.ts.map