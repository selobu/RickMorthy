import { Character as CharacterModel } from '../../database/models/Character';
export * from '../generated/types';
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
export declare function characterModelToGraphQL(character: CharacterModel): Character;
//# sourceMappingURL=types.d.ts.map