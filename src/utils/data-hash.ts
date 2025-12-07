/**
 * Data hashing utility for change detection
 * Creates consistent hashes of character data to detect changes
 */

import { createHash } from 'crypto';
import { logger } from './logger';

export interface CharacterData {
  name: string;
  status: string;
  species: string;
  type: string | null;
  gender: string;
  origin_name: string;
  origin_url: string;
  location_name: string;
  location_url: string;
  image: string;
  episode: string[];
  url: string;
  created: Date;
  external_id: number;
}

export class DataHasher {
  /**
   * Create a hash from character data
   * The hash should be consistent for the same data
   */
  static createCharacterHash(characterData: CharacterData): string {
    try {
      // Create a normalized object with consistent property order
      const normalizedData = {
        name: characterData.name,
        status: characterData.status,
        species: characterData.species,
        type: characterData.type || '',
        gender: characterData.gender,
        origin_name: characterData.origin_name,
        origin_url: characterData.origin_url,
        location_name: characterData.location_name,
        location_url: characterData.location_url,
        image: characterData.image,
        episode: characterData.episode.sort(), // Sort episodes for consistency
        url: characterData.url,
        created: characterData.created.toISOString(),
        external_id: characterData.external_id
      };

      // Convert to JSON string with sorted keys
      const jsonString = JSON.stringify(normalizedData, Object.keys(normalizedData).sort());
      
      // Create SHA-256 hash
      return createHash('sha256').update(jsonString).digest('hex');
    } catch (error) {
      logger.error('Error creating character hash:', error);
      throw new Error('Failed to create character hash');
    }
  }

  /**
   * Compare two hashes to check if data has changed
   */
  static hasDataChanged(oldHash: string | null, newHash: string): boolean {
    // If no old hash exists, consider it changed (new data)
    if (!oldHash) {
      return true;
    }
    
    return oldHash !== newHash;
  }

  /**
   * Extract character data from API response for hashing
   */
  static extractCharacterDataFromApi(apiCharacter: any): CharacterData {
    return {
      external_id: apiCharacter.id,
      name: apiCharacter.name,
      status: apiCharacter.status,
      species: apiCharacter.species,
      type: apiCharacter.type || '',
      gender: apiCharacter.gender,
      origin_name: apiCharacter.origin?.name || 'unknown',
      origin_url: apiCharacter.origin?.url || '',
      location_name: apiCharacter.location?.name || 'unknown',
      location_url: apiCharacter.location?.url || '',
      image: apiCharacter.image,
      episode: apiCharacter.episode || [],
      url: apiCharacter.url,
      created: new Date(apiCharacter.created)
    };
  }

  /**
   * Extract character data from database model for hashing
   */
  static extractCharacterDataFromModel(model: any): CharacterData {
    return {
      external_id: model.external_id,
      name: model.name,
      status: model.status,
      species: model.species,
      type: model.type || '',
      gender: model.gender,
      origin_name: model.origin_name,
      origin_url: model.origin_url,
      location_name: model.location_name,
      location_url: model.location_url,
      image: model.image,
      episode: model.episode || [],
      url: model.url,
      created: model.created
    };
  }
}