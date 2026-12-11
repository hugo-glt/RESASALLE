import { MigrationInterface, QueryRunner } from "typeorm";

// Crée toutes les tables de l'application, sur une base vide.
// Les noms de tables sont en minuscules, comme dans les entités :
// sous Linux, MariaDB fait la différence entre "users" et "Users".
export class CreateAllTables1796982329963 implements MigrationInterface {
    name = "CreateAllTables1796982329963";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE roles (
                id_roles VARCHAR(50) NOT NULL,
                roles_names ENUM('Student', 'Teacher', 'Admin') NOT NULL,
                PRIMARY KEY (id_roles)
            ) ENGINE=InnoDB
        `);

        await queryRunner.query(`
            CREATE TABLE users (
                id_users INT NOT NULL AUTO_INCREMENT,
                firstname VARCHAR(50) NOT NULL,
                password VARCHAR(255) NOT NULL,
                email VARCHAR(80) NOT NULL,
                id_roles VARCHAR(50) NOT NULL,
                PRIMARY KEY (id_users),
                UNIQUE (email),
                FOREIGN KEY (id_roles) REFERENCES roles (id_roles)
            ) ENGINE=InnoDB
        `);

        await queryRunner.query(`
            CREATE TABLE rooms (
                id_rooms INT NOT NULL AUTO_INCREMENT,
                numbers INT NOT NULL,
                floors INT NOT NULL,
                buildings VARCHAR(50) NOT NULL,
                modularities BOOLEAN NOT NULL,
                capacities INT NOT NULL,
                PRIMARY KEY (id_rooms)
            ) ENGINE=InnoDB
        `);

        // Une salle a au plus un état de disponibilité : id_rooms est unique
        await queryRunner.query(`
            CREATE TABLE disponibilities (
                idDisponibilities INT NOT NULL AUTO_INCREMENT,
                status BOOLEAN NOT NULL,
                reasons VARCHAR(500) NOT NULL,
                id_rooms INT NOT NULL,
                PRIMARY KEY (idDisponibilities),
                UNIQUE (id_rooms),
                FOREIGN KEY (id_rooms) REFERENCES rooms (id_rooms)
            ) ENGINE=InnoDB
        `);

        await queryRunner.query(`
            CREATE TABLE equipements (
                idEquipements INT NOT NULL AUTO_INCREMENT,
                serial INT NOT NULL,
                disponibilities BOOLEAN NOT NULL,
                description VARCHAR(500) NOT NULL,
                PRIMARY KEY (idEquipements)
            ) ENGINE=InnoDB
        `);

        // Table de liaison : une ligne = un équipement présent dans une salle
        await queryRunner.query(`
            CREATE TABLE equipment_room (
                id_rooms INT NOT NULL,
                id_equipements INT NOT NULL,
                PRIMARY KEY (id_rooms, id_equipements),
                FOREIGN KEY (id_rooms) REFERENCES rooms (id_rooms),
                FOREIGN KEY (id_equipements) REFERENCES equipements (idEquipements)
            ) ENGINE=InnoDB
        `);

        await queryRunner.query(`
            CREATE TABLE booking (
                idBooking INT NOT NULL AUTO_INCREMENT,
                dates DATE NOT NULL,
                time_slot_start TIME NOT NULL,
                time_slot_end TIME NOT NULL,
                subject VARCHAR(100) NOT NULL,
                id_users INT NULL,
                id_rooms INT NOT NULL,
                PRIMARY KEY (idBooking),
                FOREIGN KEY (id_users) REFERENCES users (id_users),
                FOREIGN KEY (id_rooms) REFERENCES rooms (id_rooms)
            ) ENGINE=InnoDB
        `);

        await queryRunner.query(`
            CREATE TABLE history (
                idHistory INT NOT NULL AUTO_INCREMENT,
                actions ENUM('CREATE', 'MODIFICATION', 'SUPRESSION', 'CANCEL', 'LOGIN', 'LOGOUT') NOT NULL,
                status ENUM('CREATE', 'MODIFICATION', 'SUPRESSION', 'CANCEL', 'LOGIN', 'LOGOUT') NOT NULL,
                id_booking INT NOT NULL,
                PRIMARY KEY (idHistory),
                FOREIGN KEY (id_booking) REFERENCES booking (idBooking)
            ) ENGINE=InnoDB
        `);
    }

    // Supprime les tables dans l'ordre inverse : une table ne peut pas
    // disparaître tant qu'une autre a une clé étrangère vers elle.
    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE history`);
        await queryRunner.query(`DROP TABLE booking`);
        await queryRunner.query(`DROP TABLE equipment_room`);
        await queryRunner.query(`DROP TABLE equipements`);
        await queryRunner.query(`DROP TABLE disponibilities`);
        await queryRunner.query(`DROP TABLE rooms`);
        await queryRunner.query(`DROP TABLE users`);
        await queryRunner.query(`DROP TABLE roles`);
    }
}
