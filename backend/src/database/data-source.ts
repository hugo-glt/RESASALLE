import "reflect-metadata";
import dotenv from "dotenv";
import { DataSource } from "typeorm";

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
    entities: ["src/entities/*.ts"],
    migrations: ["src/database/migrations/*.ts"],
    synchronize: false,
    // true affiche chaque requête SQL dans le terminal : à n'activer que pour déboguer
    logging: false,
});
