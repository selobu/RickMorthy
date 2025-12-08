"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApolloServer = createApolloServer;
const server_1 = require("@apollo/server");
const type_graphql_1 = require("type-graphql");
const character_resolver_1 = require("./resolvers/character.resolver");
const logger_1 = require("../utils/logger");
const typedi_1 = require("typedi");
async function createApolloServer() {
    try {
        logger_1.logger.info('Building GraphQL schema...');
        const schema = await (0, type_graphql_1.buildSchema)({
            resolvers: [character_resolver_1.CharacterResolver],
            validate: true,
            container: typedi_1.Container,
        });
        const server = new server_1.ApolloServer({
            schema,
            introspection: process.env.NODE_ENV !== 'production',
            formatError: (formattedError, error) => {
                logger_1.logger.error('GraphQL Error:', {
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
        logger_1.logger.info('GraphQL schema built successfully');
        return server;
    }
    catch (error) {
        logger_1.logger.error('Failed to create Apollo Server:', error);
        throw error;
    }
}
//# sourceMappingURL=server.js.map