const crypto = require("crypto");

const repository = require("../repositories/chat.repository");

const {
    procesarMensajeEntrante
} = require("../services/whatsapp-inbound.service");


function validarFirmaMeta(req) {

    const signature = req.headers["x-hub-signature-256"];

    const appSecret = process.env.META_APP_SECRET;

    if (
        !signature ||
        !signature.startsWith("sha256=") ||
        !appSecret ||
        !req.rawBody
    ) {
        return false;
    }

    const expected = crypto
        .createHmac("sha256", appSecret)
        .update(req.rawBody)
        .digest();

    const received = Buffer.from(
        signature.slice(7),
        "hex"
    );

    if (received.length !== expected.length) {
        return false;
    }

    return crypto.timingSafeEqual(received, expected);

}
function verificarWebhook(req, res) {

    const mode = req.query["hub.mode"];

    const token = req.query["hub.verify_token"];

    const challenge = req.query["hub.challenge"];

    if (
        mode === "subscribe" &&
        token === process.env.META_VERIFY_TOKEN &&
        typeof challenge === "string"
    ) {

        return res.status(200).send(challenge);

    }

    return res.sendStatus(403);

}


async function recibirEvento(req, res) {

    if (!validarFirmaMeta(req)) {
        return res.sendStatus(401);
    }

    try {

        const eventos = extraerMensajesWhatsApp(req.body);

        const nuevosEventos = [];

        // Registrar los eventos antes de reconocer su recepción
        for (const evento of eventos) {

            const messageId = evento.message.id;

            const nuevo =
                await repository.registrarWebhookMessage(messageId);

            if (nuevo) {
                nuevosEventos.push(evento);
            }

        }

        // Meta recibe confirmación después de guardar los eventos
        res.sendStatus(200);

        // Procesamiento de esta práctica
        setImmediate(async () => {

            for (const evento of nuevosEventos) {

                const id = evento.message.id;

                try {

                    await repository.actualizarEstadoWebhook(
                        id,
                        "processing"
                    );

                    const resultado =
                        await procesarMensajeEntrante(evento);

                    await repository.actualizarEstadoWebhook(
                        id,
                        resultado.ignored ? "ignored" : "processed"
                    );

                } catch (error) {

                    console.error(
                        "Error procesando mensaje WhatsApp:",
                        error.message
                    );

                    await repository.actualizarEstadoWebhook(
                        id,
                        "failed",
                        error.message
                    );

                }

            }

        });

    } catch (error) {

        console.error("Error en webhook:", error.message);

        if (!res.headersSent) {
            return res.sendStatus(500);
        }

    }

}

function extraerMensajesWhatsApp(body) {

    const eventos = [];

    for (const entry of body.entry || []) {

        for (const change of entry.changes || []) {

            if (change.field !== "messages") {
                continue;
            }

            const value = change.value || {};

            for (const message of value.messages || []) {

                const contacto = (value.contacts || [])
                    .find(contact => contact.wa_id === message.from);

                eventos.push({

                    message,

                    phoneNumberId:
                        value.metadata?.phone_number_id,

                    profileName:
                        contacto?.profile?.name || message.from

                });

            }

        }

    }

    return eventos;

}


module.exports = {
    verificarWebhook,
    recibirEvento
};