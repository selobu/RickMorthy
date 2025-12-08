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
const character_type_1 = require("../types/character.type");
const response_type_1 = require("../types/response.type");
const input_type_1 = require("../types/input.type");
const character_service_1 = require("../../services/character.service");
const logger_1 = require("../../utils/logger");
const typedi_1 = require("typedi");
let CharacterResolver = class CharacterResolver {
    characterService;
    constructor() {
        this.characterService = new character_service_1.CharacterService();
    }
    async character(id) {
        try {
            logger_1.logger.info(`Fetching character with ID: ${id}`);
            const character = await this.characterService.getCharacterById(id);
            if (!character) {
                logger_1.logger.warn(`Character not found with ID: ${id}`);
                return null;
            }
            logger_1.logger.info(`Successfully fetched character: ${character.name}`);
            return character;
        }
        catch (error) {
            logger_1.logger.error(`Error fetching character with ID ${id}:`, error);
            throw new Error(`Failed to fetch character: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    async characters(filters) {
        try {
            logger_1.logger.info('Searching characters with filters:', filters || 'No filters');
            const result = await this.characterService.searchCharacters(filters || {});
            logger_1.logger.info(`Found ${result.characters.length} characters out of ${result.total} total`);
            return result;
        }
        catch (error) {
            logger_1.logger.error('Error searching characters:', error);
            throw new Error(`Failed to search characters: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
};
exports.CharacterResolver = CharacterResolver;
__decorate([
    (0, type_graphql_1.Query)(() => character_type_1.Character, {
        nullable: true,
        description: 'Get a single character by ID'
    }),
    __param(0, (0, type_graphql_1.Arg)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CharacterResolver.prototype, "character", null);
__decorate([
    (0, type_graphql_1.Query)(() => response_type_1.CharactersResponse, {
        description: 'Search for characters with optional filters and pagination'
    }),
    __param(0, (0, type_graphql_1.Arg)('filters', () => input_type_1.CharacterFilterInput, { nullable: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [input_type_1.CharacterFilterInput]),
    __metadata("design:returntype", Promise)
], CharacterResolver.prototype, "characters", null);
exports.CharacterResolver = CharacterResolver = __decorate([
    (0, typedi_1.Service)(),
    (0, type_graphql_1.Resolver)(() => character_type_1.Character),
    __metadata("design:paramtypes", [])
], CharacterResolver);
//# sourceMappingURL=character.resolver.js.map