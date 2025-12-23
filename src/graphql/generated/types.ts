import { GraphQLResolveInfo } from 'graphql';
import { Character as CharacterModel } from '../../database/models/Character';
import { GraphQLContext } from '../context';
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = {
  [_ in K]?: never;
};
export type Incremental<T> =
  | T
  | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type Omit<T, K extends keyof T> = Pick<T, Exclude<keyof T, K>>;
export type RequireFields<T, K extends keyof T> = Omit<T, K> & { [P in K]-?: NonNullable<T[P]> };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string };
  String: { input: string; output: string };
  Boolean: { input: boolean; output: boolean };
  Int: { input: number; output: number };
  Float: { input: number; output: number };
};

/** Character type representing a Rick and Morty character */
export type Character = {
  __typename?: 'Character';
  /** Time at which the character was created in the database */
  created: Scalars['String']['output'];
  /** List of episodes in which this character appeared */
  episode: Array<Scalars['String']['output']>;
  /** Gender of the character (Male, Female, Genderless, unknown) */
  gender: Scalars['String']['output'];
  /** Unique identifier for the character */
  id: Scalars['ID']['output'];
  /** Link to the character's image */
  image: Scalars['String']['output'];
  /** Character's last known location */
  location?: Maybe<Location>;
  /** Name of the character */
  name: Scalars['String']['output'];
  /** Character's origin location */
  origin?: Maybe<Location>;
  /** Species of the character */
  species: Scalars['String']['output'];
  /** Status of the character (Alive, Dead, unknown) */
  status: Scalars['String']['output'];
  /** Type or subspecies of the character */
  type?: Maybe<Scalars['String']['output']>;
  /** Link to the character's URL */
  url: Scalars['String']['output'];
};

/** Input for filtering characters */
export type CharacterFilterInput = {
  /** Filter by character gender (Male, Female, Genderless, unknown) */
  gender?: InputMaybe<Scalars['String']['input']>;
  /** Number of items per page (max: 100) */
  limit?: InputMaybe<Scalars['Int']['input']>;
  /** Filter by character name (case-insensitive partial match) */
  name?: InputMaybe<Scalars['String']['input']>;
  /** Page number for pagination (1-indexed) */
  page?: InputMaybe<Scalars['Int']['input']>;
  /** Filter by character species */
  species?: InputMaybe<Scalars['String']['input']>;
  /** Filter by character status (Alive, Dead, unknown) */
  status?: InputMaybe<Scalars['String']['input']>;
};

/** Paginated response for character queries */
export type CharactersResponse = {
  __typename?: 'CharactersResponse';
  /** List of characters matching the filters */
  characters: Array<Character>;
  /** Whether there is a next page */
  hasNextPage: Scalars['Boolean']['output'];
  /** Whether there is a previous page */
  hasPreviousPage: Scalars['Boolean']['output'];
  /** Current page number */
  page: Scalars['Int']['output'];
  /** Total number of characters matching the filters */
  total: Scalars['Int']['output'];
  /** Total number of pages */
  totalPages: Scalars['Int']['output'];
};

/** Location type representing a location in the Rick and Morty universe */
export type Location = {
  __typename?: 'Location';
  /** Name of the location */
  name: Scalars['String']['output'];
  /** URL to the location's endpoint */
  url: Scalars['String']['output'];
};

/** Query type for character-related operations */
export type Query = {
  __typename?: 'Query';
  /** Get a single character by ID */
  character?: Maybe<Character>;
  /** Search for characters with optional filters and pagination */
  characters: CharactersResponse;
};

/** Query type for character-related operations */
export type QueryCharacterArgs = {
  id: Scalars['ID']['input'];
};

/** Query type for character-related operations */
export type QueryCharactersArgs = {
  filters?: InputMaybe<CharacterFilterInput>;
};

export type WithIndex<TObject> = TObject & Record<string, any>;
export type ResolversObject<TObject> = WithIndex<TObject>;

export type ResolverTypeWrapper<T> = Promise<T> | T;

export type ResolverWithResolve<TResult, TParent, TContext, TArgs> = {
  resolve: ResolverFn<TResult, TParent, TContext, TArgs>;
};
export type Resolver<TResult, TParent = {}, TContext = {}, TArgs = {}> =
  | ResolverFn<TResult, TParent, TContext, TArgs>
  | ResolverWithResolve<TResult, TParent, TContext, TArgs>;

export type ResolverFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => Promise<TResult> | TResult;

export type SubscriptionSubscribeFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => AsyncIterable<TResult> | Promise<AsyncIterable<TResult>>;

export type SubscriptionResolveFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;

export interface SubscriptionSubscriberObject<
  TResult,
  TKey extends string,
  TParent,
  TContext,
  TArgs,
