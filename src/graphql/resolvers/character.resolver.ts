import { Query, Resolver, Arg } from 'type-graphql';
import { Character } from '../types/character.type';
import { CharactersResponse } from '../types/response.type';
import { CharacterFilterInput } from '../types/input.type';
import { CharacterService } from '../../services/character.service';
import { logger } from '../../utils/logger';
import { Service } from 'typedi';

@Service()
@Resolver(() => Character)
export class CharacterResolver {
  private characterService: CharacterService;

  constructor() {
    this.characterService = new CharacterService();
  }

  @Query(() => Character, { 
    nullable: true,
    description: 'Get a single character by ID'
  })
  async character(@Arg('id') id: string): Promise<Character | null> {
    try {
      logger.info(`Fetching character with ID: ${id}`);
      const character = await this.characterService.getCharacterById(id);
      
      if (!character) {
        logger.warn(`Character not found with ID: ${id}`);
        return null;
      }

      logger.info(`Successfully fetched character: ${character.name}`);
      return character;
    } catch (error) {
      logger.error(`Error fetching character with ID ${id}:`, error);
      throw new Error(`Failed to fetch character: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  @Query(() => CharactersResponse, {
    description: 'Search for characters with optional filters and pagination'
  })
  async characters(
    @Arg('filters', () => CharacterFilterInput, { nullable: true }) 
    filters?: CharacterFilterInput
  ): Promise<CharactersResponse> {
    try {
      logger.info('Searching characters with filters:', filters || 'No filters');
      
      const result = await this.characterService.searchCharacters(filters || {});
      
      logger.info(`Found ${result.characters.length} characters out of ${result.total} total`);
      return result;
    } catch (error) {
      logger.error('Error searching characters:', error);
      throw new Error(`Failed to search characters: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}