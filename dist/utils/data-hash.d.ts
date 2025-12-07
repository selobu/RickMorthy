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
export declare class DataHasher {
    static createCharacterHash(characterData: CharacterData): string;
    static hasDataChanged(oldHash: string | null, newHash: string): boolean;
    static extractCharacterDataFromApi(apiCharacter: any): CharacterData;
    static extractCharacterDataFromModel(model: any): CharacterData;
}
//# sourceMappingURL=data-hash.d.ts.map