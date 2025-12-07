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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CharacterResolver = void 0;
const type_graphql_1 = require("type-graphql");
const Character_1 = require("../../database/models/Character");
const types_1 = require("../schema/types");
const character_service_1 = require("../../services/character.service");
const logger_1 = require("../../utils/logger");
let CharacterResolver = class CharacterResolver {
    characterService;
    constructor() {
        this.characterService = new character_service_1.CharacterService();
    }
    async characters(filters) {
        try {
            logger_1.logger.info('Executing characters query', { filters });
            const result = await this.characterService.searchCharacters(filters);
            logger_1.logger.info('Characters query completed', {
                count: result.characters.length,
                total: result.total,
                page: result.page
            });
            return result;
        }
        catch (error) {
            logger_1.logger.error('Error in characters query:', error);
            throw error;
        }
    }
    async character(id) {
        try {
            logger_1.logger.info('Fetching character by ID', { id });
            const character = await this.characterService.getCharacterById(id);
            if (!character) {
                logger_1.logger.warn('Character not found', { id });
                return null;
            }
            logger_1.logger.info('Character found', { id, name: character.name });
            return character;
        }
        catch (error) {
            logger_1.logger.error('Error fetching character by ID:', error);
            throw error;
        }
    }
    created(character) {
        return character.created.toISOString();
    }
    async origin(character) {
        if (!character.origin_name || character.origin_name === 'unknown') {
            return null;
        }
        return {
            name: character.origin_name,
            url: character.origin_url
        };
    }
    async location(character) {
        if (!character.location_name || character.location_name === 'unknown') {
            return null;
        }
        return {
            name: character.location_name,
            url: character.location_url
        };
    }
};
exports.CharacterResolver = CharacterResolver;
__decorate([
    (0, type_graphql_1.Query)(() => types_1.CharacterResponse),
    __param(0, (0, type_graphql_1.Args)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [types_1.CharacterFilterInput]),
    __metadata("design:returntype", Promise)
], CharacterResolver.prototype, "characters", null);
__decorate([
    (0, type_graphql_1.Query)(() => types_1.Character, { nullable: true }),
    __param(0, (0, type_graphql_1.Arg)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CharacterResolver.prototype, "character", null);
__decorate([
    (0, type_graphql_1.FieldResolver)(() => String),
    __param(0, (0, type_graphql_1.Root)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Character_1.Character]),
    __metadata("design:returntype", String)
], CharacterResolver.prototype, "created", null);
__decorate([
    (0, type_graphql_1.FieldResolver)(() => types_1.Location, { nullable: true }),
    __param(0, (0, type_graphql_1.Root)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Character_1.Character]),
    __metadata("design:returntype", Promise)
], CharacterResolver.prototype, "origin", null);
__decorate([
    (0, type_graphql_1.FieldResolver)(() => types_1.Location, { nullable: true }),
    __param(0, (0, type_graphql_1.Root)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Character_1.Character]),
    __metadata("design:returntype", Promise)
], CharacterResolver.prototype, "location", null);
exports.CharacterResolver = CharacterResolver = __decorate([
    (0, type_graphql_1.Resolver)(types_1.Character),
    __metadata("design:paramtypes", [])
], CharacterResolver);
//# sourceMappingURL=character.js.map