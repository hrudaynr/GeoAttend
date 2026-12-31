"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMyWorkshops = exports.getWorkshops = exports.createWorkshop = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const Workshop_1 = __importDefault(require("../models/Workshop"));
// CREATE WORKSHOP
const createWorkshop = async (req, res) => {
    try {
        const authReq = req;
        if (!authReq.user) {
            return res.status(401).json({ message: "Authentication required" });
        }
        const { title, description, date, startTime, endTime, venue, latitude, longitude, radius, capacity, } = req.body;
        if (!title || !description || !date || !startTime ||
            !endTime || !venue || latitude === undefined ||
            longitude === undefined) {
            return res.status(400).json({
                message: "Please provide all required workshop details",
            });
        }
        if (!Number.isFinite(Number(latitude)) ||
            !Number.isFinite(Number(longitude)) ||
            Number(latitude) < -90 ||
            Number(latitude) > 90 ||
            Number(longitude) < -180 ||
            Number(longitude) > 180) {
            return res.status(400).json({
                message: "Invalid geographical coordinates",
            });
        }
        if (new Date(date).toString() === "Invalid Date") {
            return res.status(400).json({
                message: "Invalid workshop date",
            });
        }
        const workshop = await Workshop_1.default.create({
            title,
            description,
            date,
            startTime,
            endTime,
            venue,
            latitude: Number(latitude),
            longitude: Number(longitude),
            radius: Number(radius ?? 100),
            capacity: Number(capacity ?? 100),
            organizer: new mongoose_1.default.Types.ObjectId(authReq.user.userId),
        });
        return res.status(201).json({
            message: "Workshop created successfully",
            workshop,
        });
    }
    catch (error) {
        console.error("Create workshop error:", error);
        return res.status(500).json({
            message: "Unable to create workshop",
        });
    }
};
exports.createWorkshop = createWorkshop;
// GET ALL WORKSHOPS
const getWorkshops = async (_req, res) => {
    try {
        const workshops = await Workshop_1.default.find()
            .populate("organizer", "name email")
            .sort({ date: 1 });
        return res.status(200).json({
            count: workshops.length,
            workshops,
        });
    }
    catch (error) {
        console.error("Get workshops error:", error);
        return res.status(500).json({
            message: "Unable to fetch workshops",
        });
    }
};
exports.getWorkshops = getWorkshops;
// GET ORGANIZER WORKSHOPS
const getMyWorkshops = async (req, res) => {
    try {
        const authReq = req;
        if (!authReq.user) {
            return res.status(401).json({ message: "Authentication required" });
        }
        const workshops = await Workshop_1.default.find({
            organizer: authReq.user.userId,
        }).sort({ date: 1 });
        return res.status(200).json({
            count: workshops.length,
            workshops,
        });
    }
    catch (error) {
        console.error("Get organizer workshops error:", error);
        return res.status(500).json({
            message: "Unable to fetch your workshops",
        });
    }
};
exports.getMyWorkshops = getMyWorkshops;
