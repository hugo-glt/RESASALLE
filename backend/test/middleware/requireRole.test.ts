import { describe, it, expect, jest } from "@jest/globals";
import { requireRole } from "../../src/middleware/requireRole";

// Une fausse réponse Express : elle retient le code envoyé
function fakeResponse() {
    const res: any = {};
    res.status = jest.fn((code: number) => {
        res.statusCode = code;
        return res;
    });
    res.json = jest.fn(() => res);
    return res;
}

// Seuls les enseignants et les admins peuvent passer
const onlyTeachersAndAdmins = requireRole("Teacher", "Admin");

describe("requireRole", () => {
    it("répond 401 si personne n'est connecté", () => {
        const res = fakeResponse();
        const next = jest.fn();

        onlyTeachersAndAdmins({} as any, res, next);

        expect(res.statusCode).toBe(401);
        expect(next).not.toHaveBeenCalled();
    });

    it("répond 403 si le rôle n'est pas autorisé", () => {
        const res = fakeResponse();
        const next = jest.fn();

        onlyTeachersAndAdmins({ user: { role: "Student" } } as any, res, next);

        expect(res.statusCode).toBe(403);
        expect(next).not.toHaveBeenCalled();
    });

    it("laisse passer un rôle autorisé", () => {
        const res = fakeResponse();
        const next = jest.fn();

        onlyTeachersAndAdmins({ user: { role: "Teacher" } } as any, res, next);

        expect(next).toHaveBeenCalled();
        expect(res.status).not.toHaveBeenCalled();
    });
});
