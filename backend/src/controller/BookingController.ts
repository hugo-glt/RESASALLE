import type { Request, Response } from "express";
import { BookingService } from "../services/BookingService";

export class BookingController {
    constructor(private bookingService = new BookingService()) {}

    async create(req: Request, res: Response) {
        try {
            const userId = (req as any).user.id;
            const booking = await this.bookingService.create(req.body, userId);
            return res.status(201).json({ message: "Booking created", data: booking });
        } catch (error: any) {
            // Les erreurs prévues par BookingService : leur message peut être montré
            const message = error?.message;
            if (message === "Room already booked for this time slot") {
                return res.status(409).json({ message });
            }
            if (message === "Room not found") {
                return res.status(404).json({ message });
            }
            if (message === "Invalid booking data" || message === "Invalid time slot: start must be before end") {
                return res.status(400).json({ message });
            }
            // Une erreur imprévue (base de données...) : le détail reste dans le terminal,
            // le client ne doit voir ni noms de tables ni requêtes SQL.
            console.error("BOOKING ERROR:", error);
            return res.status(500).json({ message: "Server error" });
        }
    }

    async getAvailableRooms(req: Request, res: Response) {
        try {
            const { date, timeslotstart, timeslotend } = req.query as any;
            if (!date || !timeslotstart || !timeslotend) {
                return res.status(400).json({ message: "Missing filters" });
            }
            const rooms = await this.bookingService.getAvailableRooms(date, timeslotstart, timeslotend);
            return res.status(200).json({ data: rooms });
        } catch (error) {
            console.error("AVAILABLE ROOMS ERROR:", error);
            return res.status(500).json({ message: "Server error" });
        }
    }

    async getByDate(req: Request, res: Response) {
    const date = req.query.date as string | undefined;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({ message: "date=YYYY-MM-DD required" });
    }
    try {
        const bookings = await this.bookingService.getBookingsByDate(date);
        return res.status(200).json({ data: bookings });
    } catch (error) {
        console.error("BOOKINGS ERROR:", error);
        return res.status(500).json({ message: "Server error" });
    }
}

}

