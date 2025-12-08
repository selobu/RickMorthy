import { ApolloServer } from '@apollo/server';
import { buildSchema } from 'type-graphql';
import { CharacterResolver } from './resolvers/character.resolver';
import { logger } from '../utils/logger';
import { Container } from 'typedi';
import { GraphQLContext } from './context';

export async function createApolloServer() {
  try {
    logger.info('Building GraphQL schema...');
    
    const schema = await buildSchema({
      resolvers: [CharacterResolver],
      validate: true,
      container: Container,
    });

    const server = new ApolloServer<GraphQLContext>({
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