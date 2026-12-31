import express from "express";

import {
  createWorkshop,
  getWorkshops,
  getMyWorkshops,
  endWorkshop,
} from "../controllers/workshopController";

import { protect } from "../middleware/authMiddleware";
import { allowRoles } from "../middleware/roleMiddleware";

const router = express.Router();

// Anyone can view available workshops
router.get("/", getWorkshops);

// Organizer-only routes
router.post(
  "/",
  protect,
  allowRoles("organizer"),
  createWorkshop
);

router.get(
  "/my-workshops",
  protect,
  allowRoles("organizer"),
  getMyWorkshops
);

// Organizer can terminate their own workshop
router.patch(
  "/:workshopId/end",
  protect,
  allowRoles("organizer"),
  endWorkshop
);

export default router;