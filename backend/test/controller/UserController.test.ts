import { describe, it, expect, jest } from "@jest/globals";
import { UserController } from "../../src/controller/UserController";

// La vraie config exige JWT_SECRET dans le .env : on donne une clé de test
jest.mock("../../src/config/env", () => ({
    env: { jwtSecret: "cle-de-test" },
}));

// logout n'utilise pas le service : un objet vide suffit
const controller = new UserController({} as any);

// Une fausse réponse Express : elle retient ce qui est envoyé
function fakeResponse() {
    const res: any = {};
    res.clearCookie = jest.fn(() => res);
    res.status = jest.fn((code: number) => {
        res.statusCode = code;
        return res;
    });
    res.json = jest.fn(() => res);
    return res;
}

describe("UserController.logout", () => {
    it("efface le cookie avec les mêmes options qu'à la connexion", async () => {
        const res = fakeResponse();

        await controller.logout({} as any, res);

        expect(res.clearCookie).toHaveBeenCalledWith("token", {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
        });
        expect(res.statusCode).toBe(200);
    });
});
