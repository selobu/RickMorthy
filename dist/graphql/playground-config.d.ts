export declare const playgroundConfig: {
    settings: {
        'editor.theme': string;
        'editor.cursorShape': string;
        'editor.reuseHeaders': boolean;
        'tracing.hideTracingResponse': boolean;
        'queryPlan.hideQueryPlanResponse': boolean;
        'editor.fontSize': number;
        'editor.fontFamily': string;
        'request.credentials': string;
    };
    tabs: {
        endpoint: string;
        name: string;
        query: string;
        variables: string;
        responses: never[];
    }[];
};
export declare const exampleQueries: {
    searchCharacters: string;
    getCharacter: string;
    paginatedSearch: string;
};
export declare const filterOptions: {
    status: string[];
    gender: string[];
    species: string[];
    pagination: {
        defaultPage: number;
        defaultLimit: number;
        maxLimit: number;
    };
};
//# sourceMappingURL=playground-config.d.ts.map