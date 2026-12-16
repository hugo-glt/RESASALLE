import "reflect-metadata";
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { LessThan, MoreThan } from "typeorm";
import { BookingService } from "../../src/services/BookingService";
import { Booking } from "../../src/entities/booking";
import { History } from "../../src/entities/history";
import { Room } from "../../src/entities/rooms";

// Un faux "manager" remplace la base de données :
// on choisit ce que findOne renvoie, et on regarde ce qui est enregistré.
const mockManager = {
    findOne: jest.fn<(...args: any[]) => Promise<any>>(),
    create: jest.fn((_entity: any, data: any) => ({ ...data })),
    save: jest.fn(async (row: any) => row),
};

// La vraie transaction est remplacée : elle appelle juste la fonction avec le faux manager
jest.mock("../../src/database/data-source", () => ({
    AppDataSource: {
        transaction: (work: any) => work(mockManager),
    },
}));

const service = new BookingService();
const userId = 7;

// Une demande de réservation correcte, réutilisée par les tests
function validRequest() {
    return {
        dates: "2030-01-15",
        timeslotstart: "09:00",
        timeslotend: "10:00",
        subject: "Cours de maths",
        id_rooms: 1,
    };
}

beforeEach(() => {
    jest.clearAllMocks();
});

describe("BookingService.create", () => {
    it("refuse une date invalide sans interroger la base", async () => {
        const request = { ...validRequest(), dates: "2030-02-30" };

        await expect(service.create(request, userId)).rejects.toThrow("Invalid booking data");
        expect(mockManager.findOne).not.toHaveBeenCalled();
    });

    it("refuse un créneau dont le début n'est pas avant la fin", async () => {
        const request = { ...validRequest(), timeslotstart: "10:00", timeslotend: "10:00" };

        await expect(service.create(request, userId)).rejects.toThrow("start must be before end");
    });

    it("refuse une salle qui n'existe pas", async () => {
        mockManager.findOne.mockResolvedValueOnce(null); // la salle

        await expect(service.create(validRequest(), userId)).rejects.toThrow("Room not found");
        expect(mockManager.save).not.toHaveBeenCalled();
    });

    it("verrouille la salle avant de vérifier les réservations", async () => {
        mockManager.findOne
            .mockResolvedValueOnce({ id_rooms: 1 }) // la salle
            .mockResolvedValueOnce(null); // aucune réservation en conflit

        await service.create(validRequest(), userId);

        const [entity, options] = mockManager.findOne.mock.calls[0];
        expect(entity).toBe(Room);
        expect(options.lock).toEqual({ mode: "pessimistic_write" });
    });

    it("cherche un conflit avec : début < autre fin ET fin > autre début", async () => {
        mockManager.findOne
            .mockResolvedValueOnce({ id_rooms: 1 })
            .mockResolvedValueOnce(null);

        await service.create(validRequest(), userId);

        const [entity, options] = mockManager.findOne.mock.calls[1];
        expect(entity).toBe(Booking);
        expect(options.where).toEqual({
            id_rooms: 1,
            dates: "2030-01-15",
            // Comparaisons strictes : 9h-10h ne bloque pas 10h-11h
            timeslotstart: LessThan("10:00"),
            timeslotend: MoreThan("09:00"),
        });
    });

    it("refuse un créneau déjà réservé et n'enregistre rien", async () => {
        mockManager.findOne
            .mockResolvedValueOnce({ id_rooms: 1 })
            .mockResolvedValueOnce({ idBooking: 3 }); // une réservation en conflit

        await expect(service.create(validRequest(), userId)).rejects.toThrow("already booked");
        expect(mockManager.save).not.toHaveBeenCalled();
    });

    it("enregistre la réservation puis sa ligne d'historique", async () => {
        mockManager.findOne
            .mockResolvedValueOnce({ id_rooms: 1 })
            .mockResolvedValueOnce(null);
        // La base donne un id à la réservation quand elle l'enregistre
        mockManager.save.mockImplementationOnce(async (row: any) => {
            row.idBooking = 42;
            return row;
        });

        const booking = await service.create(validRequest(), userId);

        expect(booking).toMatchObject({ idBooking: 42, id_rooms: 1, id_users: userId });
        expect(mockManager.create).toHaveBeenLastCalledWith(History, {
            actions: "CREATE",
            status: "CREATE",
            idBooking: 42,
        });
        expect(mockManager.save).toHaveBeenCalledTimes(2);
    });
});
