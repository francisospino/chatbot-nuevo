const qdrant = require("../config/qdrant");

const COLLECTION_NAME = process.env.QDRANT_COLLECTION || "chatbot_knowledge";

const VECTOR_SIZE = 768; // Tamaño del embedding generado por Gemini

async function asegurarColeccion() {

    const collections = await qdrant.getCollections();

    const existe = collections.collections.some(
        collection => collection.name === COLLECTION_NAME
    );

    if (!existe) {

        await qdrant.createCollection(COLLECTION_NAME, {

            vectors: {
                size: VECTOR_SIZE,
                distance: "Cosine"
            }

        });

        console.log("Colección Qdrant creada");

    } else {

        console.log("La colección ya existe");

    }

}

const { randomUUID } = require("crypto");

const {
    generarEmbedding
} = require("./embedding.service");

async function guardarConocimiento(texto, source, category) {

    await asegurarColeccion();

    // Convertir texto en vector
    const vector = await generarEmbedding(texto);

    // Generar identificador único
    const id = randomUUID();

    // Guardar información en Qdrant
    await qdrant.upsert(COLLECTION_NAME, {

        wait: true,

        points: [

            {
                id: id,

                vector: vector,

                payload: {

                    text: texto,

                    source: source || "manual",

                    category: category || "general"

                }
            }

        ]

    });

    return id;

}

async function buscarConocimiento(pregunta) {

    await asegurarColeccion();

    // Generar embedding de la pregunta
    const vectorPregunta = await generarEmbedding(pregunta);

    // Puntaje mínimo para aceptar un resultado
    const minScore = Number(
        process.env.RAG_MIN_SCORE || "0.35"
    );

    // Buscar los vectores más relacionados
    const resultado = await qdrant.query(
        COLLECTION_NAME,
        {
            query: vectorPregunta,
            limit: 3,
            with_payload: true,
            score_threshold: minScore
        }
    );

    // Recuperar información relevante
    return resultado.points.map(point => ({

        id: point.id,

        score: point.score,

        texto: point.payload.text,

        categoria: point.payload.category,

        fuente: point.payload.source

    }));

}


module.exports = {
    asegurarColeccion,
    guardarConocimiento,
    buscarConocimiento
};