"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;
const sequelize_1 = require("sequelize");
async function up(queryInterface) {
    await queryInterface.createTable('characters', {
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
        created_at: {
            type: sequelize_1.DataTypes.DATE,
            allowNull: false,
            defaultValue: sequelize_1.DataTypes.NOW,
        },
        updated_at: {
            type: sequelize_1.DataTypes.DATE,
            allowNull: false,
            defaultValue: sequelize_1.DataTypes.NOW,
        },
    });
    await queryInterface.addIndex('characters', ['external_id'], {
        unique: true,
        name: 'characters_external_id_unique',
    });
    await queryInterface.addIndex('characters', ['name'], {
        name: 'characters_name_index',
    });
    await queryInterface.addIndex('characters', ['status'], {
        name: 'characters_status_index',
    });
    await queryInterface.addIndex('characters', ['species'], {
        name: 'characters_species_index',
    });
    await queryInterface.addIndex('characters', ['gender'], {
        name: 'characters_gender_index',
    });
    await queryInterface.addIndex('characters', ['origin_name'], {
        name: 'characters_origin_name_index',
    });
}
async function down(queryInterface) {
    await queryInterface.dropTable('characters');
}
//# sourceMappingURL=20240101-create-characters-table.js.map