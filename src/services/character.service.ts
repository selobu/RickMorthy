import { Character as CharacterModel } from '../database/models/Character';
import { Character as GraphQLCharacter } from '../graphql/types/character.type';
import { CharactersResponse } from '../graphql/types/response.type';
import { CharacterFilterInput } from '../graphql/types/input.type';
import { RickMortyApiService } from './rickmorty-api.service';
import { CacheService } from '../cache/redis';
import { logger } from '../utils/logger';
import { DataHasher } from '../utils/data-hash';
import { Op } from 'sequelize';
import { timing } from '../decorators';

export interface SyncStats {
  totalProcessed: number;
  created: number;
  updated: number;
  unchanged: number;
  failed: number;
  startTime: Date;
  endTime: Date | null;
}

export interface SyncResult {
  created: boolean;
  updated: boolean;
  unchanged: boolean;
  status: 'created' | 'updated' | 'unchanged';
  character: CharacterModel;
}

export class CharacterService {
  private apiService: RickMortyApiService;
  private cacheService: CacheService;

  constructor() {
    this.apiService = new RickMortyApiService();
    this.cacheService = new CacheService();
  }

  @timing('CharacterService.searchCharacters')
  async searchCharacters(filters: CharacterFilterInput): Promise<CharactersResponse> {
    const { 
      name, 
      status, 
      species, 
      gender, 
      page, 
      limit 
    } = filters;

    // Generate cache key based on filters
    const cacheKey = `characters:${JSON.stringify(filters)}`;
    
    // Try to get from cache first
    const cachedResult = await this.cacheService.get(cacheKey);
    if (cachedResult) {
      logger.debug('Cache hit for characters search', { cacheKey });
      return JSON.parse(cachedResult);
    }

    logger.debug('Cache miss for characters search, querying database', { filters });

    // Build where clause based on filters
    const where: any = {};
    
    if (name) {
      where.name = { [Op.iLike]: `%${name}%` };
    }
    
    if (status && status !== 'any') {
      where.status = status;
    }
    
    if (species && species !== 'any') {
      where.species = species;
    }
    
    if (gender && gender !== 'any') {
      where.gender = gender;
    }

    // Handle null/undefined values for pagination with proper defaults
    const pageNumber = page ?? 1;
    const limitNumber = limit ?? 20;
    
    // Calculate pagination
    const offset = (pageNumber - 1) * limitNumber;

    try {
      // Ensure model is initialized before use
      await CharacterModel.ensureInitialized();
      
      // Query database
      const { count, rows } = await CharacterModel.findAndCountAll({
        where,
        limit: limitNumber,
        offset,
        order: [['name', 'ASC']],
        // Explicitly include all attributes to ensure we get external_id
        attributes: ['id', 'external_id', 'name', 'status', 'species', 'type', 'gender', 
                    'origin_name', 'origin_url', 'location_name', 'location_url', 
                    'image', 'episode', 'url', 'created', 'last_sync_at', 'sync_version', 'data_hash']
      });

      // Debug: log first character to check structure
      if (rows.length > 0) {
        logger.debug('First character from database:', { 
          id: rows[0].id,
          external_id: rows[0].external_id,
          name: rows[0].name,
          hasExternalId: rows[0].external_id !== undefined
        });
      }

      const characters = rows.map(this.mapToGraphQLType);
      
      // Create a proper CharactersResponse instance
      const result = new CharactersResponse();
      result.characters = characters;
      result.total = count;
      result.page = pageNumber;
      result.totalPages = Math.ceil(count / limitNumber);
      result.hasNextPage = pageNumber * limitNumber < count;
      result.hasPreviousPage = pageNumber > 1;

      // Cache the result for 5 minutes
      await this.cacheService.set(cacheKey, JSON.stringify(result), 300);
      
      return result;
    } catch (error) {
      logger.error('Error searching characters:', error);
      throw new Error('Failed to search characters');
    }
  }

