import { rateLimit } from "express-rate-limit";

// Freine les essais de mots de passe sur POST /login :
// au-delà de 5 échecs en 15 minutes depuis une même adresse IP,
// le serveur répond 429 (« trop de tentatives ») jusqu'à la fin des 15 minutes.
export const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes, en millisecondes
    limit: 5,
    // Une connexion réussie ne compte pas : seuls les échecs sont limités
    skipSuccessfulRequests: true,
    message: { message: "Too many login attempts, try again later" },
});
