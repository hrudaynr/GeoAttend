import mongoose, { Document, Schema } from "mongoose";

export type EventStatus = "scheduled" | "active" | "ended";

export interface IWorkshop extends Document {
  title: string;
  description: string;
  date: Date;
  startTime: string;
  endTime: string;
  venue: string;
  latitude: number;
  longitude: number;
  radius: number;
  capacity: number;
  organizer: mongoose.Types.ObjectId;

  eventStatus: EventStatus;
  startedAt?: Date;
  endedAt?: Date;
  attendanceFinalized: boolean;

  createdAt: Date;
}

const workshopSchema = new Schema<IWorkshop>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    startTime: {
      type: String,
      required: true,
    },
    endTime: {
      type: String,
      required: true,
    },
    venue: {
      type: String,
      required: true,
    },
    latitude: {
      type: Number,
      required: true,
      min: -90,
      max: 90,
    },
    longitude: {
      type: Number,
      required: true,
      min: -180,
      max: 180,
    },
    radius: {
      type: Number,
      required: true,
      default: 100,
      min: 10,
    },
    capacity: {
      type: Number,
      required: true,
      default: 100,
      min: 1,
    },
    organizer: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    eventStatus: {
      type: String,
      enum: ["scheduled", "active", "ended"],
      default: "scheduled",
    },
    startedAt: {
      type: Date,
      default: null,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    attendanceFinalized: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const Workshop = mongoose.model<IWorkshop>(
  "Workshop",
  workshopSchema
);

export default Workshop;