import { Request, Response } from "express";
import mongoose from "mongoose";

import Registration from "../models/Registration";
import Workshop from "../models/Workshop";

// ==========================================
// HELPER: CALCULATE DISTANCE USING HAVERSINE
// ==========================================

const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const earthRadius = 6371000;

  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadius * c;
};

// ==========================================
// HELPER: GET WORKSHOP TIME WINDOW
// Assumes workshop times are in Asia/Kolkata.
// ==========================================

const getWorkshopTime = (
  workshopDate: Date,
  time: string
): Date => {
  const [hours, minutes] = time.split(":").map(Number);

  const year = workshopDate.getUTCFullYear();
  const month = workshopDate.getUTCMonth();
  const day = workshopDate.getUTCDate();

  return new Date(
    Date.UTC(year, month, day, hours, minutes) - 330 * 60 * 1000
  );
};

// ==========================================
// HELPER: VALIDATE GPS LOCATION
// ==========================================

const validateLocation = (
  latitude: unknown,
  longitude: unknown,
  accuracy: unknown
): boolean => {
  return (
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    typeof accuracy === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Number.isFinite(accuracy) &&
latitude >= -90 &&
latitude <= 90 &&
longitude >= -180 &&
longitude <= 180 &&
accuracy >= 0 &&
accuracy <= 200
  );
};

// ==========================================
// REGISTER STUDENT FOR A WORKSHOP
// ==========================================

export const registerForWorkshop = async (
  req: Request,
  res: Response
) => {
  try {
    const authReq = req as any;
    const studentId = authReq.user?.userId;
    const workshopId = String(req.params.workshopId);

    if (!studentId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(workshopId)) {
      return res.status(400).json({
        message: "Invalid workshop ID",
      });
    }

    const workshop = await Workshop.findById(workshopId);

    if (!workshop) {
      return res.status(404).json({
        message: "Workshop not found",
      });
    }

    const existingRegistration = await Registration.findOne({
      student: studentId,
      workshop: workshopId,
    });

    if (existingRegistration?.status === "registered") {
      return res.status(409).json({
        message: "You are already registered for this workshop",
      });
    }

    const registeredCount = await Registration.countDocuments({
      workshop: workshopId,
      status: "registered",
    });

    if (registeredCount >= workshop.capacity) {
      return res.status(400).json({
        message: "Workshop capacity is full",
      });
    }

    let registration;

    if (existingRegistration) {
      existingRegistration.status = "registered";
      existingRegistration.registeredAt = new Date();

      registration = await existingRegistration.save();
    } else {
      registration = await Registration.create({
        student: studentId,
        workshop: workshopId,
      });
    }

    return res.status(201).json({
      message: "Successfully registered for workshop",
      registration,
    });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You are already registered for this workshop",
      });
    }

    console.error("Workshop registration error:", error);

    return res.status(500).json({
      message: "Unable to register for workshop",
    });
  }
};

// ==========================================
// GPS CHECK-IN
// STUDENT ONLY
// ==========================================

