import { Request, Response, NextFunction } from 'express';
export declare function requestLogger(req: Request, res: Response, next: NextFunction): void;
export declare function graphqlLogger(info: any): {
    didEncounterErrors: (errors: any[]) => void;
    willSendResponse: (response: any) => void;
};
//# sourceMappingURL=logger.d.ts.map