require("dotenv").config();

const {
    generarEmbedding
} = require("./services/embedding.service");

async function probarEmbedding() {

    try {

        const texto = "Quiero información sobre las matrículas";

        const vector = await generarEmbedding(texto);

        console.log("Embedding generado correctamente");

        console.log("Dimensiones:", vector.length);

        console.log("Primeros valores:", vector.slice(0, 5));

    } catch (error) {

        console.error("Error al generar embedding:", error.message);

    }

}

probarEmbedding();