export const checkInToWorkshop = async (
  req: Request,
  res: Response
) => {
  try {
    const authReq = req as any;
    const studentId = authReq.user?.userId;
    const workshopId = String(req.params.workshopId);

    const { latitude, longitude, accuracy } = req.body;

    if (!studentId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(workshopId)) {
      return res.status(400).json({
        message: "Invalid workshop ID",
      });
    }

    if (!validateLocation(latitude, longitude, accuracy)) {
      return res.status(400).json({
        message: "Invalid GPS coordinates or insufficient GPS accuracy",
      });
    }

    const workshop = await Workshop.findById(workshopId);

    if (!workshop) {
      return res.status(404).json({
        message: "Workshop not found",
      });
    }

    const registration = await Registration.findOne({
      student: studentId,
      workshop: workshopId,
      status: "registered",
    });

    if (!registration) {
      return res.status(403).json({
        message: "You must register for this workshop before checking in",
      });
    }

    if (registration.attendanceStatus === "checked_in") {
      return res.status(409).json({
        message: "You are already checked in",
      });
    }

    // A student may be checked into only one active workshop at a time.
    // Registrations for other workshops are still allowed.
    const otherCheckedInRegistration = await Registration.findOne({
      student: studentId,
      workshop: { $ne: workshopId },
      status: "registered",
      attendanceStatus: "checked_in",
    }).populate(
      "workshop",
      "title eventStatus attendanceFinalized date endTime"
    );

    if (otherCheckedInRegistration) {
      const activeWorkshop: any = otherCheckedInRegistration.workshop;

      // Ignore stale check-in records for workshops that have already ended
      // or passed their scheduled end time.
      const activeWorkshopEnd =
        activeWorkshop?.date && activeWorkshop?.endTime
          ? getWorkshopTime(activeWorkshop.date, activeWorkshop.endTime)
          : null;

      const workshopHasEnded =
        !activeWorkshop ||
        activeWorkshop.eventStatus === "ended" ||
        activeWorkshop.attendanceFinalized === true ||
        (activeWorkshopEnd !== null && new Date() > activeWorkshopEnd);

      if (!workshopHasEnded) {
        return res.status(409).json({
          message: `You are already checked into "${activeWorkshop.title}". Please check out before joining another workshop.`,
          activeWorkshop: {
            id: activeWorkshop._id,
            title: activeWorkshop.title,
          },
        });
      }
    }

    const workshopStart = getWorkshopTime(
      workshop.date,
      workshop.startTime
    );

    const workshopEnd = getWorkshopTime(
      workshop.date,
      workshop.endTime
    );

    const now = new Date();

    const allowedCheckInStart = new Date(
      workshopStart.getTime() - 15 * 60 * 1000
    );

    if (now < allowedCheckInStart) {
      return res.status(400).json({
        message: "Check-in is not open yet",
        checkInOpensAt: allowedCheckInStart,
      });
    }

    if (now > workshopEnd) {
      return res.status(400).json({
        message: "Workshop has already ended. Check-in is closed.",
      });
    }

    const distance = calculateDistance(
      workshop.latitude,
      workshop.longitude,
      latitude,
      longitude
    );

    if (distance > workshop.radius) {
      return res.status(403).json({
        message: "You are outside the workshop geofence",
        distance: Math.round(distance),
        allowedRadius: workshop.radius,
        messageDetail: `Move within ${workshop.radius} metres of the workshop venue.`,
      });
    }

    // Record successful check-in and initial GPS monitoring state.
    registration.attendanceStatus = "checked_in";
    registration.checkInAt = now;
    registration.checkOutAt = undefined;

    registration.lastKnownLatitude = latitude;
    registration.lastKnownLongitude = longitude;
    registration.lastLocationVerifiedAt = now;
    registration.lastKnownDistanceMeters = Math.round(distance);
    registration.lastGpsAccuracyMeters = accuracy;
    registration.geofenceStatus = "inside";

    registration.presenceSessions.push({
      startedAt: now,
      lastVerifiedAt: now,
      verifiedSeconds: 0,
    });

    await registration.save();

    return res.status(200).json({
      message: "Successfully checked in!",
      attendanceStatus: registration.attendanceStatus,
      checkInAt: now,
      distance: Math.round(distance),
      allowedRadius: workshop.radius,
    });
  } catch (error) {
    console.error("Workshop check-in error:", error);

    return res.status(500).json({
      message: "Unable to check in",
    });
  }
};

// ==========================================
// PERIODIC GPS PRESENCE VERIFICATION
// STUDENT ONLY
// ==========================================

