"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CharacterService = void 0;
const Character_1 = require("../database/models/Character");
const rickmorty_api_service_1 = require("./rickmorty-api.service");
const redis_1 = require("../cache/redis");
const logger_1 = require("../utils/logger");
const data_hash_1 = require("../utils/data-hash");
const sequelize_1 = require("sequelize");
const decorators_1 = require("../decorators");
class CharacterService {
    apiService;
    cacheService;
    constructor() {
        this.apiService = new rickmorty_api_service_1.RickMortyApiService();
        this.cacheService = new redis_1.CacheService();
    }
    async searchCharacters(filters) {
        const { name, status, species, type, gender, page, limit } = filters;
        const cacheKey = `characters:${JSON.stringify(filters)}`;
        const cachedResult = await this.cacheService.get(cacheKey);
        if (cachedResult) {
            logger_1.logger.debug('Cache hit for characters search', { cacheKey });
            return JSON.parse(cachedResult);
        }
        logger_1.logger.debug('Cache miss for characters search, querying database', { filters });
        const where = {};
        if (name) {
            where.name = { [sequelize_1.Op.iLike]: `%${name}%` };
        }
        if (status && status !== 'any') {
            where.status = status;
        }
        if (species && species !== 'any') {
            where.species = species;
        }
        if (type && type !== 'any') {
            where.type = type;
        }
        if (gender && gender !== 'any') {
            where.gender = gender;
        }
        const pageNumber = page ?? 1;
        const limitNumber = limit ?? 20;
        const offset = (pageNumber - 1) * limitNumber;
        try {
            await Character_1.Character.ensureInitialized();
            const { count, rows } = await Character_1.Character.findAndCountAll({
                where,
                limit: limitNumber,
                offset,
                order: [['name', 'ASC']]
            });
            const characters = rows.map(this.mapToGraphQLType);
            const result = {
                characters,
                total: count,
                page: pageNumber,
                totalPages: Math.ceil(count / limitNumber),
                hasNextPage: pageNumber * limitNumber < count,
                hasPreviousPage: pageNumber > 1
            };
            await this.cacheService.set(cacheKey, JSON.stringify(result), 300);
            return result;
        }
        catch (error) {
            logger_1.logger.error('Error searching characters:', error);
            throw new Error('Failed to search characters');
        }
    }
    async getCharacterById(id) {
        const cacheKey = `character:${id}`;
        const cachedCharacter = await this.cacheService.get(cacheKey);
        if (cachedCharacter) {
            logger_1.logger.debug('Cache hit for character', { id });
            return JSON.parse(cachedCharacter);
        }
        logger_1.logger.debug('Cache miss for character, querying database', { id });
        try {
            await Character_1.Character.ensureInitialized();
            const character = await Character_1.Character.findByPk(id);
            if (!character) {
                logger_1.logger.info('Character not found in database, trying external API', { id });
                const externalCharacter = await this.apiService.fetchCharacterById(parseInt(id));
                if (externalCharacter) {
                    const savedCharacter = await this.saveCharacterFromApi(externalCharacter);
                    const result = this.mapToGraphQLType(savedCharacter);
                    await this.cacheService.set(cacheKey, JSON.stringify(result), 600);
                    return result;
                }
                return null;
            }
            const result = this.mapToGraphQLType(character);
            await this.cacheService.set(cacheKey, JSON.stringify(result), 600);
            return result;
        }
        catch (error) {
            logger_1.logger.error('Error getting character by ID:', error);
            throw new Error('Failed to get character');
        }
    }
    async syncCharactersFromApi() {
        logger_1.logger.info('Starting character sync from external API');
        try {
            let page = 1;
            let hasMore = true;
            const stats = {
                totalProcessed: 0,
                created: 0,
                updated: 0,
                unchanged: 0,
                failed: 0,
                startTime: new Date(),
                endTime: null
            };
            while (hasMore) {
                const apiResponse = await this.apiService.fetchCharacters(page);
                if (!apiResponse || !apiResponse.results || apiResponse.results.length === 0) {
                    hasMore = false;
                    break;
                }
                logger_1.logger.info(`Processing page ${page} with ${apiResponse.results.length} characters`);
                for (const apiCharacter of apiResponse.results) {
                    try {
                        const result = await this.saveOrUpdateCharacterWithChangeDetection(apiCharacter);
                        stats.totalProcessed++;
                        if (result.created) {
                            stats.created++;
                        }
                        else if (result.updated) {
                            stats.updated++;
                        }
                        else {
                            stats.unchanged++;
                        }
                        logger_1.logger.debug(`Processed character ${apiCharacter.id}: ${result.status}`, {
                            characterId: apiCharacter.id,
                            status: result.status
                        });
                    }
                    catch (error) {
                        stats.failed++;
                        logger_1.logger.error(`Failed to process character ${apiCharacter.id}:`, error);
                    }
                }
                logger_1.logger.info(`Completed page ${page}`, {
                    page,
                    processed: stats.totalProcessed,
                    created: stats.created,
                    updated: stats.updated,
                    unchanged: stats.unchanged,
                    failed: stats.failed
                });
                if (apiResponse.info && apiResponse.info.next) {
                    page++;
                }
                else {
                    hasMore = false;
                }
            }
            stats.endTime = new Date();
            const duration = stats.endTime.getTime() - stats.startTime.getTime();
            logger_1.logger.info(`Character sync completed`, {
                duration: `${duration}ms`,
                ...stats,
                durationMs: duration
            });
            await this.cacheService.set('system:sync:stats:latest', JSON.stringify(stats), 3600);
            await this.cacheService.set('system:last-sync', stats.endTime.toISOString(), 0);
            return stats;
        }
        catch (error) {
            logger_1.logger.error('Error syncing characters from API:', error);
            throw new Error('Failed to sync characters from API');
        }
    }
    async saveOrUpdateCharacterWithChangeDetection(apiCharacter) {
        try {
            await Character_1.Character.ensureInitialized();
            const characterData = data_hash_1.DataHasher.extractCharacterDataFromApi(apiCharacter);
            const newDataHash = data_hash_1.DataHasher.createCharacterHash(characterData);
            const existingCharacter = await Character_1.Character.findOne({
                where: { external_id: apiCharacter.id }
            });
            if (!existingCharacter) {
                const character = await Character_1.Character.create({
                    ...characterData,
                    last_sync_at: new Date(),
                    sync_version: 1,
                    data_hash: newDataHash
                });
                await this.cacheService.delete(`character:${character.id}`);
                return {
                    created: true,
                    updated: false,
                    unchanged: false,
                    status: 'created',
                    character
                };
            }
            const hasChanged = data_hash_1.DataHasher.hasDataChanged(existingCharacter.data_hash, newDataHash);
            if (!hasChanged) {
                await existingCharacter.update({
                    last_sync_at: new Date()
                });
                return {
                    created: false,
                    updated: false,
                    unchanged: true,
                    status: 'unchanged',
                    character: existingCharacter
                };
            }
            await existingCharacter.update({
                ...characterData,
                last_sync_at: new Date(),
                sync_version: existingCharacter.sync_version + 1,
                data_hash: newDataHash
            });
            await this.cacheService.delete(`character:${existingCharacter.id}`);
            return {
                created: false,
                updated: true,
                unchanged: false,
                status: 'updated',
                character: existingCharacter
            };
        }
        catch (error) {
            logger_1.logger.error('Error saving/updating character with change detection:', error, { characterId: apiCharacter.id });
            throw error;
        }
    }
    async saveOrUpdateCharacter(apiCharacter) {
        const result = await this.saveOrUpdateCharacterWithChangeDetection(apiCharacter);
        return result.character;
    }
    async saveCharacterFromApi(apiCharacter) {
        return this.saveOrUpdateCharacter(apiCharacter);
    }
    mapToGraphQLType(character) {
        return {
            id: character.external_id.toString(),
            name: character.name,
            status: character.status,
            species: character.species,
            type: character.type ?? undefined,
            gender: character.gender,
            origin: character.origin_name && character.origin_name !== 'unknown'
                ? { name: character.origin_name, url: character.origin_url }
                : null,
            location: character.location_name && character.location_name !== 'unknown'
                ? { name: character.location_name, url: character.location_url }
                : null,
            image: character.image,
            episode: character.episode,
            url: character.url,
            created: character.created.toISOString()
        };
    }
    async getCharacterStats() {
        const cacheKey = 'character:stats';
        const cachedStats = await this.cacheService.get(cacheKey);
        if (cachedStats) {
            return JSON.parse(cachedStats);
        }
        try {
            await Character_1.Character.ensureInitialized();
            const total = await Character_1.Character.count();
            const statusStats = await Character_1.Character.findAll({
                attributes: ['status', [Character_1.Character.sequelize.fn('COUNT', Character_1.Character.sequelize.col('status')), 'count']],
                group: ['status']
            });
            const speciesStats = await Character_1.Character.findAll({
                attributes: ['species', [Character_1.Character.sequelize.fn('COUNT', Character_1.Character.sequelize.col('species')), 'count']],
                group: ['species']
            });
            const genderStats = await Character_1.Character.findAll({
                attributes: ['gender', [Character_1.Character.sequelize.fn('COUNT', Character_1.Character.sequelize.col('gender')), 'count']],
                group: ['gender']
            });
            const stats = {
                total,
                byStatus: statusStats.reduce((acc, stat) => {
                    acc[stat.status] = parseInt(stat.get('count'));
                    return acc;
                }, {}),
                bySpecies: speciesStats.reduce((acc, stat) => {
                    acc[stat.species] = parseInt(stat.get('count'));
                    return acc;
                }, {}),
                byGender: genderStats.reduce((acc, stat) => {
                    acc[stat.gender] = parseInt(stat.get('count'));
                    return acc;
                }, {})
            };
            await this.cacheService.set(cacheKey, JSON.stringify(stats), 3600);
            return stats;
        }
        catch (error) {
            logger_1.logger.error('Error getting character stats:', error);
            throw new Error('Failed to get character stats');
        }
    }
}
exports.CharacterService = CharacterService;
__decorate([
    (0, decorators_1.timing)('CharacterService.searchCharacters'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], CharacterService.prototype, "searchCharacters", null);
//# sourceMappingURL=character.service.js.map