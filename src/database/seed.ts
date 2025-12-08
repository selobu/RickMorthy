import { Character } from './models/Character';
import { connectDatabase, getSequelizeInstance } from './connection';
import { logger } from '../utils/logger';
import { RickMortyApiService } from '../services/rickmorty-api.service';

async function runSeed() {
  try {
    logger.info('Starting database seed...');

    // Connect to database first
    await connectDatabase();
    
    // Get sequelize instance
    const sequelize = getSequelizeInstance();
    
    // Initialize the Character model before using it
    await Character.ensureInitialized();
    
    // Sync models (creates tables if they don't exist)
    await sequelize.sync({ force: false });
    logger.info('Database models synchronized');

    // Check if characters already exist
    const existingCount = await Character.count();
    
    if (existingCount > 0) {
      logger.info(`Database already contains ${existingCount} characters. Skipping seed.`);
      return;
    }

    logger.info('No characters found in database. Starting seed process...');

    // Create API service instance
    const apiService = new RickMortyApiService();
    
    // Fetch characters from Rick and Morty API
    logger.info('Fetching characters from Rick and Morty API...');
    
    // We'll fetch 15 characters (3 pages of 5 characters each)
    const charactersToFetch = 15;
    const charactersPerPage = 5;
    const totalPages = Math.ceil(charactersToFetch / charactersPerPage);
    
    let fetchedCharacters = 0;
    
    for (let page = 1; page <= totalPages; page++) {
      try {
        logger.info(`Fetching page ${page} of ${totalPages}...`);
        
        // Use the API service to fetch characters
        const apiResponse = await apiService.fetchCharacters(page);
        
        if (!apiResponse || !apiResponse.results || apiResponse.results.length === 0) {
          logger.warn(`No characters found on page ${page}`);
          continue;
        }
        
        // Save characters to database
        for (const character of apiResponse.results) {
          try {
            await Character.create({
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
            logger.debug(`Saved character: ${character.name}`);
            
            // Stop if we've fetched enough characters
            if (fetchedCharacters >= charactersToFetch) {
              break;
            }
          } catch (error) {
            logger.error(`Error saving character ${character.name}:`, error);
          }
        }
        
        if (fetchedCharacters >= charactersToFetch) {
          break;
        }
        
        // Add a small delay between API calls to be respectful
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        logger.error(`Error fetching page ${page}:`, error);
      }
    }
    
    logger.info(`Successfully seeded ${fetchedCharacters} characters into the database`);
    
    // Verify the seed
    const finalCount = await Character.count();
    logger.info(`Total characters in database: ${finalCount}`);
    
    if (finalCount > 0) {
      // List the characters we seeded
      const sampleCharacters = await Character.findAll({
        limit: 5,
        order: [['id', 'ASC']],
        attributes: ['id', 'name', 'species', 'status']
      });
      
      logger.info('Sample of seeded characters:');
      sampleCharacters.forEach(char => {
        logger.info(`  - ${char.name} (${char.species}) - ${char.status}`);
      });
    }
    
  } catch (error) {
    logger.error('Seed process failed:', error);
    throw error;
  }
}

// Run seed if called directly
if (require.main === module) {
  runSeed()
    .then(() => {
      logger.info('Seed process completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Seed process failed:', error);
      process.exit(1);
    });
}

export { runSeed };