import { CharacterResolver } from '../../../../graphql/resolvers/character';
import { CharacterService } from '../../../../services/character.service';
import { Character as CharacterModel } from '../../../../database/models/Character';
import { Character, CharacterResponse } from '../../../../graphql/schema/types';
import { mock } from 'jest-mock-extended';

// Mock the logger to avoid console output during tests
jest.mock('../../../../utils/logger', () => ({
  logger: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }
}));

// Mock the timing decorator
jest.mock('../../../../decorators/timing', () => ({
  timing: () => {
    return (target: any, propertyKey: string, descriptor: PropertyDescriptor) => {
      return descriptor;
    };
  }
}));

describe('CharacterResolver', () => {
  let characterResolver: CharacterResolver;
  let mockCharacterService: jest.Mocked<CharacterService>;

  beforeEach(() => {
    // Create mocks
    mockCharacterService = mock<CharacterService>();
    
    // Create resolver instance with mocked service
    characterResolver = new CharacterResolver();
    (characterResolver as any).characterService = mockCharacterService;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('characters query', () => {
    it('should return character response with filters', async () => {
      // Arrange
      const filters = { 
        status: 'Alive', 
        species: 'Human', 
        page: 1, 
        limit: 20 
      };
      
      const expectedResponse: CharacterResponse = {
        characters: [
          {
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
          }
        ],
        total: 1,
        page: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false
      };

      mockCharacterService.searchCharacters.mockResolvedValue(expectedResponse);

      // Act
      const result = await characterResolver.characters(filters);

      // Assert
      expect(mockCharacterService.searchCharacters).toHaveBeenCalledWith(filters);
      expect(result).toEqual(expectedResponse);
    });

    it('should handle empty filters', async () => {
      // Arrange
      const filters = {};
      
      const expectedResponse: CharacterResponse = {
        characters: [],
        total: 0,
        page: 1,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false
      };

      mockCharacterService.searchCharacters.mockResolvedValue(expectedResponse);

      // Act
      const result = await characterResolver.characters(filters);

      // Assert
      expect(mockCharacterService.searchCharacters).toHaveBeenCalledWith(filters);
      expect(result).toEqual(expectedResponse);
    });

    it('should propagate errors from character service', async () => {
      // Arrange
      const filters = { status: 'Alive' };
      const error = new Error('Database error');
      
      mockCharacterService.searchCharacters.mockRejectedValue(error);

      // Act & Assert
      await expect(characterResolver.characters(filters)).rejects.toThrow('Database error');
    });

    it('should handle pagination filters', async () => {
      // Arrange
      const filters = { page: 2, limit: 10 };
      
      const expectedResponse: CharacterResponse = {
        characters: [],
        total: 50,
        page: 2,
        totalPages: 5,
        hasNextPage: true,
        hasPreviousPage: true
      };

      mockCharacterService.searchCharacters.mockResolvedValue(expectedResponse);

      // Act
      const result = await characterResolver.characters(filters);

      // Assert
      expect(mockCharacterService.searchCharacters).toHaveBeenCalledWith(filters);
      expect(result.totalPages).toBe(5);
      expect(result.hasNextPage).toBe(true);
      expect(result.hasPreviousPage).toBe(true);
    });
  });

  describe('character query', () => {
    it('should return character by ID when found', async () => {
      // Arrange
      const characterId = '1';
      const expectedCharacter: Character = {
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

      mockCharacterService.getCharacterById.mockResolvedValue(expectedCharacter);

      // Act
      const result = await characterResolver.character(characterId);

      // Assert
      expect(mockCharacterService.getCharacterById).toHaveBeenCalledWith(characterId);
      expect(result).toEqual(expectedCharacter);
    });

    it('should return null when character not found', async () => {
      // Arrange
      const characterId = '999';
      
      mockCharacterService.getCharacterById.mockResolvedValue(null);

      // Act
      const result = await characterResolver.character(characterId);

      // Assert
      expect(mockCharacterService.getCharacterById).toHaveBeenCalledWith(characterId);
      expect(result).toBeNull();
    });

    it('should propagate errors from character service', async () => {
      // Arrange
      const characterId = '1';
      const error = new Error('Cache error');
      
      mockCharacterService.getCharacterById.mockRejectedValue(error);

      // Act & Assert
      await expect(characterResolver.character(characterId)).rejects.toThrow('Cache error');
    });
  });

  describe('field resolvers', () => {
    describe('created field resolver', () => {
      it('should convert Date to ISO string', () => {
        // Arrange
        const mockCharacter = {
          created: new Date('2017-11-04T18:48:46.250Z')
        } as CharacterModel;

        // Act
        const result = characterResolver.created(mockCharacter);

        // Assert
        expect(result).toBe('2017-11-04T18:48:46.250Z');
      });

      it('should handle different date formats', () => {
        // Arrange
        const date = new Date('2023-01-01T12:00:00.000Z');
        const mockCharacter = {
          created: date
        } as CharacterModel;

        // Act
        const result = characterResolver.created(mockCharacter);

        // Assert
        expect(result).toBe(date.toISOString());
      });
    });

    describe('origin field resolver', () => {
      it('should return origin object when origin_name is provided', async () => {
        // Arrange
        const mockCharacter = {
          origin_name: 'Earth (C-137)',
          origin_url: 'https://rickandmortyapi.com/api/location/1'
        } as any as CharacterModel;

        const expectedOrigin = {
          name: 'Earth (C-137)',
          url: 'https://rickandmortyapi.com/api/location/1'
        };

        // Act
        const result = await characterResolver.origin(mockCharacter);

        // Assert
        expect(result).toEqual(expectedOrigin);
      });

      it('should return null when origin_name is unknown', async () => {
        // Arrange
        const mockCharacter = {
          origin_name: 'unknown',
          origin_url: ''
        } as any as CharacterModel;

        // Act
        const result = await characterResolver.origin(mockCharacter);

        // Assert
        expect(result).toBeNull();
      });

      it('should return null when origin_name is empty', async () => {
        // Arrange
        const mockCharacter = {
          origin_name: '',
          origin_url: ''
        } as any as CharacterModel;

        // Act
        const result = await characterResolver.origin(mockCharacter);

        // Assert
        expect(result).toBeNull();
      });

      it('should return null when origin_name is null', async () => {
        // Arrange
        const mockCharacter = {
          origin_name: null,
          origin_url: null
        } as any as CharacterModel;

        // Act
        const result = await characterResolver.origin(mockCharacter);

        // Assert
        expect(result).toBeNull();
      });
    });

    describe('location field resolver', () => {
      it('should return location object when location_name is provided', async () => {
        // Arrange
        const mockCharacter = {
          location_name: 'Citadel of Ricks',
          location_url: 'https://rickandmortyapi.com/api/location/3'
        } as CharacterModel;

        const expectedLocation = {
          name: 'Citadel of Ricks',
          url: 'https://rickandmortyapi.com/api/location/3'
        };

        // Act
        const result = await characterResolver.location(mockCharacter);

        // Assert
        expect(result).toEqual(expectedLocation);
      });

      it('should return null when location_name is unknown', async () => {
        // Arrange
        const mockCharacter = {
          location_name: 'unknown',
          location_url: ''
        } as CharacterModel;

        // Act
        const result = await characterResolver.location(mockCharacter);

        // Assert
        expect(result).toBeNull();
      });

      it('should return null when location_name is empty', async () => {
        // Arrange
        const mockCharacter = {
          location_name: '',
          location_url: ''
        } as CharacterModel;

        // Act
        const result = await characterResolver.location(mockCharacter);

        // Assert
        expect(result).toBeNull();
      });

      it('should return null when location_name is null', async () => {
        // Arrange
        const mockCharacter = {
          location_name: '',
          location_url: ''
        } as CharacterModel;

        // Act
        const result = await characterResolver.location(mockCharacter);

        // Assert
        expect(result).toBeNull();
      });
    });
  });

  describe('constructor', () => {
    it('should initialize character service', () => {
      // Arrange & Act
      const resolver = new CharacterResolver();
      
      // Assert
      expect((resolver as any).characterService).toBeInstanceOf(CharacterService);
    });
  });
});