  async getCharacterById(id: string): Promise<GraphQLCharacter | null> {
    const cacheKey = `character:${id}`;
    
    // Try cache first
    const cachedCharacter = await this.cacheService.get(cacheKey);
    if (cachedCharacter) {
      logger.debug('Cache hit for character', { id });
      return JSON.parse(cachedCharacter);
    }

    logger.debug('Cache miss for character, querying database', { id });

    try {
      // Ensure model is initialized before use
      await CharacterModel.ensureInitialized();
      const character = await CharacterModel.findByPk(id);
      
      if (!character) {
        // Try to fetch from external API and save to database
        logger.info('Character not found in database, trying external API', { id });
        const externalCharacter = await this.apiService.fetchCharacterById(parseInt(id));
        
        if (externalCharacter) {
          // Save to database for future queries
          const savedCharacter = await this.saveCharacterFromApi(externalCharacter);
          const result = this.mapToGraphQLType(savedCharacter);
          
          // Cache for 10 minutes
          await this.cacheService.set(cacheKey, JSON.stringify(result), 600);
          return result;
        }
        
        return null;
      }

      const result = this.mapToGraphQLType(character);
      
      // Cache for 10 minutes
      await this.cacheService.set(cacheKey, JSON.stringify(result), 600);
      
      return result;
    } catch (error) {
      logger.error('Error getting character by ID:', error);
      throw new Error('Failed to get character');
    }
  }

  async syncCharactersFromApi(): Promise<SyncStats> {
    logger.info('Starting character sync from external API');
    
    try {
      let page = 1;
      let hasMore = true;
      const stats: SyncStats = {
        totalProcessed: 0,
        created: 0,
        updated: 0,
        unchanged: 0,
        failed: 0,
        startTime: new Date(),
        endTime: null
      };

      while (hasMore) {
        const apiResponse = await this.apiService.fetchCharacters(page);
        
        if (!apiResponse || !apiResponse.results || apiResponse.results.length === 0) {
          hasMore = false;
          break;
        }

        logger.info(`Processing page ${page} with ${apiResponse.results.length} characters`);
        
        // Process each character with improved change detection
        for (const apiCharacter of apiResponse.results) {
          try {
            const result = await this.saveOrUpdateCharacterWithChangeDetection(apiCharacter);
            stats.totalProcessed++;
            
            if (result.created) {
              stats.created++;
            } else if (result.updated) {
              stats.updated++;
            } else {
              stats.unchanged++;
            }
            
            logger.debug(`Processed character ${apiCharacter.id}: ${result.status}`, {
              characterId: apiCharacter.id,
              status: result.status
            });
          } catch (error) {
            stats.failed++;
            logger.error(`Failed to process character ${apiCharacter.id}:`, error);
          }
        }

        logger.info(`Completed page ${page}`, {
          page,
          processed: stats.totalProcessed,
          created: stats.created,
          updated: stats.updated,
          unchanged: stats.unchanged,
          failed: stats.failed
        });
        
        // Check if there's a next page
        if (apiResponse.info && apiResponse.info.next) {
          page++;
        } else {
          hasMore = false;
        }
      }

      stats.endTime = new Date();
      const duration = stats.endTime.getTime() - stats.startTime.getTime();
      
      logger.info(`Character sync completed`, {
        duration: `${duration}ms`,
        ...stats,
        durationMs: duration
      });
      
      // Store sync stats in cache
      await this.cacheService.set(
        'system:sync:stats:latest',
        JSON.stringify(stats),
        3600 // 1 hour TTL
      );
      
      // Store sync timestamp
      await this.cacheService.set(
        'system:last-sync',
        stats.endTime.toISOString(),
        0 // No expiration
      );
      
      return stats;
    } catch (error) {
      logger.error('Error syncing characters from API:', error);
      throw new Error('Failed to sync characters from API');
    }
  }

  private async saveOrUpdateCharacterWithChangeDetection(apiCharacter: any): Promise<SyncResult> {
    try {
      // Ensure model is initialized before use
      await CharacterModel.ensureInitialized();
      
      // Extract character data for hashing
      const characterData = DataHasher.extractCharacterDataFromApi(apiCharacter);
      const newDataHash = DataHasher.createCharacterHash(characterData);
      
      // Try to find existing character
      const existingCharacter = await CharacterModel.findOne({
        where: { external_id: apiCharacter.id }
      });
      
      if (!existingCharacter) {
        // Create new character
        const character = await CharacterModel.create({
          ...characterData,
          last_sync_at: new Date(),
          sync_version: 1,
          data_hash: newDataHash
        });
        
        // Invalidate cache for this character
        await this.cacheService.delete(`character:${character.id}`);
        
        return {
          created: true,
          updated: false,
          unchanged: false,
          status: 'created',
          character
        };
      }
      
      // Check if data has changed
      const hasChanged = DataHasher.hasDataChanged(existingCharacter.data_hash, newDataHash);
      
      if (!hasChanged) {
        // Update last_sync_at but keep data unchanged
        await existingCharacter.update({
          last_sync_at: new Date()
        });
        
        return {
          created: false,
          updated: false,
          unchanged: true,
          status: 'unchanged',
          character: existingCharacter
        };
      }
      
      // Data has changed - update character
      await existingCharacter.update({
        ...characterData,
        last_sync_at: new Date(),
        sync_version: existingCharacter.sync_version + 1,
        data_hash: newDataHash
      });
      
      // Invalidate cache for this character
      await this.cacheService.delete(`character:${existingCharacter.id}`);
      
      return {
        created: false,
        updated: true,
        unchanged: false,
        status: 'updated',
        character: existingCharacter
      };
    } catch (error) {
      logger.error('Error saving/updating character with change detection:', error, { characterId: apiCharacter.id });
      throw error;
    }
  }

