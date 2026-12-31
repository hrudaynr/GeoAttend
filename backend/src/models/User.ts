import mongoose, { Document, Schema } from "mongoose";

export type UserRole = "student" | "organizer";

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  roles: UserRole[];
  department?: string;

  // Personal information
  phone?: string;
  dateOfBirth?: Date;
  gender?: "male" | "female" | "other" | "prefer-not-to-say";
  profilePicture?: string;

  // Academic information
  usn?: string;
  studentId?: string;
  college?: string;
  semester?: number;
  academicYear?: string;

  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false,
    },

    role: {
      type: String,
      enum: ["student", "organizer"],
      required: true,
    },

    roles: {
      type: [
        {
          type: String,
          enum: ["student", "organizer"],
        },
      ],
      default: function () {
        return [this.role];
      },
    },

    department: {
      type: String,
      trim: true,
    },

    // Personal information
    phone: {
      type: String,
      trim: true,
    },

    dateOfBirth: {
      type: Date,
    },

    gender: {
      type: String,
      enum: ["male", "female", "other", "prefer-not-to-say"],
    },

    profilePicture: {
      type: String,
      trim: true,
    },

    // Academic information
    usn: {
  type: String,
  uppercase: true,
  trim: true,
  sparse: true,
  unique: true,
  required: function () {
    return (
      this.role === "student" ||
      this.roles?.includes("student")
    );
  },
},

    studentId: {
      type: String,
      trim: true,
    },

    college: {
      type: String,
      trim: true,
    },

    semester: {
      type: Number,
      min: 1,
      max: 12,
    },

    academicYear: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model<IUser>("User", userSchema);

export default User;
