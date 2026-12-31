import { Request, Response, NextFunction } from "express";
import { AuthRequest } from "./authMiddleware";

export const allowRoles = (
  ...roles: Array<"student" | "organizer">
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const authReq = req as AuthRequest;

    if (!authReq.user) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }
console.log("USER ROLE:", authReq.user.role);
console.log("ALLOWED ROLES:", roles);
    if (!roles.includes(authReq.user.role)) {
      return res.status(403).json({
        message: "You do not have permission to access this resource",
      });
    }

    next();
  };
};