import { Router } from "express";
import {
  registerForWorkshop,
  getWorkshopParticipants,
  getMyRegistrations,
  checkInToWorkshop,
  verifyPresence,
  checkOutFromWorkshop,
  resetMyWorkshopRegistration,
  setManualAttendance,
} from "../controllers/registrationController";

import { protect } from "../middleware/authMiddleware";
import { allowRoles } from "../middleware/roleMiddleware";

const router = Router();

// Student registration
router.post(
  "/:workshopId",
  protect,
  allowRoles("student"),
  registerForWorkshop
);

// Student GPS check-in
router.post(
  "/:workshopId/check-in",
  protect,
  allowRoles("student"),
  checkInToWorkshop
);

// Student periodic GPS presence verification
router.post(
  "/:workshopId/verify-presence",
  protect,
  allowRoles("student"),
  verifyPresence
);

// Organizer participants
router.get(
  "/workshop/:workshopId",
  protect,
  allowRoles("organizer"),
  getWorkshopParticipants
);

// Organizer manual attendance entry
router.patch(
  "/workshop/:workshopId/:registrationId/manual-attendance",
  protect,
  allowRoles("organizer"),
  setManualAttendance
);

// Student registrations
router.get(
  "/my-registrations",
  protect,
  allowRoles("student"),
  getMyRegistrations
);

// Student GPS check-out
router.post(
  "/:workshopId/check-out",
  protect,
  allowRoles("student"),
  checkOutFromWorkshop
);

// Student test registration reset
router.delete(
  "/:workshopId/reset-test-registration",
  protect,
  allowRoles("student"),
  resetMyWorkshopRegistration
);

export default router;
