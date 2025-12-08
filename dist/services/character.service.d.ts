import { Character as CharacterModel } from '../database/models/Character';
import { Character as GraphQLCharacter, CharacterResponse, CharacterFilterInput } from '../graphql/schema/types';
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
export declare class CharacterService {
    private apiService;
    private cacheService;
    constructor();
    searchCharacters(filters: CharacterFilterInput): Promise<CharacterResponse>;
    getCharacterById(id: string): Promise<GraphQLCharacter | null>;
    syncCharactersFromApi(): Promise<SyncStats>;
    private saveOrUpdateCharacterWithChangeDetection;
    private saveOrUpdateCharacter;
    private saveCharacterFromApi;
    private mapToGraphQLType;
    getCharacterStats(): Promise<{
        total: number;
        byStatus: Record<string, number>;
        bySpecies: Record<string, number>;
        byGender: Record<string, number>;
    }>;
}
//# sourceMappingURL=character.service.d.ts.map