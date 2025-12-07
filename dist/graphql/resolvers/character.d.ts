import { Character as CharacterModel } from '../../database/models/Character';
import { Character, CharacterResponse, CharacterFilterInput } from '../schema/types';
export declare class CharacterResolver {
    private characterService;
    constructor();
    characters(filters: CharacterFilterInput): Promise<CharacterResponse>;
    character(id: string): Promise<Character | null>;
    created(character: CharacterModel): string;
    origin(character: CharacterModel): Promise<{
        name: string;
        url: string;
    } | null>;
    location(character: CharacterModel): Promise<{
        name: string;
        url: string;
    } | null>;
}
//# sourceMappingURL=character.d.ts.map