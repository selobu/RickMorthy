"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.characterModelToGraphQL = characterModelToGraphQL;
__exportStar(require("../generated/types"), exports);
function characterModelToGraphQL(character) {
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
//# sourceMappingURL=types.js.map