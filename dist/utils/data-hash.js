"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DataHasher = void 0;
const crypto_1 = require("crypto");
const logger_1 = require("./logger");
class DataHasher {
    static createCharacterHash(characterData) {
        try {
            const normalizedData = {
                name: characterData.name,
                status: characterData.status,
                species: characterData.species,
                type: characterData.type || '',
                gender: characterData.gender,
                origin_name: characterData.origin_name,
                origin_url: characterData.origin_url,
                location_name: characterData.location_name,
                location_url: characterData.location_url,
                image: characterData.image,
                episode: characterData.episode.sort(),
                url: characterData.url,
                created: characterData.created.toISOString(),
                external_id: characterData.external_id
            };
            const jsonString = JSON.stringify(normalizedData, Object.keys(normalizedData).sort());
            return (0, crypto_1.createHash)('sha256').update(jsonString).digest('hex');
        }
        catch (error) {
            logger_1.logger.error('Error creating character hash:', error);
            throw new Error('Failed to create character hash');
        }
    }
    static hasDataChanged(oldHash, newHash) {
        if (!oldHash) {
            return true;
        }
        return oldHash !== newHash;
    }
    static extractCharacterDataFromApi(apiCharacter) {
        return {
            external_id: apiCharacter.id,
            name: apiCharacter.name,
            status: apiCharacter.status,
            species: apiCharacter.species,
            type: apiCharacter.type || '',
            gender: apiCharacter.gender,
            origin_name: apiCharacter.origin?.name || 'unknown',
            origin_url: apiCharacter.origin?.url || '',
            location_name: apiCharacter.location?.name || 'unknown',
            location_url: apiCharacter.location?.url || '',
            image: apiCharacter.image,
            episode: apiCharacter.episode || [],
            url: apiCharacter.url,
            created: new Date(apiCharacter.created)
        };
    }
    static extractCharacterDataFromModel(model) {
        return {
            external_id: model.external_id,
            name: model.name,
            status: model.status,
            species: model.species,
            type: model.type || '',
            gender: model.gender,
            origin_name: model.origin_name,
            origin_url: model.origin_url,
            location_name: model.location_name,
            location_url: model.location_url,
            image: model.image,
            episode: model.episode || [],
            url: model.url,
            created: model.created
        };
    }
}
exports.DataHasher = DataHasher;
//# sourceMappingURL=data-hash.js.map