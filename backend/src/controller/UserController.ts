import type { Request, Response } from "express";
import { UserService } from "../services/UserService";
// or UserController.ts, need change

export class UserController {
    constructor(private userService = new UserService()) {}

    async register(req: Request, res: Response) {
        try {
            const user = await (
                this.userService as unknown as {
                    register: (body: Request["body"]) => Promise<unknown>;
                }
            ).register(req.body);
            return res.status(201).json({ message: "Created", data: user });
        } catch (error: any) {
            if (error?.message === "Email already used" || error?.code === "ER_DUP_ENTRY") {
                return res.status(409).json({ message: "Email already used" });
            }
            if (error?.message === "Invalid user data") {
                return res.status(400).json({ message: "Invalid user data" });
            }
            console.error("REGISTER ERROR:", error);
            return res.status(500).json({ message: "Server error" });
        }
    }

    async login(req: Request, res: Response) {
    try {
        const { token, user } = await this.userService.login(req.body);

        res.cookie("token", token, {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            maxAge: 1000 * 60 * 60 * 8,
        });

        return res.status(200).json({ message: "Login successful", user });
    } catch (error: any) {
        // Même message pour un email inconnu et un mauvais mot de passe
        if (error?.message === "Invalid credentials") {
            return res.status(401).json({ message: "Invalid credentials" });
        }
        console.error("LOGIN ERROR:", error);
        return res.status(500).json({ message: "Server error" });
    }
}

    async getProfile(req: Request, res: Response) {
        try {
            const userId = (req as any).user.id;
            const user = await this.userService.getProfile(userId);
            const safeUser = user;
            return res.status(200).json({ data: safeUser });
        } catch (error: any) {
            if (error?.message === "User not found") {
                return res.status(404).json({ message: "User not found" });
            }
            console.error("PROFILE ERROR:", error);
            return res.status(500).json({ message: "Server error" });
        }
    }

    async logout(req: Request, res: Response) {
        try {
            const result = await this.userService.logout(res);
            return res.status(200).json(result);
            res.clearCookie("token", {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            });
        } catch (_error) {
            return res.status(500).json({ message: "Logout failed" });
        }
    }
}