  private async saveOrUpdateCharacter(apiCharacter: any): Promise<CharacterModel> {
    // Legacy method for backward compatibility
    const result = await this.saveOrUpdateCharacterWithChangeDetection(apiCharacter);
    return result.character;
  }

  private async saveCharacterFromApi(apiCharacter: any): Promise<CharacterModel> {
    return this.saveOrUpdateCharacter(apiCharacter);
  }

  private mapToGraphQLType(character: CharacterModel): GraphQLCharacter {
    // Handle case where external_id might be undefined or null
    const externalId = character.external_id;
    if (externalId === undefined || externalId === null) {
      // Fallback to character.id if external_id is not available
      // This can happen if the character was created differently
      const fallbackId = character.id ? character.id.toString() : 'unknown';
      console.warn(`Character ${character.name} has undefined external_id, using fallback: ${fallbackId}`);
    }
    
    // Create plain location objects if they exist
    const origin = character.origin_name && character.origin_name !== 'unknown' 
      ? {
          name: character.origin_name,
          url: character.origin_url
        }
      : null;
    
    const location = character.location_name && character.location_name !== 'unknown'
      ? {
          name: character.location_name,
          url: character.location_url
        }
      : null;
    
    // Create a proper Character instance
    const graphqlCharacter = new GraphQLCharacter();
    graphqlCharacter.id = externalId ? externalId.toString() : (character.id ? character.id.toString() : 'unknown');
    graphqlCharacter.name = character.name;
    graphqlCharacter.status = character.status;
    graphqlCharacter.species = character.species;
    graphqlCharacter.type = character.type ?? null;
    graphqlCharacter.gender = character.gender;
    graphqlCharacter.origin = origin as any; // Type assertion needed for plain object
    graphqlCharacter.location = location as any; // Type assertion needed for plain object
    graphqlCharacter.image = character.image;
    graphqlCharacter.episode = character.episode;
    graphqlCharacter.url = character.url;
    graphqlCharacter.created = character.created ? character.created.toISOString() : new Date().toISOString();
    
    return graphqlCharacter;
  }

  async getCharacterStats(): Promise<{
    total: number;
    byStatus: Record<string, number>;
    bySpecies: Record<string, number>;
    byGender: Record<string, number>;
  }> {
    const cacheKey = 'character:stats';
    
    const cachedStats = await this.cacheService.get(cacheKey);
    if (cachedStats) {
      return JSON.parse(cachedStats);
    }

    try {
      // Ensure model is initialized before use
      await CharacterModel.ensureInitialized();
      
      const total = await CharacterModel.count();
      
      const statusStats = await CharacterModel.findAll({
        attributes: ['status', [CharacterModel.sequelize!.fn('COUNT', CharacterModel.sequelize!.col('status')), 'count']],
        group: ['status']
      });

      const speciesStats = await CharacterModel.findAll({
        attributes: ['species', [CharacterModel.sequelize!.fn('COUNT', CharacterModel.sequelize!.col('species')), 'count']],
        group: ['species']
      });

      const genderStats = await CharacterModel.findAll({
        attributes: ['gender', [CharacterModel.sequelize!.fn('COUNT', CharacterModel.sequelize!.col('gender')), 'count']],
        group: ['gender']
      });

      const stats = {
        total,
        byStatus: statusStats.reduce((acc: Record<string, number>, stat: any) => {
          acc[stat.status] = parseInt(stat.get('count'));
          return acc;
        }, {}),
        bySpecies: speciesStats.reduce((acc: Record<string, number>, stat: any) => {
          acc[stat.species] = parseInt(stat.get('count'));
          return acc;
        }, {}),
        byGender: genderStats.reduce((acc: Record<string, number>, stat: any) => {
          acc[stat.gender] = parseInt(stat.get('count'));
          return acc;
        }, {})
      };

      // Cache stats for 1 hour
      await this.cacheService.set(cacheKey, JSON.stringify(stats), 3600);
      
      return stats;
    } catch (error) {
      logger.error('Error getting character stats:', error);
      throw new Error('Failed to get character stats');
    }
  }
}