export const verifyPresence = async (
  req: Request,
  res: Response
) => {
  try {
    const authReq = req as any;
    const studentId = authReq.user?.userId;
    const workshopId = String(req.params.workshopId);

    const { latitude, longitude, accuracy } = req.body;

    if (!studentId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(workshopId)) {
      return res.status(400).json({
        message: "Invalid workshop ID",
      });
    }

    if (!validateLocation(latitude, longitude, accuracy)) {
      return res.status(400).json({
        message: "Invalid GPS coordinates or insufficient GPS accuracy",
      });
    }

    const workshop = await Workshop.findById(workshopId);

    if (!workshop) {
      return res.status(404).json({
        message: "Workshop not found",
      });
    }

    const registration = await Registration.findOne({
      student: studentId,
      workshop: workshopId,
      status: "registered",
    });

    if (!registration) {
      return res.status(404).json({
        message: "Registration not found",
      });
    }

    if (registration.attendanceStatus !== "checked_in") {
      return res.status(400).json({
        message: "You must check in before verifying your presence",
      });
    }

    const now = new Date();

    const workshopEnd = getWorkshopTime(
      workshop.date,
      workshop.endTime
    );

    if (now > workshopEnd) {
      return res.status(400).json({
        message: "Workshop has ended",
      });
    }

    const activeSession =
      registration.presenceSessions[
        registration.presenceSessions.length - 1
      ];

    if (!activeSession || activeSession.endedAt) {
      return res.status(400).json({
        message: "No active attendance session found",
      });
    }

    // Calculate distance from workshop location.
    const distance = calculateDistance(
      workshop.latitude,
      workshop.longitude,
      latitude,
      longitude
    );

    // Persist the latest GPS observation for the organizer's live monitor.
    // This records the location status but does not itself add attendance time.
    registration.lastKnownLatitude = latitude;
    registration.lastKnownLongitude = longitude;
    registration.lastLocationVerifiedAt = now;
    registration.lastKnownDistanceMeters = Math.round(distance);
    registration.lastGpsAccuracyMeters = accuracy;

    // If outside the geofence, do not count the interval.
    // Reset the timestamp to prevent outside time being credited.
    if (distance > workshop.radius) {
      registration.geofenceStatus = "outside";
      activeSession.lastVerifiedAt = now;

      await registration.save();

      return res.status(403).json({
        message: "You are outside the workshop geofence",
        distance: Math.round(distance),
        allowedRadius: workshop.radius,
        verifiedSecondsAdded: 0,
        totalVerifiedSeconds: registration.totalVerifiedSeconds,
      });
    }

    registration.geofenceStatus = "inside";

    // Calculate time since the previous verification.
    const previousVerification = new Date(
      activeSession.lastVerifiedAt
    );

    const elapsedSeconds = Math.floor(
      (now.getTime() - previousVerification.getTime()) / 1000
    );

    if (elapsedSeconds <= 0) {
      return res.status(429).json({
        message: "Please wait before verifying again",
      });
    }

    let verifiedSecondsAdded = 0;

    // Only count intervals of 120 seconds or less.
    // Longer gaps are not counted.
    if (elapsedSeconds <= 120) {
      verifiedSecondsAdded = elapsedSeconds;

      activeSession.verifiedSeconds += verifiedSecondsAdded;

      registration.totalVerifiedSeconds += verifiedSecondsAdded;
    }

    // Update last successful GPS verification time.
    activeSession.lastVerifiedAt = now;

    await registration.save();

    return res.status(200).json({
      message: "Presence verified successfully",

      distance: Math.round(distance),

      elapsedSeconds,

      verifiedSecondsAdded,

      totalVerifiedSeconds: registration.totalVerifiedSeconds,

      sessionVerifiedSeconds: activeSession.verifiedSeconds,

      attendanceStatus: registration.attendanceStatus,
      geofenceStatus: registration.geofenceStatus,
      lastLocationVerifiedAt: registration.lastLocationVerifiedAt,
    });
  } catch (error) {
    console.error("Presence verification error:", error);

    return res.status(500).json({
      message: "Unable to verify presence",
    });
  }
};

