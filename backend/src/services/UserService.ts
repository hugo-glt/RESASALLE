import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { UserRepository } from "../repositories/UserRepository";

export class UserService {
    async register(data: {
        firstname: string;
        email: string;
        password: string;
        id_roles: string;
    }) {
        if (typeof data?.email !== "string" || typeof data.password !== "string") {
            throw new Error("Invalid user data");
        }

        const existing = await UserRepository.findOne({ where: { email: data.email } });
        if (existing) throw new Error("Email already used");

        const hashedPassword = await bcrypt.hash(data.password, 10);
        const saved = await UserRepository.save({
            firstname: data.firstname,
            email: data.email,
            password: hashedPassword,
            role: { id_roles: data.id_roles },
        });

        const { password, ...safeUser } = saved;
        return safeUser;
    }
    // Aucun email n'est écrit dans les journaux : ce sont des données personnelles.
    // Même erreur pour un email inconnu et un mauvais mot de passe : on ne peut pas
    // deviner quels emails ont un compte.
    async login(data: { email: string; password: string }) {
        if (typeof data?.email !== "string" || typeof data?.password !== "string") {
            throw new Error("Invalid credentials");
    }

    const user = await UserRepository.findOne({
        where: { email: data.email },
        relations: { role: true },
    });

    if (!user) {
        throw new Error("Invalid credentials");
    }

    const ok = await bcrypt.compare(data.password, user.password);
        if (!ok) {
            throw new Error("Invalid credentials");
    }

        const token = jwt.sign(
            { id: user.id_users, role: user.role?.names },
            env.jwtSecret,
            { expiresIn: "8h" },
        );

        const { password, ...safeUser } = user;
        return { token, user: safeUser };
    }

    async getProfile(userId: number) {
        const user = await UserRepository.findOne({
            where: { id_users: userId },
            relations: { role: true },
        });
        if (!user) throw new Error("User not found");
        const { password, ...safeUser } = user;
        return safeUser;
    }

    async logout(res: any) {
        res.clearCookie("token");
        return { message: "Logged out successfully" };
    }
}