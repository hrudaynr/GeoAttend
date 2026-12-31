"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = exports.register = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const User_1 = __importDefault(require("../models/User"));
const generateToken = (userId, role) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error("JWT_SECRET is missing in .env");
    }
    return jsonwebtoken_1.default.sign({ userId, role }, secret, { expiresIn: "7d" });
};
// STUDENT / ORGANIZER REGISTRATION
const register = async (req, res) => {
    try {
        const { name, email, password, role, department } = req.body;
        if (!name || !email || !password || !role) {
            return res.status(400).json({
                message: "Please provide all required fields",
            });
        }
        if (!["student", "organizer"].includes(role)) {
            return res.status(400).json({
                message: "Invalid user role",
            });
        }
        if (typeof password !== "string" || password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters",
            });
        }
        const selectedRole = role;
        const normalizedEmail = email.trim().toLowerCase();
        // Check whether the email already exists
        const existingUser = await User_1.default.findOne({
            email: normalizedEmail,
        }).select("+password");
        // EXISTING ACCOUNT: ADD ANOTHER ROLE
        if (existingUser) {
            const isPasswordValid = await bcryptjs_1.default.compare(password, existingUser.password);
            if (!isPasswordValid) {
                return res.status(401).json({
                    message: "An account already exists with this email. Enter its existing password to add another role.",
                });
            }
            // Support older accounts without a roles array
            const currentRoles = existingUser.roles?.length
                ? existingUser.roles
                : [existingUser.role];
            if (currentRoles.includes(selectedRole)) {
                return res.status(409).json({
                    message: `You are already registered as a ${selectedRole}.`,
                });
            }
            // Add the new role
            existingUser.roles = [...currentRoles, selectedRole];
            await existingUser.save();
            const token = generateToken(existingUser._id.toString(), selectedRole);
            return res.status(200).json({
                message: `Successfully added ${selectedRole} role to your account.`,
                token,
                user: {
                    id: existingUser._id,
                    name: existingUser.name,
                    email: existingUser.email,
                    role: selectedRole,
                    roles: existingUser.roles,
                    department: existingUser.department,
                },
            });
        }
        // NEW ACCOUNT REGISTRATION
        const hashedPassword = await bcryptjs_1.default.hash(password, 12);
        const user = await User_1.default.create({
            name,
            email: normalizedEmail,
            password: hashedPassword,
            role: selectedRole,
            roles: [selectedRole],
            department,
        });
        const token = generateToken(user._id.toString(), selectedRole);
        return res.status(201).json({
            message: "Registration successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: selectedRole,
                roles: user.roles,
                department: user.department,
            },
        });
    }
    catch (error) {
        console.error("Registration error:", error);
        return res.status(500).json({
            message: "Registration failed",
        });
    }
};
exports.register = register;
// STUDENT / ORGANIZER LOGIN
const login = async (req, res) => {
    try {
        const { email, password, role } = req.body;
        if (!email || !password || !role) {
            return res.status(400).json({
                message: "Email, password and role are required",
            });
        }
        if (!["student", "organizer"].includes(role)) {
            return res.status(400).json({
                message: "Invalid user role",
            });
        }
        const selectedRole = role;
        // Find account using email only
        const user = await User_1.default.findOne({
            email: email.trim().toLowerCase(),
        }).select("+password");
        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password",
            });
        }
        // Verify password
        const isPasswordValid = await bcryptjs_1.default.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid email or password",
            });
        }
        // Support existing accounts without roles array
        const userRoles = user.roles?.length
            ? user.roles
            : [user.role];
        // Verify selected role
        if (!userRoles.includes(selectedRole)) {
            return res.status(403).json({
                message: `You are not registered as a ${selectedRole}.`,
            });
        }
        // Generate token for the selected role
        const token = generateToken(user._id.toString(), selectedRole);
        return res.status(200).json({
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: selectedRole,
                roles: userRoles,
                department: user.department,
            },
        });
    }
    catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({
            message: "Login failed",
        });
    }
};
exports.login = login;