> {
  subscribe: SubscriptionSubscribeFn<{ [key in TKey]: TResult }, TParent, TContext, TArgs>;
  resolve?: SubscriptionResolveFn<TResult, { [key in TKey]: TResult }, TContext, TArgs>;
}

export interface SubscriptionResolverObject<TResult, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<any, TParent, TContext, TArgs>;
  resolve: SubscriptionResolveFn<TResult, any, TContext, TArgs>;
}

export type SubscriptionObject<TResult, TKey extends string, TParent, TContext, TArgs> =
  | SubscriptionSubscriberObject<TResult, TKey, TParent, TContext, TArgs>
  | SubscriptionResolverObject<TResult, TParent, TContext, TArgs>;

export type SubscriptionResolver<
  TResult,
  TKey extends string,
  TParent = {},
  TContext = {},
  TArgs = {},
> =
  | ((...args: any[]) => SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>)
  | SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>;

export type TypeResolveFn<TTypes, TParent = {}, TContext = {}> = (
  parent: TParent,
  context: TContext,
  info: GraphQLResolveInfo
) => Maybe<TTypes> | Promise<Maybe<TTypes>>;

export type IsTypeOfResolverFn<T = {}, TContext = {}> = (
  obj: T,
  context: TContext,
  info: GraphQLResolveInfo
) => boolean | Promise<boolean>;

export type NextResolverFn<T> = () => Promise<T>;

export type DirectiveResolverFn<TResult = {}, TParent = {}, TContext = {}, TArgs = {}> = (
  next: NextResolverFn<TResult>,
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;

/** Mapping between all available schema types and the resolvers types */
export type ResolversTypes = ResolversObject<{
  Boolean: ResolverTypeWrapper<Scalars['Boolean']['output']>;
  Character: ResolverTypeWrapper<CharacterModel>;
  CharacterFilterInput: CharacterFilterInput;
  CharactersResponse: ResolverTypeWrapper<
    Omit<CharactersResponse, 'characters'> & { characters: Array<ResolversTypes['Character']> }
  >;
  ID: ResolverTypeWrapper<Scalars['ID']['output']>;
  Int: ResolverTypeWrapper<Scalars['Int']['output']>;
  Location: ResolverTypeWrapper<Location>;
  Query: ResolverTypeWrapper<{}>;
  String: ResolverTypeWrapper<Scalars['String']['output']>;
}>;

/** Mapping between all available schema types and the resolvers parents */
export type ResolversParentTypes = ResolversObject<{
  Boolean: Scalars['Boolean']['output'];
  Character: CharacterModel;
  CharacterFilterInput: CharacterFilterInput;
  CharactersResponse: Omit<CharactersResponse, 'characters'> & {
    characters: Array<ResolversParentTypes['Character']>;
  };
  ID: Scalars['ID']['output'];
  Int: Scalars['Int']['output'];
  Location: Location;
  Query: {};
  String: Scalars['String']['output'];
}>;

export type CharacterResolvers<
  ContextType = GraphQLContext,
  ParentType extends ResolversParentTypes['Character'] = ResolversParentTypes['Character'],
> = ResolversObject<{
  created?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  episode?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  gender?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  image?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  location?: Resolver<Maybe<ResolversTypes['Location']>, ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  origin?: Resolver<Maybe<ResolversTypes['Location']>, ParentType, ContextType>;
  species?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  type?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  url?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
}>;

export type CharactersResponseResolvers<
  ContextType = GraphQLContext,
  ParentType extends ResolversParentTypes['CharactersResponse'] =
    ResolversParentTypes['CharactersResponse'],
> = ResolversObject<{
  characters?: Resolver<Array<ResolversTypes['Character']>, ParentType, ContextType>;
  hasNextPage?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  hasPreviousPage?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  page?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  totalPages?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
}>;

export type LocationResolvers<
  ContextType = GraphQLContext,
  ParentType extends ResolversParentTypes['Location'] = ResolversParentTypes['Location'],
> = ResolversObject<{
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  url?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
}>;

export type QueryResolvers<
  ContextType = GraphQLContext,
  ParentType extends ResolversParentTypes['Query'] = ResolversParentTypes['Query'],
> = ResolversObject<{
  character?: Resolver<
    Maybe<ResolversTypes['Character']>,
    ParentType,
    ContextType,
    RequireFields<QueryCharacterArgs, 'id'>
  >;
  characters?: Resolver<
    ResolversTypes['CharactersResponse'],
    ParentType,
    ContextType,
    Partial<QueryCharactersArgs>
  >;
}>;

export type Resolvers<ContextType = GraphQLContext> = ResolversObject<{
  Character?: CharacterResolvers<ContextType>;
  CharactersResponse?: CharactersResponseResolvers<ContextType>;
  Location?: LocationResolvers<ContextType>;
  Query?: QueryResolvers<ContextType>;
}>;
