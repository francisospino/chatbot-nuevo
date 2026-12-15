const gemini = require("../config/gemini");

async function generarEmbedding(texto) {

    const response = await gemini.models.embedContent({

        model: process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001",

        contents: texto,

        config: {
            outputDimensionality: 768
        }

    });

    return response.embeddings[0].values;

}

module.exports = {
    generarEmbedding
};