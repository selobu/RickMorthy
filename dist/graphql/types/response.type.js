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
exports.CharactersResponse = void 0;
const type_graphql_1 = require("type-graphql");
const character_type_1 = require("./character.type");
let CharactersResponse = class CharactersResponse {
    characters;
    total;
    page;
    totalPages;
    hasNextPage;
    hasPreviousPage;
};
exports.CharactersResponse = CharactersResponse;
__decorate([
    (0, type_graphql_1.Field)(() => [character_type_1.Character], { description: 'List of characters matching the filters' }),
    __metadata("design:type", Array)
], CharactersResponse.prototype, "characters", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => type_graphql_1.Int, { description: 'Total number of characters matching the filters' }),
    __metadata("design:type", Number)
], CharactersResponse.prototype, "total", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => type_graphql_1.Int, { description: 'Current page number' }),
    __metadata("design:type", Number)
], CharactersResponse.prototype, "page", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => type_graphql_1.Int, { description: 'Total number of pages' }),
    __metadata("design:type", Number)
], CharactersResponse.prototype, "totalPages", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Boolean, { description: 'Whether there is a next page' }),
    __metadata("design:type", Boolean)
], CharactersResponse.prototype, "hasNextPage", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Boolean, { description: 'Whether there is a previous page' }),
    __metadata("design:type", Boolean)
], CharactersResponse.prototype, "hasPreviousPage", void 0);
exports.CharactersResponse = CharactersResponse = __decorate([
    (0, type_graphql_1.ObjectType)({ description: 'Paginated response for character queries' })
], CharactersResponse);
//# sourceMappingURL=response.type.js.map