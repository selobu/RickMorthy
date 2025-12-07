interface ApiCharacter {
    id: number;
    name: string;
    status: string;
    species: string;
    type: string;
    gender: string;
    origin: {
        name: string;
        url: string;
    };
    location: {
        name: string;
        url: string;
    };
    image: string;
    episode: string[];
    url: string;
    created: string;
}
interface ApiResponse {
    info: {
        count: number;
        pages: number;
        next: string | null;
        prev: string | null;
    };
    results: ApiCharacter[];
}
export declare class RickMortyApiService {
    private client;
    private baseUrl;
    constructor();
    fetchCharacters(page?: number): Promise<ApiResponse>;
    fetchCharacterById(id: number): Promise<ApiCharacter | null>;
    searchCharacters(filters: {
        name?: string;
        status?: string;
        species?: string;
        type?: string;
        gender?: string;
        page?: number;
    }): Promise<ApiResponse>;
    fetchMultipleCharacters(ids: number[]): Promise<ApiCharacter[]>;
    getApiInfo(): Promise<{
        characterCount: number;
        episodeCount: number;
        locationCount: number;
    }>;
    testConnection(): Promise<boolean>;
    getAvailableFilters(): Promise<{
        status: string[];
        species: string[];
        gender: string[];
    }>;
}
export {};
//# sourceMappingURL=rickmorty-api.service.d.ts.map