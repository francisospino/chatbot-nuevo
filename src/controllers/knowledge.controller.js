const {
    guardarConocimiento,
    buscarConocimiento
} = require("../services/vector.service");


const {
    dividirEnFragmentos
} = require("../utils/text-chunker");


const {
    responderConMemoriaRAG
} = require("../services/rag.service");

// Registrar conocimiento en la base de datos vectorial
async function registrarConocimiento(req, res) {

    const { texto, source, category } = req.body ?? {};

    if (
        typeof texto !== "string" ||
        !texto.trim() ||
        texto.length > 50000
    ) {

        return res.status(400).json({
            error: "El texto debe tener entre 1 y 50000 caracteres"
        });

    }

    try {

        // Dividir el documento
        const fragmentos = dividirEnFragmentos(
            texto.trim(),
            120,
            20
        );

        const ids = [];

        // Generar embeddings y guardar cada fragmento
        for (const fragmento of fragmentos) {

            const id = await guardarConocimiento(
                fragmento,
                source,
                category
            );

            ids.push(id);

        }

        return res.status(201).json({

            mensaje: "Documento procesado correctamente",

            cantidadFragmentos: fragmentos.length,

            ids: ids

        });

    } catch (error) {

        console.error("Error procesando documento:", error);

        return res.status(500).json({

            error: "No se pudo procesar el documento"

        });

    }

}
// Buscar información relacionada con una pregunta
async function buscarInformacion(req, res) {
    try {
        const { pregunta } = req.body ?? {};

        if (!pregunta || typeof pregunta !== "string" || pregunta.trim() === "") {
            return res.status(400).json({ error: "La pregunta es obligatoria" });
        }

        if (pregunta.length > 1000) {
            return res.status(400).json({ error: "La pregunta no puede superar los 1000 caracteres" });
        }

        const resultados = await buscarConocimiento(pregunta.trim());

        return res.status(200).json({
            pregunta: pregunta.trim(),
            cantidad: resultados.length,
            resultados: resultados
        });

    } catch (error) {
        console.error("Error buscando información:", error);
        return res.status(500).json({ error: "No se pudo realizar la búsqueda" });
    }
}
async function consultarAsistente(req, res) {

    const { pregunta } = req.body ?? {};

    // Validar la pregunta
    if (
        typeof pregunta !== "string" ||
        !pregunta.trim() ||
        pregunta.length > 1000
    ) {

        return res.status(400).json({

            error: "Debes enviar una pregunta válida"

        });

    }

    try {

        // Ejecutar nuestro sistema RAG
        const resultado = await responderConMemoriaRAG(
            pregunta.trim(),
            []
        );

        return res.status(200).json({

            pregunta: pregunta,

            respuesta: resultado.respuesta,

            fuentes: resultado.fuentes

        });

    } catch (error) {

        console.error("Error ejecutando RAG:", error);

        return res.status(500).json({

            error: "No se pudo procesar la pregunta"

        });

    }

}

module.exports = {

    registrarConocimiento,

    buscarInformacion,

    consultarAsistente

};