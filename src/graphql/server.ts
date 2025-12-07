import { ApolloServer } from '@apollo/server';
import { buildSchema } from 'type-graphql';
import { CharacterResolver } from './resolvers/character';
import { logger } from '../utils/logger';

export async function createApolloServer() {
  try {
    logger.info('Building GraphQL schema...');
    
    const schema = await buildSchema({
      resolvers: [CharacterResolver],
      validate: true,
    });

    const server = new ApolloServer({
      schema,
      introspection: process.env.NODE_ENV !== 'production',
      formatError: (formattedError, error) => {
        logger.error('GraphQL Error:', {
          message: formattedError.message,
          locations: formattedError.locations,
          path: formattedError.path,
          originalError: error
        });
        return {
          message: formattedError.message,
          locations: formattedError.locations,
          path: formattedError.path,
        };
      },
    });

    logger.info('GraphQL schema built successfully');
    return server;
  } catch (error) {
    logger.error('Failed to create Apollo Server:', error);
    throw error;
  }
}