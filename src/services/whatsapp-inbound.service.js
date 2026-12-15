const repository = require("../repositories/chat.repository");

const {
    responderConMemoriaRAG
} = require("./rag.service");

const {
    enviarMensajeWhatsApp
} = require("../integrations/whatsapp.service");


async function procesarMensajeEntrante(evento) {

    const message = evento.message;

    const phoneNumberId = evento.phoneNumberId;

    const waId = message.from;

    if (message.type !== "text") {

        return {
            ignored: true
        };

    }

    const texto = message.text?.body?.trim();

    if (!texto) {
        return {
            ignored: true
        };
    }


    // Buscar o registrar al usuario
    const userId = await repository.findOrCreateUserByWhatsApp(
        waId,
        evento.profileName
    );


    // Buscar o crear su conversación
    const conversationId =
        await repository.findOrCreateOpenConversation(userId);


    // Recuperar contexto anterior
    const historial =
        await repository.getRecentMessagesByConversationId(
            conversationId,
            10
        );


    // Guardar mensaje entrante
    await repository.saveMessage(
        conversationId,
        "user",
        texto
    );


    // Generar respuesta mediante RAG y memoria
    const resultado = await responderConMemoriaRAG(
        texto,
        historial
    );


    // Guardar respuesta
    await repository.saveMessage(
        conversationId,
        "assistant",
        resultado.respuesta
    );


    // Responder por WhatsApp
    await enviarMensajeWhatsApp(
        waId,
        resultado.respuesta
    );


    return {
        conversationId,
        respuesta: resultado.respuesta
    };

}


module.exports = {
    procesarMensajeEntrante
};