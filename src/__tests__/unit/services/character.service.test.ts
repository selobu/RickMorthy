import { CharacterService } from '../../../services/character.service';
import { CacheService } from '../../../cache/redis';
import { RickMortyApiService } from '../../../services/rickmorty-api.service';
import { Character as CharacterModel } from '../../../database/models/Character';
import { Character as GraphQLCharacter } from '../../../graphql/types/character.type';
import { DataHasher } from '../../../utils/data-hash';
import { mock } from 'jest-mock-extended';
import { Op } from 'sequelize';

// Mock the logger to avoid console output during tests
jest.mock('../../../utils/logger', () => ({
  logger: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }
}));

// Mock the timing decorator
jest.mock('../../../decorators/timing', () => ({
  timing: () => {
    return (target: any, propertyKey: string, descriptor: PropertyDescriptor) => {
      return descriptor;
    };
  }
}));

// Helper function to create a GraphQLCharacter instance for testing
function createGraphQLCharacter(data: any): GraphQLCharacter {
  const character = new GraphQLCharacter();
  character.id = data.id;
  character.name = data.name;
  character.status = data.status;
  character.species = data.species;
  character.type = data.type;
  character.gender = data.gender;
  character.image = data.image;
  character.episode = data.episode;
  character.url = data.url;
  character.created = data.created;
  
  if (data.origin && data.origin.name) {
    character.origin = {
      name: data.origin.name,
      url: data.origin.url
    };
  }
  
  if (data.location && data.location.name) {
    character.location = {
      name: data.location.name,
      url: data.location.url
    };
  }
  
  return character;
}

