import bcrypt from "bcrypt";
import { AppDataSource } from "../data-source";
import { User } from "../../entities/users";

// Crée le premier compte Admin. Seul un Admin peut créer des comptes :
// sans ce seed, personne ne pourrait se connecter.
// À lancer après rolesseeds.ts (le rôle R3 doit exister).
async function seed() {
    // L'email et le mot de passe viennent du .env : rien de secret dans le code
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;
    if (!email || !password) {
        throw new Error("ADMIN_EMAIL et ADMIN_PASSWORD doivent être remplis dans le .env");
    }

    await AppDataSource.initialize();

    const repository = AppDataSource.getRepository(User);

    // Le mot de passe est haché comme dans UserService.register :
    // à la connexion, bcrypt.compare compare avec ce hachage.
    const hashedPassword = await bcrypt.hash(password, 10);

    const SuperAdmin = repository.create({
        firstname: "SuperAdmin",
        password: hashedPassword,
        email: email,
        role: { id_roles: "R3" },
    });
    await repository.save(SuperAdmin);
    console.log("Seed for User Super Admin Applied");
    await AppDataSource.destroy();
}

seed().catch(console.error);
