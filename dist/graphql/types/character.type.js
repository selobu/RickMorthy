"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Character = exports.Location = void 0;
const type_graphql_1 = require("type-graphql");
let Location = class Location {
    name;
    url;
};
exports.Location = Location;
__decorate([
    (0, type_graphql_1.Field)(() => String, { description: 'Name of the location' }),
    __metadata("design:type", String)
], Location.prototype, "name", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, { description: 'URL to the location\'s endpoint' }),
    __metadata("design:type", String)
], Location.prototype, "url", void 0);
exports.Location = Location = __decorate([
    (0, type_graphql_1.ObjectType)({ description: 'Location type representing a location in the Rick and Morty universe' })
], Location);
let Character = class Character {
    id;
    name;
    status;
    species;
    type;
    gender;
    origin;
    location;
    image;
    episode;
    url;
    created;
};
exports.Character = Character;
__decorate([
    (0, type_graphql_1.Field)(() => type_graphql_1.ID, { description: 'Unique identifier for the character' }),
    __metadata("design:type", String)
], Character.prototype, "id", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, { description: 'Name of the character' }),
    __metadata("design:type", String)
], Character.prototype, "name", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, { description: 'Status of the character (Alive, Dead, unknown)' }),
    __metadata("design:type", String)
], Character.prototype, "status", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, { description: 'Species of the character' }),
    __metadata("design:type", String)
], Character.prototype, "species", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, {
        nullable: true,
        description: 'Type or subspecies of the character'
    }),
    __metadata("design:type", Object)
], Character.prototype, "type", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, { description: 'Gender of the character (Male, Female, Genderless, unknown)' }),
    __metadata("design:type", String)
], Character.prototype, "gender", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Location, {
        nullable: true,
        description: 'Character\'s origin location'
    }),
    __metadata("design:type", Object)
], Character.prototype, "origin", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Location, {
        nullable: true,
        description: 'Character\'s last known location'
    }),
    __metadata("design:type", Object)
], Character.prototype, "location", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, { description: 'Link to the character\'s image' }),
    __metadata("design:type", String)
], Character.prototype, "image", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => [String], { description: 'List of episodes in which this character appeared' }),
    __metadata("design:type", Array)
], Character.prototype, "episode", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, { description: 'Link to the character\'s URL' }),
    __metadata("design:type", String)
], Character.prototype, "url", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, { description: 'Time at which the character was created in the database' }),
    __metadata("design:type", String)
], Character.prototype, "created", void 0);
exports.Character = Character = __decorate([
    (0, type_graphql_1.ObjectType)({ description: 'Character type representing a Rick and Morty character' })
], Character);
//# sourceMappingURL=character.type.js.map