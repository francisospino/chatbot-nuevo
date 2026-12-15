const chatService = require("../services/chat.services");

const repository = require("../repositories/chat.repository");


async function enviarMensaje(req, res, next) {

    const { userId, mensaje, conversationId } = req.body ?? {};

    // Validar usuario
    if (!Number.isInteger(Number(userId)) || Number(userId) <= 0) {
        return res.status(400).json({ error: "El usuario no es válido" });
    }

    // Validar mensaje
    if (
        typeof mensaje !== "string" ||
        !mensaje.trim() ||
        mensaje.trim().length > 1000
    ) {
        return res.status(400).json({
            error: "El mensaje debe tener entre 1 y 1000 caracteres"
        });
    }

    try {

        const resultado = await chatService.procesarConversacion(
            Number(req.body.userId),
            req.body.conversationId
                ? Number(req.body.conversationId)
                : null,
            req.body.mensaje.trim()
        );

        return res.status(200).json(resultado);

    } catch (error) {

        return next(error);

    }

}

// Listar las conversaciones de un usuario
async function listarConversaciones(req, res) {

    const userId = Number(req.query.userId);

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ error: "El usuario no es válido" });
    }

    try {
        const conversaciones = await repository.getConversationsByUserId(userId);
        return res.status(200).json(conversaciones);

    } catch (error) {
        console.error("Error al listar conversaciones:", error);
        return res.status(500).json({ error: "No se pudieron obtener las conversaciones" });
    }

}


// Listar los mensajes de una conversación
async function listarMensajes(req, res) {

    const conversationId = Number(req.params.id);
    const userId = Number(req.query.userId);

    if (!Number.isInteger(conversationId) || conversationId <= 0) {
        return res.status(400).json({ error: "El ID de conversación no es válido" });
    }

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ error: "El usuario no es válido" });
    }

    try {
        // Verificar que la conversación pertenezca al usuario
        const conversacion = await repository.findConversationById(conversationId, userId);

        if (!conversacion) {
            return res.status(404).json({ error: "Conversación no encontrada" });
        }

        const mensajes = await repository.getMessagesByConversationId(conversationId);
        return res.status(200).json(mensajes);

    } catch (error) {
        console.error("Error al listar mensajes:", error);
        return res.status(500).json({ error: "No se pudieron obtener los mensajes" });
    }

}


module.exports = {
    enviarMensaje,
    listarConversaciones,
    listarMensajes
};