// ==========================================
// GET PARTICIPANTS OF A WORKSHOP
// ORGANIZER ONLY
// ==========================================

export const getWorkshopParticipants = async (
  req: Request,
  res: Response
) => {
  try {
    const authReq = req as any;
    const organizerId = authReq.user?.userId;
    const workshopId = String(req.params.workshopId);

    if (!organizerId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(workshopId)) {
      return res.status(400).json({
        message: "Invalid workshop ID",
      });
    }

    const workshop = await Workshop.findOne({
      _id: workshopId,
      organizer: organizerId,
    });

    if (!workshop) {
      return res.status(404).json({
        message: "Workshop not found or access denied",
      });
    }

    const registrations = await Registration.find({
      workshop: workshopId,
      status: "registered",
    })
      .populate("student", "name email department usn")
      .sort({ registeredAt: -1 });

    return res.status(200).json({
      workshop: {
        id: workshop._id,
        title: workshop.title,
        capacity: workshop.capacity,
        latitude: workshop.latitude,
        longitude: workshop.longitude,
        radius: workshop.radius,
      },
      count: registrations.length,
      participants: registrations,
    });
  } catch (error) {
    console.error("Get participants error:", error);

    return res.status(500).json({
      message: "Unable to fetch participants",
    });
  }
};

// ==========================================
// 
// ==========================================
// ORGANIZER MANUAL ATTENDANCE OVERRIDE
// Used when GPS check-in or server issues prevent attendance recording.
// Does not modify GPS-verified time or presence sessions.
// ==========================================

