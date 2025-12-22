import { ApolloServer } from '@apollo/server';
import { ApolloServerPluginLandingPageLocalDefault, ApolloServerPluginLandingPageProductionDefault } from '@apollo/server/plugin/landingPage/default';
import { buildSchema } from 'type-graphql';
import { CharacterResolver } from './resolvers/character.resolver';
import { logger } from '../utils/logger';
import { Container } from 'typedi';
import { GraphQLContext } from './context';
import { config } from '../config';

export async function createApolloServer() {
  try {
    logger.info('Building GraphQL schema...');
    
    const schema = await buildSchema({
      resolvers: [CharacterResolver],
      validate: true,
      container: Container,
    });

    // Configure plugins based on environment
    const plugins = [];
    
    if (config.graphqlPlayground && config.nodeEnv !== 'production') {
      // Use local playground for development - disable embed to fix offline issue
      plugins.push(
        ApolloServerPluginLandingPageLocalDefault({
          embed: false, // Changed from true to false to fix offline issue
          includeCookies: false,
          document: `# Welcome to Rick and Morty GraphQL API
# 
# Try these example queries:
# 
# 1. Search characters with filters:
# query SearchCharacters($filters: CharacterFilterInput) {
#   characters(filters: $filters) {
#     characters {
#       id
#       name
#       status
#       species
#       gender
#       image
#     }
#     total
#     page
#     totalPages
#   }
# }
# 
# Variables:
# {
#   "filters": {
#     "name": "Rick",
#     "status": "Alive",
#     "species": "Human",
#     "page": 1,
#     "limit": 10
#   }
# }
# 
# 2. Get single character:
# query GetCharacter($id: ID!) {
#   character(id: $id) {
#     id
#     name
#     status
#     species
#     type
#     gender
#     origin { name url }
#     location { name url }
#     image
#     episode
#     url
#     created
#   }
# }
# 
# Variables:
# {
#   "id": "1"
# }`
        })
      );
    } else if (config.nodeEnv === 'production') {
      // Use production landing page
      plugins.push(ApolloServerPluginLandingPageProductionDefault({
        embed: false, // Changed from true to false to fix offline issue
        graphRef: 'rick-and-morty-api@current',
        includeCookies: false,
      }));
    }

    const server = new ApolloServer<GraphQLContext>({
      schema,
      introspection: config.graphqlIntrospection,
      plugins,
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