describe('CharacterService', () => {
  let characterService: CharacterService;
  let mockCacheService: jest.Mocked<CacheService>;
  let mockApiService: jest.Mocked<RickMortyApiService>;
  let mockCharacterModel: typeof CharacterModel;

  beforeEach(() => {
    // Create mocks
    mockCacheService = mock<CacheService>();
    mockApiService = mock<RickMortyApiService>();
    
    // Mock the CharacterModel
    mockCharacterModel = CharacterModel as jest.Mocked<typeof CharacterModel>;
    
    // Mock the constructor dependencies
    jest.spyOn(CharacterService.prototype as any, 'apiService', 'get').mockReturnValue(mockApiService);
    jest.spyOn(CharacterService.prototype as any, 'cacheService', 'get').mockReturnValue(mockCacheService);
    
    characterService = new CharacterService();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('searchCharacters', () => {
    it('should return cached results when cache hit occurs', async () => {
      // Arrange
      const filters = { status: 'Alive', page: 1, limit: 20 };
      const cacheKey = `characters:${JSON.stringify(filters)}`;
      const cachedResult = {
        characters: [
          { id: '1', name: 'Rick Sanchez', status: 'Alive', species: 'Human', gender: 'Male' }
        ],
        total: 1,
        page: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false
      };

      mockCacheService.get.mockResolvedValue(JSON.stringify(cachedResult));

      // Act
      const result = await characterService.searchCharacters(filters);

      // Assert
      expect(mockCacheService.get).toHaveBeenCalledWith(cacheKey);
      expect(mockCacheService.get).toHaveBeenCalledTimes(1);
      expect(result).toEqual(cachedResult);
    });

    it('should query database when cache miss occurs', async () => {
      // Arrange
      const filters = { status: 'Dead', page: 1, limit: 20 };
      const cacheKey = `characters:${JSON.stringify(filters)}`;
      const dbCharacters = [
        {
          id: '2',
          external_id: 2,
          name: 'Morty Smith',
          status: 'Dead',
          species: 'Human',
          type: '',
          gender: 'Male',
          origin_name: 'Earth',
          origin_url: 'https://rickandmortyapi.com/api/location/1',
          location_name: 'Earth',
          location_url: 'https://rickandmortyapi.com/api/location/1',
          image: 'https://rickandmortyapi.com/api/character/avatar/2.jpeg',
          episode: ['https://rickandmortyapi.com/api/episode/1'],
          url: 'https://rickandmortyapi.com/api/character/2',
          created: '2017-11-04T18:48:46.250Z',
          last_sync_at: new Date(),
          sync_version: 1,
          data_hash: 'hash123'
        }
      ];

      const expectedResult = {
        characters: [
          {
            id: '2',
            external_id: 2,
            name: 'Morty Smith',
            status: 'Dead',
            species: 'Human',
            type: '',
            gender: 'Male',
            origin: { name: 'Earth', url: 'https://rickandmortyapi.com/api/location/1' },
            location: { name: 'Earth', url: 'https://rickandmortyapi.com/api/location/1' },
            image: 'https://rickandmortyapi.com/api/character/avatar/2.jpeg',
            episode: ['https://rickandmortyapi.com/api/episode/1'],
            url: 'https://rickandmortyapi.com/api/character/2',
            created: '2017-11-04T18:48:46.250Z'
          }
        ],
        total: 1,
        page: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false
      };

      mockCacheService.get.mockResolvedValue(null);
      mockCharacterModel.findAndCountAll = jest.fn().mockResolvedValue({
        count: 1,
        rows: dbCharacters
      });
      mockCacheService.set.mockResolvedValue(undefined);

      // Act
      const result = await characterService.searchCharacters(filters);

      // Assert
      expect(mockCacheService.get).toHaveBeenCalledWith(cacheKey);
      expect(mockCharacterModel.findAndCountAll).toHaveBeenCalledWith({
        where: { status: 'Dead' },
        limit: 20,
        offset: 0,
        order: [['name', 'ASC']]
      });
      expect(mockCacheService.set).toHaveBeenCalledWith(cacheKey, JSON.stringify(expectedResult), 300);
      expect(result).toEqual(expectedResult);
    });

    it('should handle name filter with case-insensitive search', async () => {
      // Arrange
      const filters = { name: 'rick', page: 1, limit: 20 };
      mockCacheService.get.mockResolvedValue(null);
      mockCharacterModel.findAndCountAll = jest.fn().mockResolvedValue({
        count: 0,
        rows: []
      });

      // Act
      await characterService.searchCharacters(filters);

      // Assert
      expect(mockCharacterModel.findAndCountAll).toHaveBeenCalledWith({
        where: { name: { [Op.iLike]: '%rick%' } },
        limit: 20,
        offset: 0,
        order: [['name', 'ASC']]
      });
    });

    it('should handle multiple filters', async () => {
      // Arrange
      const filters = { 
        status: 'Alive', 
        species: 'Human', 
        gender: 'Male',
        page: 1, 
        limit: 20 
      };
      mockCacheService.get.mockResolvedValue(null);
      mockCharacterModel.findAndCountAll = jest.fn().mockResolvedValue({
        count: 0,
        rows: []
      });

      // Act
      await characterService.searchCharacters(filters);

      // Assert
      expect(mockCharacterModel.findAndCountAll).toHaveBeenCalledWith({
        where: { 
          status: 'Alive',
          species: 'Human',
          gender: 'Male'
        },
        limit: 20,
        offset: 0,
        order: [['name', 'ASC']]
      });
    });

    it('should handle pagination correctly', async () => {
      // Arrange
      const filters = { page: 2, limit: 10 };
      mockCacheService.get.mockResolvedValue(null);
      mockCharacterModel.findAndCountAll = jest.fn().mockResolvedValue({
        count: 50,
        rows: []
      });

      // Act
      const result = await characterService.searchCharacters(filters);

      // Assert
      expect(mockCharacterModel.findAndCountAll).toHaveBeenCalledWith({
        where: {},
        limit: 10,
        offset: 10, // (2-1) * 10 = 10
        order: [['name', 'ASC']]
      });
      expect(result.totalPages).toBe(5); // 50 / 10 = 5
      expect(result.hasNextPage).toBe(true);
      expect(result.hasPreviousPage).toBe(true);
    });

    it('should throw error when database query fails', async () => {
      // Arrange
      const filters = { status: 'Alive' };
      mockCacheService.get.mockResolvedValue(null);
      mockCharacterModel.findAndCountAll = jest.fn().mockRejectedValue(new Error('Database error'));

      // Act & Assert
      await expect(characterService.searchCharacters(filters)).rejects.toThrow('Failed to search characters');
    });
  });

  describe('getCharacterById', () => {
    it('should return cached character when cache hit occurs', async () => {
      // Arrange
      const characterId = '1';
      const cacheKey = `character:${characterId}`;
      const cachedCharacter = {
        id: '1',
        name: 'Rick Sanchez',
        status: 'Alive',
        species: 'Human',
        gender: 'Male'
      };

      mockCacheService.get.mockResolvedValue(JSON.stringify(cachedCharacter));

      // Act
      const result = await characterService.getCharacterById(characterId);

      // Assert
      expect(mockCacheService.get).toHaveBeenCalledWith(cacheKey);
      expect(result).toEqual(cachedCharacter);
    });

    it('should query database when cache miss and character exists', async () => {
      // Arrange
      const characterId = '1';
      const cacheKey = `character:${characterId}`;
      const dbCharacter = {
        id: '1',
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
        created: '2017-11-04T18:48:46.250Z',
        last_sync_at: new Date(),
        sync_version: 1,
        data_hash: 'hash123'
      };

      const expectedResult = {
        id: '1',
        external_id: 1,
        name: 'Rick Sanchez',
        status: 'Alive',
        species: 'Human',
        type: '',
        gender: 'Male',
        origin: { name: 'Earth (C-137)', url: 'https://rickandmortyapi.com/api/location/1' },
        location: { name: 'Citadel of Ricks', url: 'https://rickandmortyapi.com/api/location/3' },
        image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
        episode: ['https://rickandmortyapi.com/api/episode/1'],
        url: 'https://rickandmortyapi.com/api/character/1',
        created: '2017-11-04T18:48:46.250Z'
      };

      mockCacheService.get.mockResolvedValue(null);
      mockCharacterModel.findByPk = jest.fn().mockResolvedValue(dbCharacter);
      mockCacheService.set.mockResolvedValue(undefined);

      // Act
      const result = await characterService.getCharacterById(characterId);

      // Assert
      expect(mockCacheService.get).toHaveBeenCalledWith(cacheKey);
      expect(mockCharacterModel.findByPk).toHaveBeenCalledWith(characterId);
      expect(mockCacheService.set).toHaveBeenCalledWith(cacheKey, JSON.stringify(expectedResult), 600);
      expect(result).toEqual(expectedResult);
    });

    it('should fetch from external API when character not in database', async () => {
      // Arrange
      const characterId = '999';
      const cacheKey = `character:${characterId}`;
      const apiCharacter = {
        id: 999,
        name: 'Test Character',
        status: 'Alive',
        species: 'Alien',
        type: '',
        gender: 'Male',
        origin: { name: 'Test Origin', url: 'https://rickandmortyapi.com/api/location/999' },
        location: { name: 'Test Location', url: 'https://rickandmortyapi.com/api/location/999' },
        image: 'https://rickandmortyapi.com/api/character/avatar/999.jpeg',
        episode: ['https://rickandmortyapi.com/api/episode/1'],
        url: 'https://rickandmortyapi.com/api/character/999',
        created: '2017-11-04T18:48:46.250Z'
      };

      const savedCharacter = {
        id: '999',
        external_id: 999,
        name: 'Test Character',
        status: 'Alive',
        species: 'Alien',
        type: '',
        gender: 'Male',
        origin_name: 'Test Origin',
        origin_url: 'https://rickandmortyapi.com/api/location/999',
        location_name: 'Test Location',
        location_url: 'https://rickandmortyapi.com/api/location/999',
        image: 'https://rickandmortyapi.com/api/character/avatar/999.jpeg',
        episode: ['https://rickandmortyapi.com/api/episode/1'],
        url: 'https://rickandmortyapi.com/api/character/999',
        created: '2017-11-04T18:48:46.250Z',
        last_sync_at: new Date(),
        sync_version: 1,
        data_hash: 'hash999'
      };

      const expectedResult = {
        id: '999',
        external_id: 999,
        name: 'Test Character',
        status: 'Alive',
        species: 'Alien',
        type: '',
        gender: 'Male',
        origin: { name: 'Test Origin', url: 'https://rickandmortyapi.com/api/location/999' },
        location: { name: 'Test Location', url: 'https://rickandmortyapi.com/api/location/999' },
        image: 'https://rickandmortyapi.com/api/character/avatar/999.jpeg',
        episode: ['https://rickandmortyapi.com/api/episode/1'],
        url: 'https://rickandmortyapi.com/api/character/999',
        created: '2017-11-04T18:48:46.250Z'
      };

      mockCacheService.get.mockResolvedValue(null);
      mockCharacterModel.findByPk = jest.fn().mockResolvedValue(null);
      mockApiService.fetchCharacterById.mockResolvedValue(apiCharacter);
      
      // Mock the saveCharacterFromApi method
      const saveCharacterSpy = jest.spyOn(characterService as any, 'saveCharacterFromApi')
        .mockResolvedValue(savedCharacter);
      
      mockCacheService.set.mockResolvedValue(undefined);

      // Act
      const result = await characterService.getCharacterById(characterId);

      // Assert
      expect(mockCacheService.get).toHaveBeenCalledWith(cacheKey);
      expect(mockCharacterModel.findByPk).toHaveBeenCalledWith(characterId);
      expect(mockApiService.fetchCharacterById).toHaveBeenCalledWith(999);
      expect(saveCharacterSpy).toHaveBeenCalledWith(apiCharacter);
      expect(mockCacheService.set).toHaveBeenCalledWith(cacheKey, JSON.stringify(expectedResult), 600);
      expect(result).toEqual(expectedResult);
    });

    it('should return null when character not found anywhere', async () => {
      // Arrange
      const characterId = '999';
      mockCacheService.get.mockResolvedValue(null);
      mockCharacterModel.findByPk = jest.fn().mockResolvedValue(null);
      mockApiService.fetchCharacterById.mockResolvedValue(null);

      // Act
      const result = await characterService.getCharacterById(characterId);

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('getCharacterStats', () => {
    it('should return cached stats when available', async () => {
      // Arrange
      const cacheKey = 'character:stats';
      const cachedStats = {
        total: 100,
        byStatus: { Alive: 60, Dead: 30, unknown: 10 },
        bySpecies: { Human: 70, Alien: 20, Robot: 10 },
        byGender: { Male: 60, Female: 30, Genderless: 10 }
      };

      mockCacheService.get.mockResolvedValue(JSON.stringify(cachedStats));

      // Act
      const result = await characterService.getCharacterStats();

      // Assert
      expect(mockCacheService.get).toHaveBeenCalledWith(cacheKey);
      expect(result).toEqual(cachedStats);
    });

    it('should calculate stats from database when cache miss', async () => {
      // Arrange
      const cacheKey = 'character:stats';
      const mockStats = {
        total: 100,
        byStatus: { Alive: 60, Dead: 30, unknown: 10 },
        bySpecies: { Human: 70, Alien: 20, Robot: 10 },
        byGender: { Male: 60, Female: 30, Genderless: 10 }
      };

      mockCacheService.get.mockResolvedValue(null);
      mockCharacterModel.count = jest.fn().mockResolvedValue(100);
      
      // Mock the aggregate queries
      const mockSequelize = {
        fn: jest.fn().mockReturnValue('COUNT'),
        col: jest.fn().mockReturnValue('column')
      };
      
      mockCharacterModel.sequelize = mockSequelize as any;
      
      // Mock findAll for status stats
      const statusStats = [
        { status: 'Alive', count: 60 },
        { status: 'Dead', count: 30 },
        { status: 'unknown', count: 10 }
      ];

      // Mock findAll for species stats
      const speciesStats = [
        { species: 'Human', count: 70 },
        { species: 'Alien', count: 20 },
        { species: 'Robot', count: 10 }
      ];

      // Mock findAll for gender stats
      const genderStats = [
        { gender: 'Male', count: 60 },
        { gender: 'Female', count: 30 },
        { gender: 'Genderless', count: 10 }
      ];

      mockCharacterModel.findAll.mockImplementation((options: any) => {
        if (options.attributes.includes('status')) {
          return Promise.resolve(statusStats.map(stat => ({
            status: stat.status,
            get: (key: string) => stat.count.toString()
          })));
        } else if (options.attributes.includes('species')) {
          return Promise.resolve(speciesStats.map(stat => ({
            species: stat.species,
            get: (key: string) => stat.count.toString()
          })));
        } else if (options.attributes.includes('gender')) {
          return Promise.resolve(genderStats.map(stat => ({
            gender: stat.gender,
            get: (key: string) => stat.count.toString()
          })));
        }
        return Promise.resolve([]);
      });

      mockCacheService.set.mockResolvedValue(undefined);

      // Act
      const result = await characterService.getCharacterStats();

      // Assert
      expect(mockCacheService.get).toHaveBeenCalledWith(cacheKey);
      expect(mockCharacterModel.count).toHaveBeenCalled();
      expect(mockCharacterModel.findAll).toHaveBeenCalledTimes(3);
      expect(mockCacheService.set).toHaveBeenCalledWith(
        cacheKey,
        JSON.stringify(mockStats),
        3600
      );
      expect(result).toEqual(mockStats);
    });

    it('should handle database errors gracefully', async () => {
      // Arrange
      mockCacheService.get.mockResolvedValue(null);
      mockCharacterModel.count.mockRejectedValue(new Error('Database error'));

      // Act & Assert
      await expect(characterService.getCharacterStats()).rejects.toThrow('Failed to get character stats');
    });
  });

  describe('syncCharactersFromApi', () => {
    it('should sync characters successfully', async () => {
      // Arrange
      const mockApiResponse = {
        info: { next: 'https://rickandmortyapi.com/api/character?page=2' },
        results: [
          {
            id: 1,
            name: 'Rick Sanchez',
            status: 'Alive',
            species: 'Human',
            type: '',
            gender: 'Male',
            origin: { name: 'Earth (C-137)', url: 'https://rickandmortyapi.com/api/location/1' },
            location: { name: 'Citadel of Ricks', url: 'https://rickandmortyapi.com/api/location/3' },
            image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
            episode: ['https://rickandmortyapi.com/api/episode/1'],
            url: 'https://rickandmortyapi.com/api/character/1',
            created: '2017-11-04T18:48:46.250Z'
          },
          {
            id: 2,
            name: 'Morty Smith',
            status: 'Alive',
            species: 'Human',
            type: '',
            gender: 'Male',
            origin: { name: 'Earth', url: 'https://rickandmortyapi.com/api/location/1' },
            location: { name: 'Earth', url: 'https://rickandmortyapi.com/api/location/1' },
            image: 'https://rickandmortyapi.com/api/character/avatar/2.jpeg',
            episode: ['https://rickandmortyapi.com/api/episode/1'],
            url: 'https://rickandmortyapi.com/api/character/2',
            created: '2017-11-04T18:48:46.250Z'
          }
        ]
      };

      const mockSyncResult = {
        created: true,
        updated: false,
        unchanged: false,
        status: 'created' as const,
        character: {
          id: '1',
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
          created: '2017-11-04T18:48:46.250Z',
          last_sync_at: new Date(),
          sync_version: 1,
          data_hash: 'hash123'
        }
      };

      mockApiService.fetchCharacters.mockResolvedValue(mockApiResponse);
      
      // Mock the saveOrUpdateCharacterWithChangeDetection method
      const saveOrUpdateSpy = jest.spyOn(characterService as any, 'saveOrUpdateCharacterWithChangeDetection')
        .mockResolvedValue(mockSyncResult);
      
      mockCacheService.set.mockResolvedValue(undefined);

      // Act
      const result = await characterService.syncCharactersFromApi();

      // Assert
      expect(mockApiService.fetchCharacters).toHaveBeenCalledWith(1);
      expect(saveOrUpdateSpy).toHaveBeenCalledTimes(2);
      expect(mockCacheService.set).toHaveBeenCalledWith(
        'system:sync:stats:latest',
        expect.any(String),
        3600
      );
      expect(mockCacheService.set).toHaveBeenCalledWith(
        'system:last-sync',
        expect.any(String),
        0
      );
      expect(result.totalProcessed).toBe(2);
      expect(result.created).toBe(2);
      expect(result.updated).toBe(0);
      expect(result.unchanged).toBe(0);
      expect(result.failed).toBe(0);
      expect(result.startTime).toBeInstanceOf(Date);
      expect(result.endTime).toBeInstanceOf(Date);
    });

    it('should handle empty API response', async () => {
      // Arrange
      mockApiService.fetchCharacters.mockResolvedValue(null);

      // Act
      const result = await characterService.syncCharactersFromApi();

      // Assert
      expect(mockApiService.fetchCharacters).toHaveBeenCalledWith(1);
      expect(result.totalProcessed).toBe(0);
      expect(result.created).toBe(0);
      expect(result.updated).toBe(0);
      expect(result.unchanged).toBe(0);
      expect(result.failed).toBe(0);
    });

    it('should handle API errors gracefully', async () => {
      // Arrange
      mockApiService.fetchCharacters.mockRejectedValue(new Error('API error'));

      // Act & Assert
      await expect(characterService.syncCharactersFromApi()).rejects.toThrow('Failed to sync characters from API');
    });

    it('should handle individual character processing failures', async () => {
      // Arrange
      const mockApiResponse = {
        info: { next: null },
        results: [
          {
            id: 1,
            name: 'Rick Sanchez',
            status: 'Alive',
            species: 'Human',
            type: '',
            gender: 'Male',
            origin: { name: 'Earth (C-137)', url: 'https://rickandmortyapi.com/api/location/1' },
            location: { name: 'Citadel of Ricks', url: 'https://rickandmortyapi.com/api/location/3' },
            image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
            episode: ['https://rickandmortyapi.com/api/episode/1'],
            url: 'https://rickandmortyapi.com/api/character/1',
            created: '2017-11-04T18:48:46.250Z'
          }
        ]
      };

      mockApiService.fetchCharacters.mockResolvedValue(mockApiResponse);
      
      jest.spyOn(characterService as any, 'saveOrUpdateCharacterWithChangeDetection')
        .mockRejectedValue(new Error('Processing error'));

      // Act
      const result = await characterService.syncCharactersFromApi();

      // Assert
      expect(result.totalProcessed).toBe(1);
      expect(result.failed).toBe(1);
    });
  });

  describe('saveOrUpdateCharacterWithChangeDetection', () => {
    it('should create new character when not exists', async () => {
      // Arrange
      const apiCharacter = {
        id: 1,
        name: 'Rick Sanchez',
        status: 'Alive',
        species: 'Human',
        type: '',
        gender: 'Male',
        origin: { name: 'Earth (C-137)', url: 'https://rickandmortyapi.com/api/location/1' },
        location: { name: 'Citadel of Ricks', url: 'https://rickandmortyapi.com/api/location/3' },
        image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
        episode: ['https://rickandmortyapi.com/api/episode/1'],
        url: 'https://rickandmortyapi.com/api/character/1',
        created: '2017-11-04T18:48:46.250Z'
      };

      const expectedCharacterData = {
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
        created: '2017-11-04T18:48:46.250Z'
      };

      mockCharacterModel.findOne.mockResolvedValue(null);
      mockCharacterModel.create.mockResolvedValue({
        id: '1',
        ...expectedCharacterData,
        last_sync_at: new Date(),
        sync_version: 1,
        data_hash: 'hash123'
      } as any);

      mockCacheService.delete.mockResolvedValue(undefined);

      // Mock DataHasher methods
      jest.spyOn(DataHasher, 'extractCharacterDataFromApi').mockReturnValue(expectedCharacterData);
      jest.spyOn(DataHasher, 'createCharacterHash').mockReturnValue('hash123');

      // Act
      const result = await (characterService as any).saveOrUpdateCharacterWithChangeDetection(apiCharacter);

      // Assert
      expect(DataHasher.extractCharacterDataFromApi).toHaveBeenCalledWith(apiCharacter);
      expect(DataHasher.createCharacterHash).toHaveBeenCalledWith(expectedCharacterData);
      expect(mockCharacterModel.findOne).toHaveBeenCalledWith({
        where: { external_id: 1 }
      });
      expect(mockCharacterModel.create).toHaveBeenCalledWith({
        ...expectedCharacterData,
        last_sync_at: expect.any(Date),
        sync_version: 1,
        data_hash: 'hash123'
      });
      expect(mockCacheService.delete).toHaveBeenCalledWith('character:1');
      expect(result.created).toBe(true);
      expect(result.updated).toBe(false);
      expect(result.unchanged).toBe(false);
      expect(result.status).toBe('created');
    });

    it('should update character when data has changed', async () => {
      // Arrange
      const apiCharacter = {
        id: 1,
        name: 'Rick Sanchez Updated',
        status: 'Alive',
        species: 'Human',
        type: '',
        gender: 'Male',
        origin: { name: 'Earth (C-137)', url: 'https://rickandmortyapi.com/api/location/1' },
        location: { name: 'Citadel of Ricks', url: 'https://rickandmortyapi.com/api/location/3' },
        image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
        episode: ['https://rickandmortyapi.com/api/episode/1'],
        url: 'https://rickandmortyapi.com/api/character/1',
        created: '2017-11-04T18:48:46.250Z'
      };

      const expectedCharacterData = {
        external_id: 1,
        name: 'Rick Sanchez Updated',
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
        created: '2017-11-04T18:48:46.250Z'
      };

      const existingCharacter = {
        id: '1',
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
        created: '2017-11-04T18:48:46.250Z',
        last_sync_at: new Date('2023-01-01'),
        sync_version: 1,
        data_hash: 'old_hash',
        update: jest.fn().mockResolvedValue({
          ...expectedCharacterData,
          last_sync_at: new Date(),
          sync_version: 2,
          data_hash: 'new_hash'
        })
      };

      mockCharacterModel.findOne.mockResolvedValue(existingCharacter as any);
      mockCacheService.delete.mockResolvedValue(undefined);

      // Mock DataHasher methods
      jest.spyOn(DataHasher, 'extractCharacterDataFromApi').mockReturnValue(expectedCharacterData);
      jest.spyOn(DataHasher, 'createCharacterHash').mockReturnValue('new_hash');
      jest.spyOn(DataHasher, 'hasDataChanged').mockReturnValue(true);

      // Act
      const result = await (characterService as any).saveOrUpdateCharacterWithChangeDetection(apiCharacter);

      // Assert
      expect(DataHasher.hasDataChanged).toHaveBeenCalledWith('old_hash', 'new_hash');
      expect(existingCharacter.update).toHaveBeenCalledWith({
        ...expectedCharacterData,
        last_sync_at: expect.any(Date),
        sync_version: 2,
        data_hash: 'new_hash'
      });
      expect(mockCacheService.delete).toHaveBeenCalledWith('character:1');
      expect(result.created).toBe(false);
      expect(result.updated).toBe(true);
      expect(result.unchanged).toBe(false);
      expect(result.status).toBe('updated');
    });

    it('should mark as unchanged when data has not changed', async () => {
      // Arrange
      const apiCharacter = {
        id: 1,
        name: 'Rick Sanchez',
        status: 'Alive',
        species: 'Human',
        type: '',
        gender: 'Male',
        origin: { name: 'Earth (C-137)', url: 'https://rickandmortyapi.com/api/location/1' },
        location: { name: 'Citadel of Ricks', url: 'https://rickandmortyapi.com/api/location/3' },
        episode: ['https://rickandmortyapi.com/api/episode/1'],
        url: 'https://rickandmortyapi.com/api/character/1',
        created: '2017-11-04T18:48:46.250Z'
      };

      const expectedCharacterData = {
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
        created: '2017-11-04T18:48:46.250Z'
      };

      const existingCharacter = {
        id: '1',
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
        created: '2017-11-04T18:48:46.250Z',
        last_sync_at: new Date('2023-01-01'),
        sync_version: 1,
        data_hash: 'hash123',
        update: jest.fn().mockResolvedValue({
          ...expectedCharacterData,
          last_sync_at: new Date()
        })
      };

      mockCharacterModel.findOne.mockResolvedValue(existingCharacter as any);

      // Mock DataHasher methods
      jest.spyOn(DataHasher, 'extractCharacterDataFromApi').mockReturnValue(expectedCharacterData);
      jest.spyOn(DataHasher, 'createCharacterHash').mockReturnValue('hash123');
      jest.spyOn(DataHasher, 'hasDataChanged').mockReturnValue(false);

      // Act
      const result = await (characterService as any).saveOrUpdateCharacterWithChangeDetection(apiCharacter);

      // Assert
      expect(DataHasher.hasDataChanged).toHaveBeenCalledWith('hash123', 'hash123');
      expect(existingCharacter.update).toHaveBeenCalledWith({
        last_sync_at: expect.any(Date)
      });
      expect(mockCacheService.delete).not.toHaveBeenCalled();
      expect(result.created).toBe(false);
      expect(result.updated).toBe(false);
      expect(result.unchanged).toBe(true);
      expect(result.status).toBe('unchanged');
    });

    it('should handle errors during save/update', async () => {
      // Arrange
      const apiCharacter = {
        id: 1,
        name: 'Rick Sanchez',
        status: 'Alive',
        species: 'Human',
        type: '',
        gender: 'Male',
        origin: { name: 'Earth (C-137)', url: 'https://rickandmortyapi.com/api/location/1' },
        location: { name: 'Citadel of Ricks', url: 'https://rickandmortyapi.com/api/location/3' },
        image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
        episode: ['https://rickandmortyapi.com/api/episode/1'],
        url: 'https://rickandmortyapi.com/api/character/1',
        created: '2017-11-04T18:48:46.250Z'
      };

      mockCharacterModel.findOne.mockRejectedValue(new Error('Database error'));

      // Act & Assert
      await expect((characterService as any).saveOrUpdateCharacterWithChangeDetection(apiCharacter))
        .rejects.toThrow('Database error');
    });
  });

  describe('mapToGraphQLType', () => {
    it('should map database model to GraphQL type correctly', () => {
      // Arrange
      const dbCharacter = {
        id: '1',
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
        created: '2017-11-04T18:48:46.250Z'
      };

      const expectedGraphQLCharacter = {
        id: '1',
        external_id: 1,
        name: 'Rick Sanchez',
        status: 'Alive',
        species: 'Human',
        type: '',
        gender: 'Male',
        origin: { name: 'Earth (C-137)', url: 'https://rickandmortyapi.com/api/location/1' },
        location: { name: 'Citadel of Ricks', url: 'https://rickandmortyapi.com/api/location/3' },
        image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
        episode: ['https://rickandmortyapi.com/api/episode/1'],
        url: 'https://rickandmortyapi.com/api/character/1',
        created: '2017-11-04T18:48:46.250Z'
      };

      // Act
      const result = (characterService as any).mapToGraphQLType(dbCharacter);

      // Assert
      expect(result).toEqual(expectedGraphQLCharacter);
    });

    it('should handle null origin and location when unknown', () => {
      // Arrange
      const dbCharacter = {
        id: '1',
        external_id: 1,
        name: 'Rick Sanchez',
        status: 'Alive',
        species: 'Human',
        type: '',
        gender: 'Male',
        origin_name: 'unknown',
        origin_url: '',
        location_name: 'unknown',
        location_url: '',
        image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
        episode: ['https://rickandmortyapi.com/api/episode/1'],
        url: 'https://rickandmortyapi.com/api/character/1',
        created: '2017-11-04T18:48:46.250Z'
      };

      // Act
      const result = (characterService as any).mapToGraphQLType(dbCharacter);

      // Assert
      expect(result.origin).toBeNull();
      expect(result.location).toBeNull();
    });

    it('should handle empty origin and location', () => {
      // Arrange
      const dbCharacter = {
        id: '1',
        external_id: 1,
        name: 'Rick Sanchez',
        status: 'Alive',
        species: 'Human',
        type: '',
        gender: 'Male',
        origin_name: '',
        origin_url: '',
        location_name: '',
        location_url: '',
        image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
        episode: ['https://rickandmortyapi.com/api/episode/1'],
        url: 'https://rickandmortyapi.com/api/character/1',
        created: '2017-11-04T18:48:46.250Z'
      };

      // Act
      const result = (characterService as any).mapToGraphQLType(dbCharacter);

      // Assert
      expect(result.origin).toBeNull();
      expect(result.location).toBeNull();
    });
  });
});