export const setManualAttendance = async (
  req: Request,
  res: Response
) => {
  try {
    const authReq = req as any;
    const organizerId = authReq.user?.userId;
    const workshopId = String(req.params.workshopId);
    const registrationId = String(req.params.registrationId);

    const status = String(req.body.status ?? "").toLowerCase();
    const reason =
      typeof req.body.reason === "string" ? req.body.reason.trim() : "";

    if (!organizerId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    if (
      !mongoose.Types.ObjectId.isValid(workshopId) ||
      !mongoose.Types.ObjectId.isValid(registrationId)
    ) {
      return res.status(400).json({
        message: "Invalid workshop or registration ID",
      });
    }

    if (status !== "present" && status !== "absent") {
      return res.status(400).json({
        message: "Attendance status must be present or absent",
      });
    }

    if (reason.length < 3 || reason.length > 500) {
      return res.status(400).json({
        message: "Please provide a reason between 3 and 500 characters",
      });
    }

    // Confirm that the workshop belongs to the logged-in organizer.
    const workshop = await Workshop.findOne({
      _id: workshopId,
      organizer: organizerId,
    });

    if (!workshop) {
      return res.status(404).json({
        message: "Workshop not found or access denied",
      });
    }

    const registration = await Registration.findOne({
      _id: registrationId,
      workshop: workshopId,
      status: "registered",
    });

    if (!registration) {
      return res.status(404).json({
        message: "Registered student record not found",
      });
    }

    const previousStatus = registration.finalAttendance ?? "pending";
    const markedAt = new Date();
    const organizerObjectId = new mongoose.Types.ObjectId(String(organizerId));

    registration.manualAttendance = {
      status,
      reason,
      markedBy: organizerObjectId,
      markedAt,
    };

    registration.finalAttendance = status;

    registration.attendanceHistory.push({
      from: previousStatus,
      to: status,
      reason,
      changedBy: organizerObjectId,
      changedAt: markedAt,
    });

    // Deliberately leave GPS time, presence sessions, check-in/out times,
    // and attendance finalization timestamps unchanged.
    await registration.save();

    return res.status(200).json({
      message: `Attendance manually marked ${status}`,
      registration: {
        _id: registration._id,
        finalAttendance: registration.finalAttendance,
        attendancePercentage: registration.attendancePercentage,
        manualAttendance: registration.manualAttendance,
        attendanceHistory: registration.attendanceHistory,
        attendanceFinalizedAt: registration.attendanceFinalizedAt,
      },
    });
  } catch (error) {
    console.error("Manual attendance update error:", error);

    return res.status(500).json({
      message: "Unable to update manual attendance",
    });
  }
};

// GET LOGGED-IN STUDENT REGISTRATIONS
// ==========================================

export const getMyRegistrations = async (
  req: Request,
  res: Response
) => {
  try {
    const authReq = req as any;
    const studentId = authReq.user?.userId;

    if (!studentId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const registrations = await Registration.find({
      student: studentId,
      status: "registered",
    })
      .populate("workshop")
      .sort({ registeredAt: -1 });

    return res.status(200).json({
      count: registrations.length,
      registrations,
    });
  } catch (error) {
    console.error("Get student registrations error:", error);

    return res.status(500).json({
      message: "Unable to fetch your registrations",
    });
  }
};

// ==========================================
// GPS CHECK-OUT
// STUDENT ONLY
// ==========================================
export const checkOutFromWorkshop = async (
  req: Request,
  res: Response
) => {
  try {
    const authReq = req as any;
    const studentId = authReq.user?.userId;
    const workshopId = String(req.params.workshopId);

    if (!studentId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(workshopId)) {
      return res.status(400).json({
        message: "Invalid workshop ID",
      });
    }

    const registration = await Registration.findOne({
      student: studentId,
      workshop: workshopId,
      status: "registered",
    });

    if (!registration) {
      return res.status(404).json({
        message: "Registration not found",
      });
    }

    if (registration.attendanceStatus !== "checked_in") {
      return res.status(400).json({
        message: "You are not currently checked in",
      });
    }

    const now = new Date();

    const activeSession =
      registration.presenceSessions[
        registration.presenceSessions.length - 1
      ];

    if (!activeSession || activeSession.endedAt) {
      return res.status(400).json({
        message: "No active attendance session found",
      });
    }

    // Close session without crediting unverified time.
    activeSession.endedAt = activeSession.lastVerifiedAt;

    registration.attendanceStatus = "checked_out";
    registration.checkOutAt = now;

    await registration.save();

    return res.status(200).json({
      message: "Successfully checked out",
      attendanceStatus: registration.attendanceStatus,
      checkOutAt: now,
      totalVerifiedSeconds: registration.totalVerifiedSeconds,
    });
  } catch (error) {
    console.error("Workshop checkout error:", error);

    return res.status(500).json({
      message: "Unable to check out",
    });
  }
};


// ==========================================
// RESET OWN COMPLETED REGISTRATION
// DEVELOPMENT TESTING ONLY
// Deletes only the logged-in student's checked-out registration.
// The student can then register again through the normal UI.
// ==========================================

export const resetMyWorkshopRegistration = async (
  req: Request,
  res: Response
) => {
  try {
    // Never expose this destructive testing helper in production.
    if (process.env.NODE_ENV === "production") {
      return res.status(403).json({
        message: "Registration reset is disabled in production",
      });
    }

    const authReq = req as any;
    const studentId = authReq.user?.userId;
    const workshopId = String(req.params.workshopId);

    if (!studentId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(workshopId)) {
      return res.status(400).json({
        message: "Invalid workshop ID",
      });
    }

    const registration = await Registration.findOne({
      student: studentId,
      workshop: workshopId,
      status: "registered",
    });

    if (!registration) {
      return res.status(404).json({
        message: "Your registration was not found",
      });
    }

    if (registration.attendanceStatus !== "checked_out") {
      return res.status(409).json({
        message: "You can reset only a completed, checked-out registration",
      });
    }

    await Registration.deleteOne({ _id: registration._id });

    return res.status(200).json({
      message:
        "Test registration reset successfully. You can now register again.",
    });
  } catch (error) {
    console.error("Registration reset error:", error);

    return res.status(500).json({
      message: "Unable to reset registration",
    });
  }
};
