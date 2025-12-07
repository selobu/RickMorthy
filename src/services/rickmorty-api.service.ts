import axios, { AxiosInstance } from 'axios';
import { logger } from '../utils/logger';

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

export class RickMortyApiService {
  private client: AxiosInstance;
  private baseUrl: string;

  constructor() {
    this.baseUrl = 'https://rickandmortyapi.com/api';
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });

    // Add request interceptor for logging
    this.client.interceptors.request.use(
      (config) => {
        logger.debug('Making API request', { 
          url: config.url,
          method: config.method 
        });
        return config;
      },
      (error) => {
        logger.error('API request error:', error);
        return Promise.reject(error);
      }
    );

    // Add response interceptor for logging
    this.client.interceptors.response.use(
      (response) => {
        logger.debug('API response received', { 
          url: response.config.url,
          status: response.status 
        });
        return response;
      },
      (error) => {
        logger.error('API response error:', {
          url: error.config?.url,
          status: error.response?.status,
          message: error.message
        });
        return Promise.reject(error);
      }
    );
  }

  async fetchCharacters(page: number = 1): Promise<ApiResponse> {
    try {
      const response = await this.client.get<ApiResponse>('/character', {
        params: { page }
      });

      return response.data;
    } catch (error: any) {
      logger.error('Error fetching characters from API:', error);
      
      if (error.response?.status === 404) {
        // Return empty response for non-existent pages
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

  async fetchCharacterById(id: number): Promise<ApiCharacter | null> {
    try {
      const response = await this.client.get<ApiCharacter>(`/character/${id}`);
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 404) {
        logger.warn('Character not found in external API', { id });
        return null;
      }
      
      logger.error('Error fetching character by ID from API:', error);
      throw new Error(`Failed to fetch character ${id}: ${error.message}`);
    }
  }

  async searchCharacters(filters: {
    name?: string;
    status?: string;
    species?: string;
    type?: string;
    gender?: string;
    page?: number;
  }): Promise<ApiResponse> {
    try {
      const response = await this.client.get<ApiResponse>('/character', {
        params: filters
      });

      return response.data;
    } catch (error: any) {
      logger.error('Error searching characters in API:', error);
      
      if (error.response?.status === 404) {
        // Return empty response for no results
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

  async fetchMultipleCharacters(ids: number[]): Promise<ApiCharacter[]> {
    try {
      if (ids.length === 0) {
        return [];
      }

      if (ids.length === 1) {
        const character = await this.fetchCharacterById(ids[0]);
        return character ? [character] : [];
      }

      const response = await this.client.get<ApiCharacter[] | ApiCharacter>(`/character/${ids.join(',')}`);
      
      // The API returns an array for multiple IDs, but a single object for one ID
      const data = response.data;
      return Array.isArray(data) ? data : [data];
    } catch (error: any) {
      logger.error('Error fetching multiple characters from API:', error);
      
      if (error.response?.status === 404) {
        return [];
      }
      
      throw new Error(`Failed to fetch multiple characters: ${error.message}`);
    }
  }

  async getApiInfo(): Promise<{
    characterCount: number;
    episodeCount: number;
    locationCount: number;
  }> {
    try {
      const response = await this.client.get('/character');
      
      return {
        characterCount: response.data.info?.count || 0,
        episodeCount: 0, // Would need separate endpoint call
        locationCount: 0  // Would need separate endpoint call
      };
    } catch (error: any) {
      logger.error('Error fetching API info:', error);
      throw new Error(`Failed to get API info: ${error.message}`);
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.client.get('/character', { timeout: 5000 });
      return true;
    } catch (error) {
      logger.error('API connection test failed:', error);
      return false;
    }
  }

  async getAvailableFilters(): Promise<{
    status: string[];
    species: string[];
    gender: string[];
  }> {
    // These are known values from the Rick and Morty API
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