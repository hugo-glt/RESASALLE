import { describe, it, expect, beforeAll, afterAll } from "@jest/globals";
import express from "express";
import type { Server } from "http";
import { loginLimiter } from "../../src/middleware/loginLimiter";

// Un mini serveur avec seulement le limiteur et une connexion qui échoue toujours
let server: Server;
let url: string;

beforeAll(async () => {
    const app = express();
    app.post("/login", loginLimiter, (_req, res) => {
        res.status(401).json({ message: "Invalid credentials" });
    });
    await new Promise<void>((resolve) => {
        server = app.listen(0, () => resolve()); // port 0 : un port libre au hasard
    });
    const address = server.address() as { port: number };
    url = `http://localhost:${address.port}/login`;
});

afterAll(() => {
    server.close();
});

describe("loginLimiter", () => {
    it("laisse passer 5 échecs, puis répond 429", async () => {
        for (let i = 1; i <= 5; i++) {
            const response = await fetch(url, { method: "POST" });
            expect(response.status).toBe(401);
        }

        const sixth = await fetch(url, { method: "POST" });
        expect(sixth.status).toBe(429);
    });
});
