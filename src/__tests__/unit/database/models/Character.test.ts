import { Character } from '../../../../database/models/Character';
import { DataTypes } from 'sequelize';

// Mock the connection module
jest.mock('../../../../database/connection', () => ({
  getSequelizeInstance: jest.fn().mockReturnValue({
    define: jest.fn(),
    sync: jest.fn(),
    authenticate: jest.fn()
  })
}));

describe('Character Model', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Model Definition', () => {
    it('should have correct table name', () => {
      // Arrange & Act
      const tableName = Character.tableName;

      // Assert
      expect(tableName).toBe('characters');
    });

    it('should have timestamps enabled', () => {
      // Arrange & Act
      const options = (Character as any).options;

      // Assert
      expect(options.timestamps).toBe(true);
      expect(options.underscored).toBe(true);
    });

    it('should have correct indexes', () => {
      // Arrange & Act
      const options = (Character as any).options;

      // Assert
      expect(options.indexes).toEqual([
        {
          fields: ['external_id'],
          unique: true,
        },
        {
          fields: ['name'],
        },
        {
          fields: ['status'],
        },
        {
          fields: ['species'],
        },
        {
          fields: ['gender'],
        },
        {
          fields: ['origin_name'],
        },
      ]);
    });
  });

  describe('Field Definitions', () => {
    let fieldDefinitions: any;

    beforeEach(() => {
      fieldDefinitions = (Character as any).rawAttributes;
    });

    it('should have id field with correct configuration', () => {
      // Arrange & Act
      const idField = fieldDefinitions.id;

      // Assert
      expect(idField.type).toBeInstanceOf(DataTypes.INTEGER);
      expect(idField.autoIncrement).toBe(true);
      expect(idField.primaryKey).toBe(true);
    });

    it('should have external_id field with correct configuration', () => {
      // Arrange & Act
      const externalIdField = fieldDefinitions.external_id;

      // Assert
      expect(externalIdField.type).toBeInstanceOf(DataTypes.INTEGER);
      expect(externalIdField.allowNull).toBe(false);
      expect(externalIdField.unique).toBe(true);
    });

    it('should have name field with correct configuration', () => {
      // Arrange & Act
      const nameField = fieldDefinitions.name;

      // Assert
      expect(nameField.type).toBeInstanceOf(DataTypes.STRING);
      expect(nameField.allowNull).toBe(false);
    });

    it('should have status field with correct configuration and validation', () => {
      // Arrange & Act
      const statusField = fieldDefinitions.status;

      // Assert
      expect(statusField.type).toBeInstanceOf(DataTypes.STRING);
      expect(statusField.allowNull).toBe(false);
      expect(statusField.validate).toEqual({
        isIn: [['Alive', 'Dead', 'unknown']],
      });
    });

    it('should have species field with correct configuration', () => {
      // Arrange & Act
      const speciesField = fieldDefinitions.species;

      // Assert
      expect(speciesField.type).toBeInstanceOf(DataTypes.STRING);
      expect(speciesField.allowNull).toBe(false);
    });

    it('should have type field with correct configuration', () => {
      // Arrange & Act
      const typeField = fieldDefinitions.type;

      // Assert
      expect(typeField.type).toBeInstanceOf(DataTypes.STRING);
      expect(typeField.allowNull).toBe(true);
    });

    it('should have gender field with correct configuration and validation', () => {
      // Arrange & Act
      const genderField = fieldDefinitions.gender;

      // Assert
      expect(genderField.type).toBeInstanceOf(DataTypes.STRING);
      expect(genderField.allowNull).toBe(false);
      expect(genderField.validate).toEqual({
        isIn: [['Male', 'Female', 'Genderless', 'unknown']],
      });
    });

    it('should have origin_name field with correct configuration', () => {
      // Arrange & Act
      const originNameField = fieldDefinitions.origin_name;

      // Assert
      expect(originNameField.type).toBeInstanceOf(DataTypes.STRING);
      expect(originNameField.allowNull).toBe(false);
    });

    it('should have origin_url field with correct configuration', () => {
      // Arrange & Act
      const originUrlField = fieldDefinitions.origin_url;

      // Assert
      expect(originUrlField.type).toBeInstanceOf(DataTypes.STRING);
      expect(originUrlField.allowNull).toBe(false);
    });

    it('should have location_name field with correct configuration', () => {
      // Arrange & Act
      const locationNameField = fieldDefinitions.location_name;

      // Assert
      expect(locationNameField.type).toBeInstanceOf(DataTypes.STRING);
      expect(locationNameField.allowNull).toBe(false);
    });

    it('should have location_url field with correct configuration', () => {
      // Arrange & Act
      const locationUrlField = fieldDefinitions.location_url;

      // Assert
      expect(locationUrlField.type).toBeInstanceOf(DataTypes.STRING);
      expect(locationUrlField.allowNull).toBe(false);
    });

    it('should have image field with correct configuration', () => {
      // Arrange & Act
      const imageField = fieldDefinitions.image;

      // Assert
      expect(imageField.type).toBeInstanceOf(DataTypes.STRING);
      expect(imageField.allowNull).toBe(false);
    });

    it('should have episode field with correct configuration', () => {
      // Arrange & Act
      const episodeField = fieldDefinitions.episode;

      // Assert
      expect(episodeField.type).toBeInstanceOf(DataTypes.ARRAY);
      expect(episodeField.allowNull).toBe(false);
      expect(episodeField.defaultValue).toEqual([]);
    });

    it('should have url field with correct configuration', () => {
      // Arrange & Act
      const urlField = fieldDefinitions.url;

      // Assert
      expect(urlField.type).toBeInstanceOf(DataTypes.STRING);
      expect(urlField.allowNull).toBe(false);
    });

    it('should have created field with correct configuration', () => {
      // Arrange & Act
      const createdField = fieldDefinitions.created;

      // Assert
      expect(createdField.type).toBeInstanceOf(DataTypes.DATE);
      expect(createdField.allowNull).toBe(false);
    });

    it('should have last_sync_at field with correct configuration', () => {
      // Arrange & Act
      const lastSyncAtField = fieldDefinitions.last_sync_at;

      // Assert
      expect(lastSyncAtField.type).toBeInstanceOf(DataTypes.DATE);
      expect(lastSyncAtField.allowNull).toBe(true);
      expect(lastSyncAtField.defaultValue).toBe(null);
    });

    it('should have sync_version field with correct configuration', () => {
      // Arrange & Act
      const syncVersionField = fieldDefinitions.sync_version;

      // Assert
      expect(syncVersionField.type).toBeInstanceOf(DataTypes.INTEGER);
      expect(syncVersionField.allowNull).toBe(false);
      expect(syncVersionField.defaultValue).toBe(1);
    });

    it('should have data_hash field with correct configuration', () => {
      // Arrange & Act
      const dataHashField = fieldDefinitions.data_hash;

      // Assert
      expect(dataHashField.type).toBeInstanceOf(DataTypes.STRING);
      expect(dataHashField.allowNull).toBe(true);
      expect(dataHashField.defaultValue).toBe(null);
    });
  });

  describe('Model Interface', () => {
    it('should implement CharacterAttributes interface correctly', () => {
      // Arrange
      const character = new Character();

      // Assert - Check that all required properties exist
      expect(character.id).toBeDefined();
      expect(character.name).toBeDefined();
      expect(character.status).toBeDefined();
      expect(character.species).toBeDefined();
      expect(character.type).toBeDefined();
      expect(character.gender).toBeDefined();
      expect(character.origin_name).toBeDefined();
      expect(character.origin_url).toBeDefined();
      expect(character.location_name).toBeDefined();
      expect(character.location_url).toBeDefined();
      expect(character.image).toBeDefined();
      expect(character.episode).toBeDefined();
      expect(character.url).toBeDefined();
      expect(character.created).toBeDefined();
      expect(character.external_id).toBeDefined();
      expect(character.last_sync_at).toBeDefined();
      expect(character.sync_version).toBeDefined();
      expect(character.data_hash).toBeDefined();
      expect((character as any).created_at).toBeDefined();
      expect((character as any).updated_at).toBeDefined();
    });

    it('should allow creation with optional id', () => {
      // Arrange
      const creationAttributes = {
        external_id: 1,
        name: 'Rick Sanchez',
        status: 'Alive',
        species: 'Human',
        type: '',
        gender: 'Male',
        origin_name: 'Earth (C-137)',
        origin_url: 'https://rickandmortyapi.com/api/location/1',
        location_name: 'Citadel of Ricks',
        location_url: 'https://rickandmortyapi.com/api/location/3',
        image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
        episode: ['https://rickandmortyapi.com/api/episode/1'],
        url: 'https://rickandmortyapi.com/api/character/1',
        created: new Date('2017-11-04T18:48:46.250Z'),
        last_sync_at: new Date(),
        sync_version: 1,
        data_hash: 'hash123'
      };

      // Act
      const character = Character.build(creationAttributes);

      // Assert
      expect(character.external_id).toBe(1);
      expect(character.name).toBe('Rick Sanchez');
      expect(character.status).toBe('Alive');
      expect(character.species).toBe('Human');
      expect(character.type).toBe('');
      expect(character.gender).toBe('Male');
      expect(character.origin_name).toBe('Earth (C-137)');
      expect(character.origin_url).toBe('https://rickandmortyapi.com/api/location/1');
      expect(character.location_name).toBe('Citadel of Ricks');
      expect(character.location_url).toBe('https://rickandmortyapi.com/api/location/3');
      expect(character.image).toBe('https://rickandmortyapi.com/api/character/avatar/1.jpeg');
      expect(character.episode).toEqual(['https://rickandmortyapi.com/api/episode/1']);
      expect(character.url).toBe('https://rickandmortyapi.com/api/character/1');
      expect(character.created).toEqual(new Date('2017-11-04T18:48:46.250Z'));
      expect(character.last_sync_at).toBeInstanceOf(Date);
      expect(character.sync_version).toBe(1);
      expect(character.data_hash).toBe('hash123');
    });

    it('should allow creation with id', () => {
      // Arrange
      const creationAttributes = {
        id: 100,
        external_id: 1,
        name: 'Rick Sanchez',
        status: 'Alive',
        species: 'Human',
        type: '',
        gender: 'Male',
        origin_name: 'Earth (C-137)',
        origin_url: 'https://rickandmortyapi.com/api/location/1',
        location_name: 'Citadel of Ricks',
        location_url: 'https://rickandmortyapi.com/api/location/3',
        image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
        episode: ['https://rickandmortyapi.com/api/episode/1'],
        url: 'https://rickandmortyapi.com/api/character/1',
        created: new Date('2017-11-04T18:48:46.250Z')
      };

      // Act
      const character = Character.build(creationAttributes);

      // Assert
      expect(character.id).toBe(100);
      expect(character.external_id).toBe(1);
      expect(character.name).toBe('Rick Sanchez');
    });
  });

  describe('Validation', () => {
    it('should validate status field values', () => {
      // Arrange
      const character = Character.build({
        external_id: 1,
        name: 'Test Character',
        status: 'Alive', // Valid value
        species: 'Human',
        gender: 'Male',
        origin_name: 'Earth',
        origin_url: 'https://rickandmortyapi.com/api/location/1',
        location_name: 'Earth',
        location_url: 'https://rickandmortyapi.com/api/location/1',
        image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
        episode: [],
        url: 'https://rickandmortyapi.com/api/character/1',
        created: new Date()
      });

      // Act & Assert - Should not throw for valid status
      expect(() => character.validate()).not.toThrow();

      // Test invalid status
      character.status = 'InvalidStatus';
      expect(() => character.validate()).toThrow();
    });

    it('should validate gender field values', () => {
      // Arrange
      const character = Character.build({
        external_id: 1,
        name: 'Test Character',
        status: 'Alive',
        species: 'Human',
        gender: 'Male', // Valid value
        origin_name: 'Earth',
        origin_url: 'https://rickandmortyapi.com/api/location/1',
        location_name: 'Earth',
        location_url: 'https://rickandmortyapi.com/api/location/1',
        image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
        episode: [],
        url: 'https://rickandmortyapi.com/api/character/1',
        created: new Date()
      });

      // Act & Assert - Should not throw for valid gender
      expect(() => character.validate()).not.toThrow();

      // Test invalid gender
      character.gender = 'InvalidGender';
      expect(() => character.validate()).toThrow();
    });

    it('should require all mandatory fields', () => {
      // Arrange - Missing required fields
      const character = Character.build({
        external_id: 1,
        // Missing name
        status: 'Alive',
        species: 'Human',
        gender: 'Male'
        // Missing other required fields
      } as any);

      // Act & Assert
      expect(() => character.validate()).toThrow();
    });
  });

  describe('Default Values', () => {
    it('should set default values correctly', () => {
      // Arrange
      const character = Character.build({
        external_id: 1,
        name: 'Test Character',
        status: 'Alive',
        species: 'Human',
        gender: 'Male',
        origin_name: 'Earth',
        origin_url: 'https://rickandmortyapi.com/api/location/1',
        location_name: 'Earth',
        location_url: 'https://rickandmortyapi.com/api/location/1',
        image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
        url: 'https://rickandmortyapi.com/api/character/1',
        created: new Date()
      });

      // Assert
      expect(character.episode).toEqual([]);
      expect(character.sync_version).toBe(1);
      expect(character.last_sync_at).toBe(null);
      expect(character.data_hash).toBe(null);
    });
  });
});