const repository = require("../repositories/chat.repository");

const {
    responderConMemoriaRAG
} = require("./rag.service");


async function procesarConversacion(
    userId,
    conversationId,
    mensaje
) {

    const usuario = await repository.findUserById(userId);

    if (!usuario) {

        const error = new Error("Usuario no encontrado");

        error.statusCode = 404;

        throw error;

    }


    let currentConversationId;


    if (!conversationId) {

        currentConversationId =
            await repository.createConversation(userId);

    } else {

        const conversation =
            await repository.findConversationById(
                conversationId,
                userId
            );

        if (!conversation) {

            const error = new Error("Conversación no encontrada");

            error.statusCode = 404;

            throw error;

        }

        if (conversation.status !== "open") {

            const error = new Error("Conversación cerrada");

            error.statusCode = 409;

            throw error;

        }

        currentConversationId = conversationId;

    }


    const historial =
        await repository.getRecentMessagesByConversationId(
            currentConversationId,
            10
        );


    await repository.saveMessage(
        currentConversationId,
        "user",
        mensaje
    );


    const resultado = await responderConMemoriaRAG(
        mensaje,
        historial
    );


    await repository.saveMessage(
        currentConversationId,
        "assistant",
        resultado.respuesta
    );


    return {

        conversationId: currentConversationId,

        respuesta: resultado.respuesta,

        fuentes: resultado.fuentes

    };

}


module.exports = {
    procesarConversacion
};