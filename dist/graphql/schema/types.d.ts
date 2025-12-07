export declare class Location {
    name: string;
    url: string;
}
export declare class Character {
    id: string;
    external_id: string;
    name: string;
    status: string;
    species: string;
    type?: string;
    gender: string;
    origin?: Location | null;
    location?: Location | null;
    image: string;
    episode: string[];
    url: string;
    created: Date;
}
export declare class CharacterFilterInput {
    name?: string;
    status?: string;
    species?: string;
    type?: string;
    gender?: string;
    page?: number;
    limit?: number;
}
export declare class CharacterResponse {
    characters: Character[];
    total: number;
    page: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}
//# sourceMappingURL=types.d.ts.map