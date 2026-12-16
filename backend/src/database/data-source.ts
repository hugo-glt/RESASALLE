import "reflect-metadata";
import dotenv from "dotenv";
import { DataSource } from "typeorm";
import { Booking } from "../entities/booking";
import { Disponibility } from "../entities/disponibilities";
import { EquipmentRoom } from "../entities/equipementroom";
import { Equipement } from "../entities/equipements";
import { History } from "../entities/history";
import { Role } from "../entities/roles";
import { Room } from "../entities/rooms";
import { User } from "../entities/users";
import { CreateAllTables1796982329963 } from "./migrations/1796982329963-CreateAllTables";

// Les migrations et les seeders utilisent ce fichier sans passer par app.ts :
// on charge donc le .env ici aussi.
dotenv.config();

export const AppDataSource = new DataSource({
    type: "mariadb",
    // Valeurs du .env ; à défaut, celles d'une base locale de développement
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    username: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "resasalledb2",
    // Les classes sont importées directement (et non par un chemin "src/...*.ts") :
    // ainsi le même fichier marche en développement (.ts) et une fois compilé (dist/, .js).
    // Une nouvelle entité ou migration doit être ajoutée à ces listes.
    entities: [Booking, Disponibility, EquipmentRoom, Equipement, History, Role, Room, User],
    migrations: [CreateAllTables1796982329963],
    synchronize: false,
    // true affiche chaque requête SQL dans le terminal : à n'activer que pour déboguer
    logging: false,
});
