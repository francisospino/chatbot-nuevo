process.env.GEMINI_API_KEY =
    process.env.GEMINI_API_KEY || "test-key-for-tests";

process.env.GEMINI_MODEL =
    process.env.GEMINI_MODEL || "test-model";

process.env.QDRANT_URL =
    process.env.QDRANT_URL || "http://localhost:6333";


const request = require("supertest");

const app = require("../src/app");


describe("Pruebas de API", () => {

    test("GET /api/health debe responder 200", async () => {

        const response = await request(app)
            .get("/api/health");

        expect(response.status).toBe(200);

    });


    test("POST /api/chat debe rechazar mensajes vacíos", async () => {

        const response = await request(app)
            .post("/api/chat")
            .send({

                userId: 1,

                mensaje: ""

            });

        expect(response.status).toBe(400);

    });

});