import { Entity, PrimaryColumn, ManyToOne, JoinColumn } from "typeorm";
import { Room } from "./rooms";
import { Equipement } from "./equipements";

// Table de liaison : la clé est le couple (salle, équipement).
// Aucune des deux colonnes n'est auto-incrémentée : elles copient des id existants.
@Entity("equipment_room")
export class EquipmentRoom {
    @PrimaryColumn({ name: "id_rooms" })
    id_rooms!: number;

    @PrimaryColumn({name: "id_equipements" })
    idEquipements!: number;

    @ManyToOne(() => Room)
    @JoinColumn({ name: "id_rooms" })
    room: Room;

    @ManyToOne(() => Equipement)
    @JoinColumn({ name: "id_equipements" })
    equipement: Equipement;
}