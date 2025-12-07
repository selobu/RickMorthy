"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Character = void 0;
const sequelize_1 = require("sequelize");
const connection_1 = require("../connection");
class Character extends sequelize_1.Model {
    id;
    name;
    status;
    species;
    type;
    gender;
    origin_name;
    origin_url;
    location_name;
    location_url;
    image;
    episode;
    url;
    created;
    external_id;
    last_sync_at;
    sync_version;
    data_hash;
    created_at;
    updated_at;
    static initialized = false;
    static async initialize() {
        if (!this.initialized) {
            const sequelize = (0, connection_1.getSequelizeInstance)();
            this.init({
                id: {
                    type: sequelize_1.DataTypes.INTEGER,
                    autoIncrement: true,
                    primaryKey: true,
                },
                external_id: {
                    type: sequelize_1.DataTypes.INTEGER,
                    allowNull: false,
                    unique: true,
                },
                name: {
                    type: sequelize_1.DataTypes.STRING,
                    allowNull: false,
                },
                status: {
                    type: sequelize_1.DataTypes.STRING,
                    allowNull: false,
                    validate: {
                        isIn: [['Alive', 'Dead', 'unknown']],
                    },
                },
                species: {
                    type: sequelize_1.DataTypes.STRING,
                    allowNull: false,
                },
                type: {
                    type: sequelize_1.DataTypes.STRING,
                    allowNull: true,
                },
                gender: {
                    type: sequelize_1.DataTypes.STRING,
                    allowNull: false,
                    validate: {
                        isIn: [['Male', 'Female', 'Genderless', 'unknown']],
                    },
                },
                origin_name: {
                    type: sequelize_1.DataTypes.STRING,
                    allowNull: false,
                },
                origin_url: {
                    type: sequelize_1.DataTypes.STRING,
                    allowNull: false,
                },
                location_name: {
                    type: sequelize_1.DataTypes.STRING,
                    allowNull: false,
                },
                location_url: {
                    type: sequelize_1.DataTypes.STRING,
                    allowNull: false,
                },
                image: {
                    type: sequelize_1.DataTypes.STRING,
                    allowNull: false,
                },
                episode: {
                    type: sequelize_1.DataTypes.ARRAY(sequelize_1.DataTypes.STRING),
                    allowNull: false,
                    defaultValue: [],
                },
                url: {
                    type: sequelize_1.DataTypes.STRING,
                    allowNull: false,
                },
                created: {
                    type: sequelize_1.DataTypes.DATE,
                    allowNull: false,
                },
                last_sync_at: {
                    type: sequelize_1.DataTypes.DATE,
                    allowNull: true,
                    defaultValue: null,
                },
                sync_version: {
                    type: sequelize_1.DataTypes.INTEGER,
                    allowNull: false,
                    defaultValue: 1,
                },
                data_hash: {
                    type: sequelize_1.DataTypes.STRING,
                    allowNull: true,
                    defaultValue: null,
                },
            }, {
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
            });
            this.initialized = true;
        }
    }
    static async ensureInitialized() {
        if (!this.initialized) {
            await this.initialize();
        }
    }
}
exports.Character = Character;
exports.default = Character;
//# sourceMappingURL=Character.js.map