import { describe, it, expect, jest, beforeAll, beforeEach } from "@jest/globals";
import bcrypt from "bcrypt";
import { UserService } from "../../src/services/UserService";

// Un faux dépôt remplace la base : on choisit l'utilisateur que findOne renvoie
const mockFindOne = jest.fn<(...args: any[]) => Promise<any>>();
jest.mock("../../src/repositories/UserRepository", () => ({
    UserRepository: { findOne: (...args: any[]) => mockFindOne(...args) },
}));

// La vraie config exige JWT_SECRET dans le .env : on donne une clé de test
jest.mock("../../src/config/env", () => ({
    env: { jwtSecret: "cle-de-test" },
}));

const service = new UserService();
const email = "prof@ecole.fr";
let storedUser: any;

beforeAll(async () => {
    // Comme en base : le mot de passe est enregistré haché
    storedUser = {
        id_users: 1,
        firstname: "Prof",
        email: email,
        password: await bcrypt.hash("bon-mot-de-passe", 10),
        role: { id_roles: "R2", names: "Teacher" },
    };
});

beforeEach(() => {
    jest.clearAllMocks();
});

describe("UserService.login", () => {
    it("connecte avec le bon mot de passe, sans renvoyer le mot de passe", async () => {
        mockFindOne.mockResolvedValueOnce({ ...storedUser });

        const result = await service.login({ email, password: "bon-mot-de-passe" });

        expect(typeof result.token).toBe("string");
        expect(result.user.email).toBe(email);
        expect(result.user).not.toHaveProperty("password");
    });

    it("refuse un mauvais mot de passe", async () => {
        mockFindOne.mockResolvedValueOnce({ ...storedUser });

        await expect(service.login({ email, password: "mauvais" })).rejects.toThrow("Invalid credentials");
    });

    it("refuse un email inconnu avec la même erreur", async () => {
        mockFindOne.mockResolvedValueOnce(null);

        await expect(service.login({ email: "inconnu@ecole.fr", password: "x" })).rejects.toThrow("Invalid credentials");
    });

    it("refuse une demande sans email ni mot de passe", async () => {
        await expect(service.login({} as any)).rejects.toThrow("Invalid credentials");
        expect(mockFindOne).not.toHaveBeenCalled();
    });

    it("n'écrit pas l'email dans les journaux", async () => {
        const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
        const log = jest.spyOn(console, "log").mockImplementation(() => {});
        mockFindOne.mockResolvedValueOnce({ ...storedUser });

        await expect(service.login({ email, password: "mauvais" })).rejects.toThrow();

        const written = JSON.stringify([...warn.mock.calls, ...log.mock.calls]);
        expect(written).not.toContain(email);
        warn.mockRestore();
        log.mockRestore();
    });
});
