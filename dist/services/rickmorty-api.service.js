"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RickMortyApiService = void 0;
const axios_1 = __importDefault(require("axios"));
const logger_1 = require("../utils/logger");
class RickMortyApiService {
    client;
    baseUrl;
    constructor() {
        this.baseUrl = 'https://rickandmortyapi.com/api';
        this.client = axios_1.default.create({
            baseURL: this.baseUrl,
            timeout: 10000,
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            }
        });
        this.client.interceptors.request.use((config) => {
            logger_1.logger.debug('Making API request', {
                url: config.url,
                method: config.method
            });
            return config;
        }, (error) => {
            logger_1.logger.error('API request error:', error);
            return Promise.reject(error);
        });
        this.client.interceptors.response.use((response) => {
            logger_1.logger.debug('API response received', {
                url: response.config.url,
                status: response.status
            });
            return response;
        }, (error) => {
            logger_1.logger.error('API response error:', {
                url: error.config?.url,
                status: error.response?.status,
                message: error.message
            });
            return Promise.reject(error);
        });
    }
    async fetchCharacters(page = 1) {
        try {
            const response = await this.client.get('/character', {
                params: { page }
            });
            return response.data;
        }
        catch (error) {
            logger_1.logger.error('Error fetching characters from API:', error);
            if (error.response?.status === 404) {
                return {
                    info: {
                        count: 0,
                        pages: 0,
                        next: null,
                        prev: null
                    },
                    results: []
                };
            }
            throw new Error(`Failed to fetch characters: ${error.message}`);
        }
    }
    async fetchCharacterById(id) {
        try {
            const response = await this.client.get(`/character/${id}`);
            return response.data;
        }
        catch (error) {
            if (error.response?.status === 404) {
                logger_1.logger.warn('Character not found in external API', { id });
                return null;
            }
            logger_1.logger.error('Error fetching character by ID from API:', error);
            throw new Error(`Failed to fetch character ${id}: ${error.message}`);
        }
    }
    async searchCharacters(filters) {
        try {
            const response = await this.client.get('/character', {
                params: filters
            });
            return response.data;
        }
        catch (error) {
            logger_1.logger.error('Error searching characters in API:', error);
            if (error.response?.status === 404) {
                return {
                    info: {
                        count: 0,
                        pages: 0,
                        next: null,
                        prev: null
                    },
                    results: []
                };
            }
            throw new Error(`Failed to search characters: ${error.message}`);
        }
    }
    async fetchMultipleCharacters(ids) {
        try {
            if (ids.length === 0) {
                return [];
            }
            if (ids.length === 1) {
                const character = await this.fetchCharacterById(ids[0]);
                return character ? [character] : [];
            }
            const response = await this.client.get(`/character/${ids.join(',')}`);
            const data = response.data;
            return Array.isArray(data) ? data : [data];
        }
        catch (error) {
            logger_1.logger.error('Error fetching multiple characters from API:', error);
            if (error.response?.status === 404) {
                return [];
            }
            throw new Error(`Failed to fetch multiple characters: ${error.message}`);
        }
    }
    async getApiInfo() {
        try {
            const response = await this.client.get('/character');
            return {
                characterCount: response.data.info?.count || 0,
                episodeCount: 0,
                locationCount: 0
            };
        }
        catch (error) {
            logger_1.logger.error('Error fetching API info:', error);
            throw new Error(`Failed to get API info: ${error.message}`);
        }
    }
    async testConnection() {
        try {
            await this.client.get('/character', { timeout: 5000 });
            return true;
        }
        catch (error) {
            logger_1.logger.error('API connection test failed:', error);
            return false;
        }
    }
    async getAvailableFilters() {
        return {
            status: ['Alive', 'Dead', 'unknown'],
            species: [
                'Human',
                'Alien',
                'Humanoid',
                'Poopybutthole',
                'Mythological Creature',
                'Animal',
                'Robot',
                'Cronenberg',
                'Disease',
                'unknown'
            ],
            gender: ['Male', 'Female', 'Genderless', 'unknown']
        };
    }
}
exports.RickMortyApiService = RickMortyApiService;
//# sourceMappingURL=rickmorty-api.service.js.map