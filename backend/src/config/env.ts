import dotenv from "dotenv";

dotenv.config();

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error("JWT_SECRET is missing in .env");

export const env = {
    // Même port par défaut que le frontend (frontend/src/api/client.ts)
    port: process.env.PORT || 8000,
    jwtSecret,
    frontUrl: process.env.FRONT_URL || "http://localhost:5173",
};