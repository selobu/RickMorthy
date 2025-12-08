"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.characterModelToGraphQL = characterModelToGraphQL;
function characterModelToGraphQL(character) {
    return {
        id: character.external_id.toString(),
        name: character.name,
        status: character.status,
        species: character.species,
        type: character.type,
        gender: character.gender,
        origin: character.origin_name ? {
            name: character.origin_name,
            url: character.origin_url
        } : null,
        location: character.location_name ? {
            name: character.location_name,
            url: character.location_url
        } : null,
        image: character.image,
        episode: character.episode,
        url: character.url,
        created: character.created.toISOString()
    };
}
//# sourceMappingURL=types.js.map