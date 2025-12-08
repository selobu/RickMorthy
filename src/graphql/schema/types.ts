import { ObjectType, Field, ID, InputType, Int } from 'type-graphql';

@ObjectType()
export class Location {
  @Field(_type =>  String)
  name!: string;

  @Field(_type =>  String)
  url!: string;
}

@ObjectType()
export class Character {
  @Field(_type =>  ID)
  id!: string;

  @Field(_type =>  String)
  external_id!: string;

  @Field(_type =>  String)
  name!: string;

  @Field(_type =>  String)
  status!: string;

  @Field(_type =>  String)
  species!: string;

  @Field(_type =>  String, { nullable: true })
  type?: string; // ?: optional

  @Field(_type =>  String)
  gender!: string;

  @Field(_type =>  Location, { nullable: true })
  origin?: Location | null;

  @Field(_type =>  Location, { nullable: true })
  location?: Location | null;

  @Field(_type =>  String)
  image!: string;

  @Field(_type =>  [String])
  episode!: string[];

  @Field(_type =>  String)
  url!: string;

  @Field(_type =>  String)
  created!: Date;
}

@InputType()
export class CharacterFilterInput {
  @Field(_type => String, { nullable: true })
  name?: string;

  @Field(_type => String, { nullable: true })
  status?: string;

  @Field(_type => String, { nullable: true })
  species?: string;

  @Field(_type => String, { nullable: true })
  type?: string;

  @Field(_type => String, { nullable: true })
  gender?: string;

  @Field(_type => Int, { nullable: true, defaultValue: 1 })
  page?: number;

  @Field(_type => Int, { nullable: true, defaultValue: 20 })
  limit?: number;
}

@ObjectType()
export class CharacterResponse {
  @Field(_type => [Character])
  characters!: Character[];

  @Field(_type => Int)
  total!: number;

  @Field(_type => Int)
  page!: number;

  @Field(_type => Int)
  totalPages!: number;

  @Field(_type => Boolean)
  hasNextPage!: boolean;

  @Field(_type => Boolean)
  hasPreviousPage!: boolean;
}