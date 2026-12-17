import { rateLimit } from "express-rate-limit";

export const complaintTrackingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 30, // Maximum 30 requests per IP per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many tracking attempts. Please try again after 15 minutes."
  }
});
