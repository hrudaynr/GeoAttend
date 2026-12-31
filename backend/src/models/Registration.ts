import mongoose, { Document, Schema } from "mongoose";

export type RegistrationStatus = "registered" | "cancelled";

export type AttendanceStatus =
  | "not_checked_in"
  | "checked_in"
  | "checked_out";

export type GeofenceStatus = "inside" | "outside" | "unknown";

export type FinalAttendance = "pending" | "present" | "absent";

export interface IPresenceSession {
  startedAt: Date;
  lastVerifiedAt: Date;
  endedAt?: Date;
  verifiedSeconds: number;
}

export interface IManualAttendance {
  status: "present" | "absent";
  reason: string;
  markedBy: mongoose.Types.ObjectId;
  markedAt: Date;
}

export interface IAttendanceHistory {
  from: FinalAttendance;
  to: "present" | "absent";
  reason: string;
  changedBy: mongoose.Types.ObjectId;
  changedAt: Date;
}

export interface IRegistration extends Document {
  student: mongoose.Types.ObjectId;
  workshop: mongoose.Types.ObjectId;

  status: RegistrationStatus;
  registeredAt: Date;

  attendanceStatus: AttendanceStatus;
  checkInAt?: Date;
  checkOutAt?: Date;

  totalVerifiedSeconds: number;
  presenceSessions: IPresenceSession[];

  lastKnownLatitude?: number;
  lastKnownLongitude?: number;
  lastLocationVerifiedAt?: Date;
  lastKnownDistanceMeters?: number;
  lastGpsAccuracyMeters?: number;
  geofenceStatus: GeofenceStatus;

  // Final attendance result
  finalAttendance: FinalAttendance;
  attendancePercentage: number;
  attendanceFinalizedAt?: Date;

  // Organizer override. This never changes GPS-verified time.
  manualAttendance?: IManualAttendance;
  attendanceHistory: IAttendanceHistory[];

  createdAt: Date;
  updatedAt: Date;
}

const presenceSessionSchema = new Schema<IPresenceSession>(
  {
    startedAt: {
      type: Date,
      required: true,
    },
    lastVerifiedAt: {
      type: Date,
      required: true,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    verifiedSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

const manualAttendanceSchema = new Schema<IManualAttendance>(
  {
    status: {
      type: String,
      enum: ["present", "absent"],
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 500,
    },
    markedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    markedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: false }
);

const attendanceHistorySchema = new Schema<IAttendanceHistory>(
  {
    from: {
      type: String,
      enum: ["pending", "present", "absent"],
      required: true,
    },
    to: {
      type: String,
      enum: ["present", "absent"],
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 500,
    },
    changedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    changedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: false }
);

const registrationSchema = new Schema<IRegistration>(
  {
    student: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    workshop: {
      type: Schema.Types.ObjectId,
      ref: "Workshop",
      required: true,
    },

    status: {
      type: String,
      enum: ["registered", "cancelled"],
      default: "registered",
    },

    registeredAt: {
      type: Date,
      default: Date.now,
    },

    attendanceStatus: {
      type: String,
      enum: ["not_checked_in", "checked_in", "checked_out"],
      default: "not_checked_in",
    },

    checkInAt: {
      type: Date,
      default: null,
    },

    checkOutAt: {
      type: Date,
      default: null,
    },

    totalVerifiedSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },

    presenceSessions: {
      type: [presenceSessionSchema],
      default: [],
    },

    lastKnownLatitude: {
      type: Number,
      default: null,
    },

    lastKnownLongitude: {
      type: Number,
      default: null,
    },

    lastLocationVerifiedAt: {
      type: Date,
      default: null,
    },

    lastKnownDistanceMeters: {
      type: Number,
      default: null,
    },

    lastGpsAccuracyMeters: {
      type: Number,
      default: null,
    },

    geofenceStatus: {
      type: String,
      enum: ["inside", "outside", "unknown"],
      default: "unknown",
    },

    // Final attendance result
    finalAttendance: {
      type: String,
      enum: ["pending", "present", "absent"],
      default: "pending",
    },

    attendancePercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    attendanceFinalizedAt: {
      type: Date,
      default: null,
    },

    // Manual organizer decision and audit trail
    manualAttendance: {
      type: manualAttendanceSchema,
      default: undefined,
    },

    attendanceHistory: {
      type: [attendanceHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

registrationSchema.index(
  { student: 1, workshop: 1 },
  { unique: true }
);

const Registration = mongoose.model<IRegistration>(
  "Registration",
  registrationSchema
);

export default Registration;
