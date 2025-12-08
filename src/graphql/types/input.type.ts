import { InputType, Field, Int } from 'type-graphql';

@InputType({ description: 'Input for filtering characters' })
export class CharacterFilterInput {
  @Field(() => String, { 
    nullable: true, 
    description: 'Filter by character name (case-insensitive partial match)' 
  })
  name?: string;

  @Field(() => String, { 
    nullable: true, 
    description: 'Filter by character status (Alive, Dead, unknown)' 
  })
  status?: string;

  @Field(() => String, { 
    nullable: true, 
    description: 'Filter by character species' 
  })
  species?: string;

  @Field(() => String, { 
    nullable: true, 
    description: 'Filter by character gender (Male, Female, Genderless, unknown)' 
  })
  gender?: string;

  @Field(() => Int, { 
    nullable: true, 
    defaultValue: 1,
    description: 'Page number for pagination (1-indexed)' 
  })
  page?: number;

  @Field(() => Int, { 
    nullable: true, 
    defaultValue: 20,
    description: 'Number of items per page (max: 100)' 
  })
  limit?: number;
}