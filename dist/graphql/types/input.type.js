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
exports.CharacterFilterInput = void 0;
const type_graphql_1 = require("type-graphql");
let CharacterFilterInput = class CharacterFilterInput {
    name;
    status;
    species;
    gender;
    page;
    limit;
};
exports.CharacterFilterInput = CharacterFilterInput;
__decorate([
    (0, type_graphql_1.Field)(() => String, {
        nullable: true,
        description: 'Filter by character name (case-insensitive partial match)'
    }),
    __metadata("design:type", String)
], CharacterFilterInput.prototype, "name", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, {
        nullable: true,
        description: 'Filter by character status (Alive, Dead, unknown)'
    }),
    __metadata("design:type", String)
], CharacterFilterInput.prototype, "status", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, {
        nullable: true,
        description: 'Filter by character species'
    }),
    __metadata("design:type", String)
], CharacterFilterInput.prototype, "species", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, {
        nullable: true,
        description: 'Filter by character gender (Male, Female, Genderless, unknown)'
    }),
    __metadata("design:type", String)
], CharacterFilterInput.prototype, "gender", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => type_graphql_1.Int, {
        nullable: true,
        defaultValue: 1,
        description: 'Page number for pagination (1-indexed)'
    }),
    __metadata("design:type", Number)
], CharacterFilterInput.prototype, "page", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => type_graphql_1.Int, {
        nullable: true,
        defaultValue: 20,
        description: 'Number of items per page (max: 100)'
    }),
    __metadata("design:type", Number)
], CharacterFilterInput.prototype, "limit", void 0);
exports.CharacterFilterInput = CharacterFilterInput = __decorate([
    (0, type_graphql_1.InputType)({ description: 'Input for filtering characters' })
], CharacterFilterInput);
//# sourceMappingURL=input.type.js.map