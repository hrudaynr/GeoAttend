"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.allowRoles = void 0;
const allowRoles = (...roles) => {
    return (req, res, next) => {
        const authReq = req;
        if (!authReq.user) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }
        if (!roles.includes(authReq.user.role)) {
            return res.status(403).json({
                message: "You do not have permission to access this resource",
            });
        }
        next();
    };
};
exports.allowRoles = allowRoles;
