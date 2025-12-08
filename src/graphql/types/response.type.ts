import { ObjectType, Field, Int } from 'type-graphql';
import { Character } from './character.type';

@ObjectType({ description: 'Paginated response for character queries' })
export class CharactersResponse {
  @Field(() => [Character], { description: 'List of characters matching the filters' })
  characters!: Character[];

  @Field(() => Int, { description: 'Total number of characters matching the filters' })
  total!: number;

  @Field(() => Int, { description: 'Current page number' })
  page!: number;

  @Field(() => Int, { description: 'Total number of pages' })
  totalPages!: number;

  @Field(() => Boolean, { description: 'Whether there is a next page' })
  hasNextPage!: boolean;

  @Field(() => Boolean, { description: 'Whether there is a previous page' })
  hasPreviousPage!: boolean;
}