import { ObjectType, Field, ID } from 'type-graphql';

@ObjectType({ description: 'Location type representing a location in the Rick and Morty universe' })
export class Location {
  @Field(() => String, { description: 'Name of the location' })
  name!: string;

  @Field(() => String, { description: 'URL to the location\'s endpoint' })
  url!: string;
}

@ObjectType({ description: 'Character type representing a Rick and Morty character' })
export class Character {
  @Field(() => ID, { description: 'Unique identifier for the character' })
  id!: string;

  @Field(() => String, { description: 'Name of the character' })
  name!: string;

  @Field(() => String, { description: 'Status of the character (Alive, Dead, unknown)' })
  status!: string;

  @Field(() => String, { description: 'Species of the character' })
  species!: string;

  @Field(() => String, { 
    nullable: true, 
    description: 'Type or subspecies of the character' 
  })
  type?: string | null;

  @Field(() => String, { description: 'Gender of the character (Male, Female, Genderless, unknown)' })
  gender!: string;

  @Field(() => Location, { 
    nullable: true, 
    description: 'Character\'s origin location' 
  })
  origin?: Location | null;

  @Field(() => Location, { 
    nullable: true, 
    description: 'Character\'s last known location' 
  })
  location?: Location | null;

  @Field(() => String, { description: 'Link to the character\'s image' })
  image!: string;

  @Field(() => [String], { description: 'List of episodes in which this character appeared' })
  episode!: string[];

  @Field(() => String, { description: 'Link to the character\'s URL' })
  url!: string;

  @Field(() => String, { description: 'Time at which the character was created in the database' })
  created!: string;
}