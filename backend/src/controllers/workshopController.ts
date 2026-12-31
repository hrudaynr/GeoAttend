import { Request, Response } from "express";
import mongoose from "mongoose";
import Workshop from "../models/Workshop";
import Registration from "../models/Registration";
import { AuthRequest } from "../middleware/authMiddleware";

const ATTENDANCE_THRESHOLD = 65;
const IST_OFFSET_MINUTES = 330;

// Convert workshop date and time into an IST-based UTC timestamp.
// This matches the timezone calculation in registrationController.ts.
const getWorkshopDateTime = (date: Date, time: string): Date => {
  const [hours, minutes] = time.split(":").map(Number);

  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();

  return new Date(
    Date.UTC(year, month, day, hours, minutes) -
      IST_OFFSET_MINUTES * 60 * 1000
  );
};

// Get scheduled start and end timestamps.
// Supports workshops that cross midnight.
const getWorkshopTimes = (workshop: any) => {
  const start = getWorkshopDateTime(
    workshop.date,
    workshop.startTime
  );

  let end = getWorkshopDateTime(
    workshop.date,
    workshop.endTime
  );

  if (end <= start) {
    end = new Date(end.getTime() + 24 * 60 * 60 * 1000);
  }

  return { start, end };
};

// Finalize attendance for all registered students.
const finalizeAttendance = async (
  workshop: any,
  endedAt: Date
) => {
  // Prevent duplicate finalization.
  if (workshop.attendanceFinalized) {
    return workshop;
  }

  const registrations = await Registration.find({
    workshop: workshop._id,
    status: "registered",
  });

  const { start: scheduledStart } = getWorkshopTimes(workshop);

  // Actual event duration, from scheduled start to actual end.
  const actualDuration = Math.max(
    1,
    (endedAt.getTime() - scheduledStart.getTime()) / 1000
  );

  for (const registration of registrations) {
    // Close active presence sessions at the last successful verification.
    const activeSession = registration.presenceSessions.find(
      (session: any) => !session.endedAt
    );

    if (activeSession) {
      activeSession.endedAt = activeSession.lastVerifiedAt;
    }

    // Close any active student attendance.
    if (registration.attendanceStatus === "checked_in") {
      registration.attendanceStatus = "checked_out";
      registration.checkOutAt = endedAt;
    }

    // Never credit more time than the actual event duration.
    const verifiedSeconds = Math.min(
      registration.totalVerifiedSeconds,
      actualDuration
    );

    const percentage = Math.min(
      100,
      Math.round((verifiedSeconds / actualDuration) * 100)
    );

    registration.attendancePercentage = percentage;

    // Organizer's manual decision takes precedence over GPS calculation.
    // Manual attendance does not modify verified GPS time or percentage.
    registration.finalAttendance =
      registration.manualAttendance?.status ??
      (percentage >= ATTENDANCE_THRESHOLD ? "present" : "absent");

    registration.attendanceFinalizedAt = endedAt;

    await registration.save();
  }

  workshop.eventStatus = "ended";
  workshop.endedAt = endedAt;
  workshop.attendanceFinalized = true;

  await workshop.save();

  return workshop;
};

// Automatically update workshop lifecycle.
const updateWorkshopLifecycle = async (workshop: any) => {
  if (
    workshop.eventStatus === "ended" ||
    workshop.attendanceFinalized
  ) {
    return workshop;
  }

  const now = new Date();
  const { start, end } = getWorkshopTimes(workshop);

  // Automatically end and finalize when scheduled end time is reached.
  if (now >= end) {
    await finalizeAttendance(workshop, end);
    return workshop;
  }

  // Activate workshop when scheduled start time is reached.
  if (now >= start && workshop.eventStatus === "scheduled") {
    workshop.eventStatus = "active";
    workshop.startedAt = now;

    await workshop.save();
  }

  return workshop;
};

// CREATE WORKSHOP
export const createWorkshop = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const {
      title,
      description,
      date,
      startTime,
      endTime,
      venue,
      latitude,
      longitude,
      radius,
      capacity,
    } = req.body;

    if (
      !title ||
      !description ||
      !date ||
      !startTime ||
      !endTime ||
      !venue ||
      latitude === undefined ||
      longitude === undefined
    ) {
      return res.status(400).json({
        message: "Please provide all required workshop details",
      });
    }

    if (
      !Number.isFinite(Number(latitude)) ||
      !Number.isFinite(Number(longitude)) ||
      Number(latitude) < -90 ||
      Number(latitude) > 90 ||
      Number(longitude) < -180 ||
      Number(longitude) > 180
    ) {
      return res.status(400).json({
        message: "Invalid geographical coordinates",
      });
    }

    if (new Date(date).toString() === "Invalid Date") {
      return res.status(400).json({
        message: "Invalid workshop date",
      });
    }

    const workshop = await Workshop.create({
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
      organizer: new mongoose.Types.ObjectId(authReq.user.userId),
    });

    return res.status(201).json({
      message: "Workshop created successfully",
      workshop,
    });
  } catch (error) {
    console.error("Create workshop error:", error);

    return res.status(500).json({
      message: "Unable to create workshop",
    });
  }
};

// GET ALL WORKSHOPS
export const getWorkshops = async (_req: Request, res: Response) => {
  try {
    const workshops = await Workshop.find().sort({ date: 1 });

    for (const workshop of workshops) {
      await updateWorkshopLifecycle(workshop);
    }

    return res.status(200).json({
      count: workshops.length,
      workshops,
    });
  } catch (error) {
    console.error("Get workshops error:", error);

    return res.status(500).json({
      message: "Unable to fetch workshops",
    });
  }
};

// GET ORGANIZER WORKSHOPS
export const getMyWorkshops = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const workshops = await Workshop.find({
      organizer: authReq.user.userId,
    }).sort({ date: 1 });

    for (const workshop of workshops) {
      await updateWorkshopLifecycle(workshop);
    }

    return res.status(200).json({
      count: workshops.length,
      workshops,
    });
  } catch (error) {
    console.error("Get organizer workshops error:", error);

    return res.status(500).json({
      message: "Unable to fetch your workshops",
    });
  }
};

// ORGANIZER: END WORKSHOP MANUALLY
export const endWorkshop = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const workshopId = Array.isArray(req.params.workshopId)
      ? req.params.workshopId[0]
      : req.params.workshopId;

    if (
      !workshopId ||
      !mongoose.Types.ObjectId.isValid(workshopId)
    ) {
      return res.status(400).json({
        message: "Invalid workshop ID",
      });
    }

    const workshop = await Workshop.findOne({
      _id: workshopId,
      organizer: authReq.user.userId,
    });

    if (!workshop) {
      return res.status(404).json({
        message: "Workshop not found",
      });
    }

    if (
      workshop.eventStatus === "ended" ||
      workshop.attendanceFinalized
    ) {
      return res.status(400).json({
        message: "This workshop has already ended",
      });
    }

    const now = new Date();
    const { start, end } = getWorkshopTimes(workshop);

    if (now < start) {
      return res.status(400).json({
        message: "You cannot end a workshop before its scheduled start time",
      });
    }

    // If scheduled end time has already passed, use scheduled end time.
    // Otherwise, use the organizer's actual manual end time.
    const actualEndTime = now >= end ? end : now;

    await finalizeAttendance(workshop, actualEndTime);

    return res.status(200).json({
      message: "Workshop ended and attendance finalized successfully",
      workshop,
    });
  } catch (error) {
    console.error("End workshop error:", error);

    return res.status(500).json({
      message: "Unable to end workshop",
    });
  }
};
