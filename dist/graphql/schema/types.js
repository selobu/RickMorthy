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
exports.CharacterResponse = exports.CharacterFilterInput = exports.Character = exports.Location = void 0;
const type_graphql_1 = require("type-graphql");
let Location = class Location {
    name;
    url;
};
exports.Location = Location;
__decorate([
    (0, type_graphql_1.Field)(_type => String),
    __metadata("design:type", String)
], Location.prototype, "name", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => String),
    __metadata("design:type", String)
], Location.prototype, "url", void 0);
exports.Location = Location = __decorate([
    (0, type_graphql_1.ObjectType)()
], Location);
let Character = class Character {
    id;
    external_id;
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
    (0, type_graphql_1.Field)(_type => type_graphql_1.ID),
    __metadata("design:type", String)
], Character.prototype, "id", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => String),
    __metadata("design:type", String)
], Character.prototype, "external_id", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => String),
    __metadata("design:type", String)
], Character.prototype, "name", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => String),
    __metadata("design:type", String)
], Character.prototype, "status", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => String),
    __metadata("design:type", String)
], Character.prototype, "species", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => String, { nullable: true }),
    __metadata("design:type", String)
], Character.prototype, "type", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => String),
    __metadata("design:type", String)
], Character.prototype, "gender", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => Location, { nullable: true }),
    __metadata("design:type", Object)
], Character.prototype, "origin", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => Location, { nullable: true }),
    __metadata("design:type", Object)
], Character.prototype, "location", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => String),
    __metadata("design:type", String)
], Character.prototype, "image", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => [String]),
    __metadata("design:type", Array)
], Character.prototype, "episode", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => String),
    __metadata("design:type", String)
], Character.prototype, "url", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => String),
    __metadata("design:type", Date)
], Character.prototype, "created", void 0);
exports.Character = Character = __decorate([
    (0, type_graphql_1.ObjectType)()
], Character);
let CharacterFilterInput = class CharacterFilterInput {
    name;
    status;
    species;
    type;
    gender;
    page;
    limit;
};
exports.CharacterFilterInput = CharacterFilterInput;
__decorate([
    (0, type_graphql_1.Field)(_type => String, { nullable: true }),
    __metadata("design:type", String)
], CharacterFilterInput.prototype, "name", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => String, { nullable: true }),
    __metadata("design:type", String)
], CharacterFilterInput.prototype, "status", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => String, { nullable: true }),
    __metadata("design:type", String)
], CharacterFilterInput.prototype, "species", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => String, { nullable: true }),
    __metadata("design:type", String)
], CharacterFilterInput.prototype, "type", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => String, { nullable: true }),
    __metadata("design:type", String)
], CharacterFilterInput.prototype, "gender", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => type_graphql_1.Int, { nullable: true, defaultValue: 1 }),
    __metadata("design:type", Number)
], CharacterFilterInput.prototype, "page", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => type_graphql_1.Int, { nullable: true, defaultValue: 20 }),
    __metadata("design:type", Number)
], CharacterFilterInput.prototype, "limit", void 0);
exports.CharacterFilterInput = CharacterFilterInput = __decorate([
    (0, type_graphql_1.InputType)()
], CharacterFilterInput);
let CharacterResponse = class CharacterResponse {
    characters;
    total;
    page;
    totalPages;
    hasNextPage;
    hasPreviousPage;
};
exports.CharacterResponse = CharacterResponse;
__decorate([
    (0, type_graphql_1.Field)(_type => [Character]),
    __metadata("design:type", Array)
], CharacterResponse.prototype, "characters", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => type_graphql_1.Int),
    __metadata("design:type", Number)
], CharacterResponse.prototype, "total", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => type_graphql_1.Int),
    __metadata("design:type", Number)
], CharacterResponse.prototype, "page", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => type_graphql_1.Int),
    __metadata("design:type", Number)
], CharacterResponse.prototype, "totalPages", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => Boolean),
    __metadata("design:type", Boolean)
], CharacterResponse.prototype, "hasNextPage", void 0);
__decorate([
    (0, type_graphql_1.Field)(_type => Boolean),
    __metadata("design:type", Boolean)
], CharacterResponse.prototype, "hasPreviousPage", void 0);
exports.CharacterResponse = CharacterResponse = __decorate([
    (0, type_graphql_1.ObjectType)()
], CharacterResponse);
//# sourceMappingURL=types.js.map