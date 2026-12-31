"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const workshopController_1 = require("../controllers/workshopController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const roleMiddleware_1 = require("../middleware/roleMiddleware");
const router = express_1.default.Router();
// Anyone can view available workshops
router.get("/", workshopController_1.getWorkshops);
// Organizer-only routes
router.post("/", authMiddleware_1.protect, (0, roleMiddleware_1.allowRoles)("organizer"), workshopController_1.createWorkshop);
router.get("/my-workshops", authMiddleware_1.protect, (0, roleMiddleware_1.allowRoles)("organizer"), workshopController_1.getMyWorkshops);
exports.default = router;
