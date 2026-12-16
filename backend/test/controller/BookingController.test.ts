import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { BookingController } from "../../src/controller/BookingController";

// Un faux service : on choisit l'erreur qu'il lance
const fakeService = {
    create: jest.fn<(...args: any[]) => Promise<any>>(),
};
const controller = new BookingController(fakeService as any);

// Une fausse réponse Express : elle retient le code et le corps envoyés
function fakeResponse() {
    const res: any = {};
    res.status = jest.fn((code: number) => {
        res.statusCode = code;
        return res;
    });
    res.json = jest.fn((body: any) => {
        res.body = body;
        return res;
    });
    return res;
}

const req: any = { body: {}, user: { id: 7 } };

beforeEach(() => {
    jest.clearAllMocks();
    // Le terminal reste propre : console.error est appelé exprès dans un des tests
    jest.spyOn(console, "error").mockImplementation(() => {});
});

describe("BookingController.create", () => {
    it("répond 409 si le créneau est déjà pris", async () => {
        fakeService.create.mockRejectedValueOnce(new Error("Room already booked for this time slot"));
        const res = fakeResponse();

        await controller.create(req, res);

        expect(res.statusCode).toBe(409);
    });

    it("répond 404 si la salle n'existe pas", async () => {
        fakeService.create.mockRejectedValueOnce(new Error("Room not found"));
        const res = fakeResponse();

        await controller.create(req, res);

        expect(res.statusCode).toBe(404);
    });

    it("répond 400 si les données sont invalides", async () => {
        fakeService.create.mockRejectedValueOnce(new Error("Invalid booking data"));
        const res = fakeResponse();

        await controller.create(req, res);

        expect(res.statusCode).toBe(400);
    });

    it("répond 500 sans montrer le détail d'une erreur imprévue", async () => {
        const sqlError = new Error("Cannot add or update a child row: a foreign key constraint fails (`booking`)");
        fakeService.create.mockRejectedValueOnce(sqlError);
        const res = fakeResponse();

        await controller.create(req, res);

        expect(res.statusCode).toBe(500);
        expect(res.body).toEqual({ message: "Server error" });
        // Le détail est écrit dans le terminal du serveur, pas envoyé au client
        expect(console.error).toHaveBeenCalled();
    });
});
