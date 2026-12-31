"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const workshopRoutes_1 = __importDefault(require("./routes/workshopRoutes"));
const app = (0, express_1.default)();
app.use((0, cors_1.default)({
    origin: "http://localhost:5173",
    credentials: true,
}));
app.use(express_1.default.json());
app.get("/", (_req, res) => {
    res.json({
        message: "Welcome to GeoAttend API",
        status: "Running",
    });
});
app.use("/api/auth", authRoutes_1.default);
app.use("/api/workshops", workshopRoutes_1.default);
exports.default = app;
