"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.protect = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const protect = (req, res, next) => {
    try {
        const authReq = req;
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }
        const token = authHeader.split(" ")[1];
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            return res.status(500).json({
                message: "Server authentication is not configured",
            });
        }
        const decoded = jsonwebtoken_1.default.verify(token, secret);
        if (typeof decoded === "string" ||
            !decoded.userId ||
            !["student", "organizer"].includes(decoded.role)) {
            return res.status(401).json({
                message: "Invalid token",
            });
        }
        authReq.user = {
            userId: decoded.userId,
            role: decoded.role,
        };
        next();
    }
    catch {
        return res.status(401).json({
            message: "Invalid or expired token",
        });
    }
};
exports.protect = protect;
