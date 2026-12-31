import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User";
import { AuthRequest } from "../middleware/authMiddleware";

type UserRole = "student" | "organizer";

// GENERATE JWT TOKEN
const generateToken = (userId: string, role: UserRole): string => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is missing in .env");
  }

  return jwt.sign(
    { userId, role },
    secret,
    { expiresIn: "7d" }
  );
};

// CHECK DUPLICATE KEY ERROR
const isDuplicateKeyError = (error: unknown): boolean => {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
};

// STUDENT / ORGANIZER REGISTRATION
export const register = async (req: Request, res: Response) => {
  try {
    const {
      name,
      email,
      password,
      role,
      department,
      usn,
    } = req.body;

    // REQUIRED FIELDS
    if (!name || !email || !password || !role) {
      return res.status(400).json({
        message: "Please provide all required fields",
      });
    }

    // VALIDATE ROLE
    if (!["student", "organizer"].includes(role)) {
      return res.status(400).json({
        message: "Invalid user role",
      });
    }

    // VALIDATE PASSWORD
    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters",
      });
    }

    const selectedRole = role as UserRole;
    const normalizedEmail = email.trim().toLowerCase();

    // NORMALIZE USN
    const normalizedUSN =
      typeof usn === "string"
        ? usn.trim().toUpperCase()
        : "";

    // USN REQUIRED FOR STUDENTS
    if (selectedRole === "student" && !normalizedUSN) {
      return res.status(400).json({
        message: "USN is required for student registration",
      });
    }

    // CHECK EXISTING EMAIL
    const existingUser = await User.findOne({
      email: normalizedEmail,
    }).select("+password");

    // EXISTING ACCOUNT: ADD ANOTHER ROLE
    if (existingUser) {
      const isPasswordValid = await bcrypt.compare(
        password,
        existingUser.password
      );

      if (!isPasswordValid) {
        return res.status(401).json({
          message:
            "An account already exists with this email. Enter its existing password to add another role.",
        });
      }

      const currentRoles: UserRole[] =
        existingUser.roles?.length
          ? existingUser.roles
          : [existingUser.role];

      if (currentRoles.includes(selectedRole)) {
        return res.status(409).json({
          message: `You are already registered as a ${selectedRole}.`,
        });
      }

      // ADD USN WHEN ADDING STUDENT ROLE
      if (selectedRole === "student") {
        const duplicateUSN = await User.findOne({
          usn: normalizedUSN,
          _id: { $ne: existingUser._id },
        });

        if (duplicateUSN) {
          return res.status(409).json({
            message: "This USN is already registered",
          });
        }

        existingUser.usn = normalizedUSN;
      }

      // ADD NEW ROLE
      existingUser.roles = [...currentRoles, selectedRole];

      await existingUser.save();

      const token = generateToken(
        existingUser._id.toString(),
        selectedRole
      );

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
          usn: existingUser.usn,
        },
      });
    }

    // CHECK DUPLICATE USN
    if (selectedRole === "student") {
      const existingUSN = await User.findOne({
        usn: normalizedUSN,
      });

      if (existingUSN) {
        return res.status(409).json({
          message: "This USN is already registered",
        });
      }
    }

    // NEW ACCOUNT REGISTRATION
    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: selectedRole,
      roles: [selectedRole],
      department,
      ...(selectedRole === "student" && {
        usn: normalizedUSN,
      }),
    });

    const token = generateToken(
      user._id.toString(),
      selectedRole
    );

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
        usn: user.usn,
      },
    });

  } catch (error) {
    console.error("Registration error:", error);

    if (isDuplicateKeyError(error)) {
      return res.status(409).json({
        message: "Email or USN is already registered",
      });
    }

    return res.status(500).json({
      message: "Registration failed",
    });
  }
};


// STUDENT / ORGANIZER LOGIN
export const login = async (req: Request, res: Response) => {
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

    const selectedRole = role as UserRole;

    // FIND ACCOUNT
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // VERIFY PASSWORD
    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const userRoles: UserRole[] =
      user.roles?.length
        ? user.roles
        : [user.role];

    // VERIFY ROLE
    if (!userRoles.includes(selectedRole)) {
      return res.status(403).json({
        message: `You are not registered as a ${selectedRole}.`,
      });
    }

    // CHECK WHETHER STUDENT NEEDS USN
    const requiresUSN =
      selectedRole === "student" && !user.usn;

    // IMPORTANT:
    // Generate token even if USN is missing.
    // This allows existing students to access their profile.

    const token = generateToken(
      user._id.toString(),
      selectedRole
    );

    return res.status(200).json({
      message: "Login successful",
      token,
      requiresUSN,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: selectedRole,
        roles: userRoles,
        department: user.department,
        usn: user.usn || "",
      },
    });

  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Login failed",
    });
  }
};


