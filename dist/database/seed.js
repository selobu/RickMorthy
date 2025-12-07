"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runSeed = runSeed;
const Character_1 = require("./models/Character");
const connection_1 = require("./connection");
const logger_1 = require("../utils/logger");
const rickmorty_api_service_1 = require("../services/rickmorty-api.service");
async function runSeed() {
    try {
        logger_1.logger.info('Starting database seed...');
        const sequelize = (0, connection_1.getSequelizeInstance)();
        await sequelize.sync({ force: false });
        logger_1.logger.info('Database models synchronized');
        const existingCount = await Character_1.Character.count();
        if (existingCount > 0) {
            logger_1.logger.info(`Database already contains ${existingCount} characters. Skipping seed.`);
            return;
        }
        logger_1.logger.info('No characters found in database. Starting seed process...');
        const apiService = new rickmorty_api_service_1.RickMortyApiService();
        logger_1.logger.info('Fetching characters from Rick and Morty API...');
        const charactersToFetch = 15;
        const charactersPerPage = 5;
        const totalPages = Math.ceil(charactersToFetch / charactersPerPage);
        let fetchedCharacters = 0;
        for (let page = 1; page <= totalPages; page++) {
            try {
                logger_1.logger.info(`Fetching page ${page} of ${totalPages}...`);
                const apiResponse = await apiService.fetchCharacters(page);
                if (!apiResponse || !apiResponse.results || apiResponse.results.length === 0) {
                    logger_1.logger.warn(`No characters found on page ${page}`);
                    continue;
                }
                for (const character of apiResponse.results) {
                    try {
                        await Character_1.Character.create({
                            external_id: character.id,
                            name: character.name,
                            status: character.status,
                            species: character.species,
                            type: character.type || null,
                            gender: character.gender,
                            origin_name: character.origin.name,
                            origin_url: character.origin.url,
                            location_name: character.location.name,
                            location_url: character.location.url,
                            image: character.image,
                            episode: character.episode,
                            url: character.url,
                            created: new Date(character.created),
                            sync_version: 1,
                            last_sync_at: new Date(),
                            data_hash: null,
                        });
                        fetchedCharacters++;
                        logger_1.logger.debug(`Saved character: ${character.name}`);
                        if (fetchedCharacters >= charactersToFetch) {
                            break;
                        }
                    }
                    catch (error) {
                        logger_1.logger.error(`Error saving character ${character.name}:`, error);
                    }
                }
                if (fetchedCharacters >= charactersToFetch) {
                    break;
                }
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
            catch (error) {
                logger_1.logger.error(`Error fetching page ${page}:`, error);
            }
        }
        logger_1.logger.info(`Successfully seeded ${fetchedCharacters} characters into the database`);
        const finalCount = await Character_1.Character.count();
        logger_1.logger.info(`Total characters in database: ${finalCount}`);
        if (finalCount > 0) {
            const sampleCharacters = await Character_1.Character.findAll({
                limit: 5,
                order: [['id', 'ASC']],
                attributes: ['id', 'name', 'species', 'status']
            });
            logger_1.logger.info('Sample of seeded characters:');
            sampleCharacters.forEach(char => {
                logger_1.logger.info(`  - ${char.name} (${char.species}) - ${char.status}`);
            });
        }
    }
    catch (error) {
        logger_1.logger.error('Seed process failed:', error);
        throw error;
    }
}
if (require.main === module) {
    runSeed()
        .then(() => {
        logger_1.logger.info('Seed process completed successfully');
        process.exit(0);
    })
        .catch((error) => {
        logger_1.logger.error('Seed process failed:', error);
        process.exit(1);
    });
}
//# sourceMappingURL=seed.js.map