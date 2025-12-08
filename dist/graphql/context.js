"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createContext = createContext;
const logger_1 = require("../utils/logger");
function createContext(req, res, redis, db) {
    return {
        req,
        res,
        redis,
        db,
        logger: logger_1.logger,
    };
}
//# sourceMappingURL=context.js.map