import express from "express";
import registrationRoutes from "./routes/registrationRoutes";
import cors from "cors";
import authRoutes from "./routes/authRoutes";
import workshopRoutes from "./routes/workshopRoutes";

const app = express();

// Allowed frontend origins
const allowedOrigins = (
  process.env.CLIENT_URL || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an Origin header (e.g. server-to-server)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);

app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    message: "Welcome to GeoAttend API",
    status: "Running",
  });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/workshops", workshopRoutes);
app.use("/api/registrations", registrationRoutes);

export default app;