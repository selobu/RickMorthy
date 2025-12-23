import { DataTypes, Model, Optional } from 'sequelize';
import { getSequelizeInstance } from '../connection';

interface CharacterAttributes {
  id: number;
  name: string;
  status: string;
  species: string;
  type: string | null;
  gender: string;
  origin_name: string;
  origin_url: string;
  location_name: string;
  location_url: string;
  image: string;
  episode: string[];
  url: string;
  created: Date;
  external_id: number; // ID from Rick and Morty API
  last_sync_at: Date | null; // When this character was last synced from API
  sync_version: number; // Version number for change tracking
  data_hash: string | null; // Hash of character data for change detection
}

interface CharacterCreationAttributes extends Optional<CharacterAttributes, 'id'> {}

export class Character extends Model<CharacterAttributes, CharacterCreationAttributes> 
  implements CharacterAttributes {
  // Remove public class fields to avoid shadowing Sequelize getters/setters
  // These will be available through Model's getters/setters
  
  // Interface implementation - declare all properties from CharacterAttributes
  declare id: number;
  declare name: string;
  declare status: string;
  declare species: string;
  declare type: string | null;
  declare gender: string;
  declare origin_name: string;
  declare origin_url: string;
  declare location_name: string;
  declare location_url: string;
  declare image: string;
  declare episode: string[];
  declare url: string;
  declare created: Date;
  declare external_id: number;
  declare last_sync_at: Date | null;
  declare sync_version: number;
  declare data_hash: string | null;
  
  public readonly created_at!: Date;
  public readonly updated_at!: Date;
  
  // Lazy initialization flag
  private static initialized = false;
  
  // Lazy initialization method
  public static async initialize(): Promise<void> {
    if (!this.initialized) {
      const sequelize = getSequelizeInstance();
      this.init(
        {
          id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
          },
          external_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            unique: true,
          },
          name: {
            type: DataTypes.STRING,
            allowNull: false,
          },
          status: {
            type: DataTypes.STRING,
            allowNull: false,
            validate: {
              isIn: [['Alive', 'Dead', 'unknown']],
            },
          },
          species: {
            type: DataTypes.STRING,
            allowNull: false,
          },
          type: {
            type: DataTypes.STRING,
            allowNull: true,
          },
          gender: {
            type: DataTypes.STRING,
            allowNull: false,
            validate: {
              isIn: [['Male', 'Female', 'Genderless', 'unknown']],
            },
          },
          origin_name: {
            type: DataTypes.STRING,
            allowNull: false,
          },
          origin_url: {
            type: DataTypes.STRING,
            allowNull: false,
          },
          location_name: {
            type: DataTypes.STRING,
            allowNull: false,
          },
          location_url: {
            type: DataTypes.STRING,
            allowNull: false,
          },
          image: {
            type: DataTypes.STRING,
            allowNull: false,
          },
          episode: {
            type: DataTypes.ARRAY(DataTypes.STRING),
            allowNull: false,
            defaultValue: [],
          },
          url: {
            type: DataTypes.STRING,
            allowNull: false,
          },
          created: {
            type: DataTypes.DATE,
            allowNull: false,
          },
          last_sync_at: {
            type: DataTypes.DATE,
            allowNull: true,
            defaultValue: null,
          },
          sync_version: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 1,
          },
          data_hash: {
            type: DataTypes.STRING,
            allowNull: true,
            defaultValue: null,
          },
        },
        {
          sequelize,
          tableName: 'characters',
          timestamps: true,
          underscored: true,
          indexes: [
            {
              fields: ['external_id'],
              unique: true,
            },
            {
              fields: ['name'],
            },
            {
              fields: ['status'],
            },
            {
              fields: ['species'],
            },
            {
              fields: ['gender'],
            },
            {
              fields: ['origin_name'],
            },
          ],
        }
      );
      this.initialized = true;
    }
  }
  
  // Helper method to ensure model is initialized before use
  public static async ensureInitialized(): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }
  }
}

export default Character;