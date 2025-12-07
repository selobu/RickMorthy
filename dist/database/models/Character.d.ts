import { Model, Optional } from 'sequelize';
interface CharacterAttributes {
    id: number;
    name: string;
    status: string;
    species: string;
    type: string | null;
    gender: string;
    origin_name: string;
    origin_url: string;
    location_name: string;
    location_url: string;
    image: string;
    episode: string[];
    url: string;
    created: Date;
    external_id: number;
    last_sync_at: Date | null;
    sync_version: number;
    data_hash: string | null;
}
interface CharacterCreationAttributes extends Optional<CharacterAttributes, 'id'> {
}
export declare class Character extends Model<CharacterAttributes, CharacterCreationAttributes> implements CharacterAttributes {
    id: number;
    name: string;
    status: string;
    species: string;
    type: string | null;
    gender: string;
    origin_name: string;
    origin_url: string;
    location_name: string;
    location_url: string;
    image: string;
    episode: string[];
    url: string;
    created: Date;
    external_id: number;
    last_sync_at: Date | null;
    sync_version: number;
    data_hash: string | null;
    readonly created_at: Date;
    readonly updated_at: Date;
    private static initialized;
    static initialize(): Promise<void>;
    static ensureInitialized(): Promise<void>;
}
export default Character;
//# sourceMappingURL=Character.d.ts.map