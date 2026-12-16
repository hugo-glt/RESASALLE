import { LessThan, MoreThan } from "typeorm";
import { AppDataSource } from "../database/data-source";
import { Booking } from "../entities/booking";
import { History } from "../entities/history";
import { Room } from "../entities/rooms";
import { TIME_RE, isValidDate } from "../utils/validations";

export class BookingService {
  async create(
    data: {
      dates: string;
      timeslotstart: string;
      timeslotend: string;
      subject: string;
      id_rooms: number;
    },
    userId: number,
  ): Promise<Booking> {
    if (
      typeof data?.dates !== "string" || !isValidDate(data.dates) ||
      typeof data.timeslotstart !== "string" || !TIME_RE.test(data.timeslotstart) ||
      typeof data.timeslotend !== "string" || !TIME_RE.test(data.timeslotend) ||
      typeof data.subject !== "string" || data.subject.trim() === "" || data.subject.length > 100 ||
      !Number.isInteger(data.id_rooms)
    ) {
      throw new Error("Invalid booking data");
    }

    if (data.timeslotstart >= data.timeslotend) {
      throw new Error("Invalid time slot: start must be before end");
    }

    // Tout se passe dans UNE transaction : soit tout est enregistré, soit rien.
    // Sans elle, deux demandes envoyées au même moment pourraient toutes les
    // deux passer la vérification, et la salle serait réservée deux fois.
    return AppDataSource.transaction(async (manager) => {
      // 1. On verrouille la ligne de la salle (SELECT ... FOR UPDATE).
      //    Une seconde demande sur la même salle attend ici que la première
      //    soit terminée : elle verra donc sa réservation à l'étape 2.
      const room = await manager.findOne(Room, {
        where: { id_rooms: data.id_rooms },
        lock: { mode: "pessimistic_write" },
      });
      if (!room) {
        throw new Error("Room not found");
      }

      // 2. Deux créneaux se chevauchent si : début < autre fin ET fin > autre début.
      //    Une réservation qui finit à 10:00 ne bloque pas celle qui commence à 10:00.
      const overlapping = await manager.findOne(Booking, {
        where: {
          id_rooms: data.id_rooms,
          dates: data.dates,
          timeslotstart: LessThan(data.timeslotend),
          timeslotend: MoreThan(data.timeslotstart),
        },
      });
      if (overlapping) {
        throw new Error("Room already booked for this time slot");
      }

      // 3. On enregistre la réservation, puis sa ligne d'historique.
      //    Si l'historique échoue, la réservation est annulée elle aussi.
      const booking = manager.create(Booking, {
        dates: data.dates,
        timeslotstart: data.timeslotstart,
        timeslotend: data.timeslotend,
        subject: data.subject,
        id_rooms: data.id_rooms,
        id_users: userId,
      });
      await manager.save(booking);

      const history = manager.create(History, {
        actions: "CREATE",
        status: "CREATE",
        idBooking: booking.idBooking,
      });
      await manager.save(history);

      return booking;
    });
  }

  async getAvailableRooms(
    date: string,
    timeslotstart: string,
    timeslotend: string,
  ) {
    // inchangé
    const bookedRoomIds = await AppDataSource.getRepository(Booking)
      .createQueryBuilder("booking")
      .select("booking.id_rooms")
      .where("booking.dates = :date", { date })
      .andWhere("booking.timeslotstart < :end", { end: timeslotend })
      .andWhere("booking.timeslotend > :start", { start: timeslotstart })
      .getMany();

    const ids = bookedRoomIds.map((b) => b.id_rooms);

    const query = AppDataSource.getRepository("Room")
      .createQueryBuilder("room")
      .leftJoinAndSelect("room.equipements", "equipement");

    if (ids.length) {
      query.where("room.id_rooms NOT IN (:...ids)", { ids });
    }

    return query.getMany();
  }

  async getBookingsByDate(date: string) {
    return AppDataSource.getRepository(Booking)
      .createQueryBuilder("booking")
      .leftJoinAndSelect("booking.room", "room")
      .leftJoin("booking.user", "user")
      .addSelect(["user.id_users", "user.firstname"]) // jamais le password
      .where("booking.dates = :date", { date })
      .orderBy("booking.timeslotstart", "ASC")
      .getMany();
  }
}