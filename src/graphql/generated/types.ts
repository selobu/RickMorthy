import { Character as CharacterModel } from '../../database/models/Character';

// Generated TypeScript types from GraphQL schema

export interface Character {
  id: string;
  name: string;
  status: string;
  species: string;
  type?: string | null;
  gender: string;
  origin?: Location | null;
  location?: Location | null;
  image: string;
  episode: string[];
  url: string;
  created: string;
}

export interface Location {
  name: string;
  url: string;
}

export interface CharacterFilterInput {
  name?: string | null;
  status?: string | null;
  species?: string | null;
  gender?: string | null;
  page?: number | null;
  limit?: number | null;
}

export interface CharactersResponse {
  characters: Character[];
  total: number;
  page: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

// Helper function to convert database model to GraphQL type
export function characterModelToGraphQL(character: CharacterModel): Character {
  return {
    id: character.external_id.toString(),
    name: character.name,
    status: character.status,
    species: character.species,
    type: character.type,
    gender: character.gender,
    origin: character.origin_name ? {
      name: character.origin_name,
      url: character.origin_url
    } : null,
    location: character.location_name ? {
      name: character.location_name,
      url: character.location_url
    } : null,
    image: character.image,
    episode: character.episode,
    url: character.url,
    created: character.created.toISOString()
  };
}

// Type mappers for GraphQL Codegen
export type Maybe<T> = T | null;
export type InputMaybe<T> = T | null;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };

// Resolver types
export type Resolver<TResult, TParent = {}, TContext = {}, TArgs = {}> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: any
) => Promise<TResult> | TResult;

export type ResolverFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: any
) => Promise<TResult> | TResult;

export type ResolverTypeWrapper<T> = Promise<T> | T;

// Character resolver mappers
export type CharacterResolvers<ContextType = any, ParentType extends ResolverParentTypes['Character'] = ResolverParentTypes['Character']> = {
  id?: Resolver<ResolverTypeWrapper<Scalars['ID']>, ParentType, ContextType>;
  name?: Resolver<ResolverTypeWrapper<Scalars['String']>, ParentType, ContextType>;
  status?: Resolver<ResolverTypeWrapper<Scalars['String']>, ParentType, ContextType>;
  species?: Resolver<ResolverTypeWrapper<Scalars['String']>, ParentType, ContextType>;
  type?: Resolver<Maybe<ResolverTypeWrapper<Scalars['String']>>, ParentType, ContextType>;
  gender?: Resolver<ResolverTypeWrapper<Scalars['String']>, ParentType, ContextType>;
  origin?: Resolver<Maybe<ResolverTypeWrapper<Location>>, ParentType, ContextType>;
  location?: Resolver<Maybe<ResolverTypeWrapper<Location>>, ParentType, ContextType>;
  image?: Resolver<ResolverTypeWrapper<Scalars['String']>, ParentType, ContextType>;
  episode?: Resolver<Array<ResolverTypeWrapper<Scalars['String']>>, ParentType, ContextType>;
  url?: Resolver<ResolverTypeWrapper<Scalars['String']>, ParentType, ContextType>;
  created?: Resolver<ResolverTypeWrapper<Scalars['String']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

// Scalars
export interface Scalars {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
}

// Resolver parent types
export interface ResolverParentTypes {
  Character: CharacterModel;
  Location: Location;
  CharacterFilterInput: CharacterFilterInput;
  CharactersResponse: CharactersResponse;
  Query: {};
  Mutation: {};
}

// Type for GraphQL context
export type GraphQLContext = any;

// Type guard helpers
export type IsTypeOfResolverFn<T = {}, ContextType = {}> = (obj: T, context: ContextType, info: any) => boolean;