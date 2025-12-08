import { Character } from '../types/character.type';
import { CharactersResponse } from '../types/response.type';
import { CharacterFilterInput } from '../types/input.type';
export declare class CharacterResolver {
    private characterService;
    constructor();
    character(id: string): Promise<Character | null>;
    characters(filters?: CharacterFilterInput): Promise<CharactersResponse>;
}
//# sourceMappingURL=character.resolver.d.ts.map