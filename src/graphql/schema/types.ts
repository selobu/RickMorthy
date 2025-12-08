import { Character as CharacterModel } from '../../database/models/Character';

// Re-export types from generated types
export * from '../generated/types';

// Extended types for internal use
// Note: We don't extend CharacterModel because it has different types (id: number vs id: string)
// Instead, we create a compatible interface for GraphQL
export interface Character {
  id: string;
  external_id: string;
  name: string;
  status: string;
  species: string;
  type?: string | null;
  gender: string;
  origin_name: string;
  origin_url: string;
  location_name: string;
  location_url: string;
  image: string;
  episode: string[];
  url: string;
  created: string;
  last_sync_at?: string | null;
  sync_version?: number;
  data_hash?: string | null;
  origin?: {
    name: string;
    url: string;
  } | null;
  location?: {
    name: string;
    url: string;
  } | null;
}

export interface CharacterResponse {
  characters: Character[];
  total: number;
  page: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface CharacterFilterInput {
  name?: string | null;
  status?: string | null;
  species?: string | null;
  type?: string | null;
  gender?: string | null;
  page?: number | null;
  limit?: number | null;
}

// Helper function to convert database model to GraphQL type
export function characterModelToGraphQL(character: CharacterModel): Character {
  return {
    id: character.id.toString(),
    external_id: character.external_id.toString(),
    name: character.name,
    status: character.status,
    species: character.species,
    type: character.type,
    gender: character.gender,
    origin_name: character.origin_name,
    origin_url: character.origin_url,
    location_name: character.location_name,
    location_url: character.location_url,
    image: character.image,
    episode: character.episode,
    url: character.url,
    created: character.created.toISOString(),
    last_sync_at: character.last_sync_at?.toISOString() || null,
    sync_version: character.sync_version,
    data_hash: character.data_hash,
    origin: character.origin_name && character.origin_name !== 'unknown' ? {
      name: character.origin_name,
      url: character.origin_url
    } : null,
    location: character.location_name && character.location_name !== 'unknown' ? {
      name: character.location_name,
      url: character.location_url
    } : null
  };
}