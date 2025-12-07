import { Query, Resolver, Arg, Args, FieldResolver, Root } from 'type-graphql';
import { Character as CharacterModel } from '../../database/models/Character';
import { Character, CharacterResponse, CharacterFilterInput, Location } from '../schema/types';
import { CharacterService } from '../../services/character.service';
import { logger } from '../../utils/logger';

@Resolver(Character)
export class CharacterResolver {
  private characterService: CharacterService;

  constructor() {
    this.characterService = new CharacterService();
  }

  @Query(() => CharacterResponse)
  async characters(
    @Args() filters: CharacterFilterInput
  ): Promise<CharacterResponse> {
    try {
      logger.info('Executing characters query', { filters });
      
      const result = await this.characterService.searchCharacters(filters);
      
      logger.info('Characters query completed', { 
        count: result.characters.length,
        total: result.total,
        page: result.page 
      });
      
      return result;
    } catch (error) {
      logger.error('Error in characters query:', error);
      throw error;
    }
  }

  @Query(() => Character, { nullable: true })
  async character(
    @Arg('id') id: string
  ): Promise<Character | null> {
    try {
      logger.info('Fetching character by ID', { id });
      
      const character = await this.characterService.getCharacterById(id);
      
      if (!character) {
        logger.warn('Character not found', { id });
        return null;
      }
      
      logger.info('Character found', { id, name: character.name });
      return character;
    } catch (error) {
      logger.error('Error fetching character by ID:', error);
      throw error;
    }
  }

  @FieldResolver(() => String)
  created(@Root() character: CharacterModel): string {
    return character.created.toISOString();
  }

  @FieldResolver(() => Location, { nullable: true })
  async origin(@Root() character: CharacterModel) {
    if (!character.origin_name || character.origin_name === 'unknown') {
      return null;
    }
    
    return {
      name: character.origin_name,
      url: character.origin_url
    };
  }

  @FieldResolver(() => Location, { nullable: true })
  async location(@Root() character: CharacterModel) {
    if (!character.location_name || character.location_name === 'unknown') {
      return null;
    }
    
    return {
      name: character.location_name,
      url: character.location_url
    };
  }
}