// GET LOGGED-IN USER PROFILE
export const getMe = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;

    const user = await User.findById(
      authReq.user?.userId
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json({
      message: "Profile fetched successfully",
      user,
    });

  } catch (error) {
    console.error("Get profile error:", error);

    return res.status(500).json({
      message: "Failed to fetch profile",
    });
  }
};


// UPDATE USER PROFILE
export const updateProfile = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const userId = authReq.user?.userId;

    const {
      name,
      phone,
      dateOfBirth,
      gender,
      department,
      usn,
      studentId,
      college,
      semester,
      academicYear,
      profilePicture,
    } = req.body;

    const allowedUpdates: Record<string, unknown> = {
      name,
      phone,
      dateOfBirth,
      gender,
      department,
      usn,
      studentId,
      college,
      semester,
      academicYear,
      profilePicture,
    };

    const updates = Object.fromEntries(
      Object.entries(allowedUpdates).filter(
        ([, value]) => value !== undefined
      )
    );

    // VALIDATE NAME
    if (typeof name === "string" && !name.trim()) {
      return res.status(400).json({
        message: "Name cannot be empty",
      });
    }

    // VALIDATE PHONE
    if (
      phone !== undefined &&
      phone !== "" &&
      (typeof phone !== "string" ||
        !/^[0-9+\-\s()]{7,20}$/.test(phone))
    ) {
      return res.status(400).json({
        message: "Invalid phone number",
      });
    }

    // VALIDATE SEMESTER
    if (
      semester !== undefined &&
      semester !== "" &&
      (!Number.isInteger(Number(semester)) ||
        Number(semester) < 1 ||
        Number(semester) > 12)
    ) {
      return res.status(400).json({
        message: "Semester must be between 1 and 12",
      });
    }

    // VALIDATE DATE OF BIRTH
    if (dateOfBirth !== undefined && dateOfBirth !== "") {
      const dob = new Date(dateOfBirth);

      if (Number.isNaN(dob.getTime()) || dob > new Date()) {
        return res.status(400).json({
          message: "Invalid date of birth",
        });
      }

      updates.dateOfBirth = dob;
    } else if (dateOfBirth === "") {
      updates.dateOfBirth = undefined;
    }

    if (name !== undefined) {
      updates.name = String(name).trim();
    }

    // FIND CURRENT USER
    const currentUser = await User.findById(userId);

    if (!currentUser) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const isStudent =
      currentUser.role === "student" ||
      currentUser.roles?.includes("student");

    // USN VALIDATION FOR STUDENT ACCOUNTS
    if (isStudent) {
      const normalizedUSN =
        typeof usn === "string"
          ? usn.trim().toUpperCase()
          : currentUser.usn;

      if (!normalizedUSN) {
        return res.status(400).json({
          message: "USN is required for student accounts",
        });
      }

      // CHECK DUPLICATE USN
      const duplicateUSN = await User.findOne({
        usn: normalizedUSN,
        _id: { $ne: userId },
      });

      if (duplicateUSN) {
        return res.status(409).json({
          message: "This USN is already registered",
        });
      }

      updates.usn = normalizedUSN;

    } else {
      // USN NOT EDITABLE FOR ORGANIZER-ONLY ACCOUNTS
      delete updates.usn;
    }

    // UPDATE PROFILE
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json({
      message: "Profile updated successfully",
      user,
    });

  } catch (error) {
    console.error("Update profile error:", error);

    if (isDuplicateKeyError(error)) {
      return res.status(409).json({
        message: "This USN is already registered",
      });
    }

    return res.status(500).json({
      message: "Failed to update profile",
    });
  }
};


// CHANGE PASSWORD
export const changePassword = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const userId = authReq.user?.userId;

    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Current password and new password are required",
      });
    }

    if (
      typeof newPassword !== "string" ||
      newPassword.length < 8
    ) {
      return res.status(400).json({
        message: "New password must contain at least 8 characters",
      });
    }

    const user = await User.findById(userId).select("+password");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const isValid = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isValid) {
      return res.status(400).json({
        message: "Current password is incorrect",
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);

    await user.save();

    return res.status(200).json({
      message: "Password changed successfully",
    });

  } catch (error) {
    console.error("Change password error:", error);

    return res.status(500).json({
      message: "Failed to change password",
    });
  }
};