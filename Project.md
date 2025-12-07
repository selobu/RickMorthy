Project
The objective of this technical test is to evaluate the candidate's skills in backend application development using NodeJS, using technologies such as Express, GraphQL, relational databases, server-side cache management, and integration with external APIs.

The candidate must develop an API that allows performing searches for Rick and Morty characters, using the Rick and Morty (see link at the end of the presentation) public API implementing graphql. The API must be able to cache search results to improve performance. The characters must also be able to be stored in a relational database.

Requirements

Requirements
* Create an API using Express and GraphQL that allows searching for Rick and
Morty characters.
* Create query that allows filtering of characters by:
- Status
- Species
- Gender
- Name
- Origin
* Connect the API to a relational database, using the ORM sequelize (see link at the end of the presentation) and the database setup has to be done by migrations (e.g. MySQL or PostgreSQL) to store the character information.
* Implement connection to Redis to cache search results and improve performance.
* Do an initial relational database population with 15 of the Rick and Morty api characters.
* Make a middleware that prints by console the information that you consider relevant for each request.
* (Optional) Make a cron job that runs every 12 hours and updates the database characters if there is any change in that character.
* (Optional) Implement a method decorator that prints via console the time it takes to execute the query.
* (Optional) Implement unit tests to the character search query.
* (Optional) Use TypeScript for the development of the project.
* (Optional) Apply software design patterns.

Resources
• Api Ricky Morti: https://rickandmortyapi.com/documentation/#graphql
• Link Sequelize: https://sequelize.org/