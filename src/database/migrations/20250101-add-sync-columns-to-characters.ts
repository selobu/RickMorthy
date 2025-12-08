import { QueryInterface, DataTypes } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
  // Add last_sync_at column
  await queryInterface.addColumn('characters', 'last_sync_at', {
    type: DataTypes.DATE,
    allowNull: true,
    defaultValue: null
  });

  // Add sync_version column
  await queryInterface.addColumn('characters', 'sync_version', {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1
  });

  // Add data_hash column
  await queryInterface.addColumn('characters', 'data_hash', {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: null
  });

  // Create index on sync_version for faster queries
  await queryInterface.addIndex('characters', ['sync_version'], {
    name: 'characters_sync_version_index'
  });

  // Create index on last_sync_at for faster queries
  await queryInterface.addIndex('characters', ['last_sync_at'], {
    name: 'characters_last_sync_at_index'
  });

  // Create index on data_hash for faster change detection queries
  await queryInterface.addIndex('characters', ['data_hash'], {
    name: 'characters_data_hash_index'
  });

  console.log('Successfully added sync columns to characters table');
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  // Remove indexes first
  await queryInterface.removeIndex('characters', 'characters_sync_version_index');
  await queryInterface.removeIndex('characters', 'characters_last_sync_at_index');
  await queryInterface.removeIndex('characters', 'characters_data_hash_index');

  // Remove columns
  await queryInterface.removeColumn('characters', 'data_hash');
  await queryInterface.removeColumn('characters', 'sync_version');
  await queryInterface.removeColumn('characters', 'last_sync_at');

  console.log('Successfully removed sync columns from characters table');
}