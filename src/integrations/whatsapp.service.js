async function enviarMensajeWhatsApp(
    destinatario,
    mensaje
) {

    const token = process.env.WHATSAPP_ACCESS_TOKEN;

    const phoneNumberId =
        process.env.WHATSAPP_PHONE_NUMBER_ID;

    const version = process.env.WHATSAPP_API_VERSION;

    if (!token || !phoneNumberId || !version) {
        throw new Error("Falta configuración de WhatsApp");
    }

    const url =
        `https://graph.facebook.com/${version}/${phoneNumberId}/messages`;

    const response = await fetch(url, {

        method: "POST",

        headers: {

            "Authorization": `Bearer ${token}`,

            "Content-Type": "application/json"

        },

        body: JSON.stringify({

            messaging_product: "whatsapp",

            recipient_type: "individual",

            to: destinatario,

            type: "text",

            text: {
                body: mensaje
            }

        })

    });

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            `Error de WhatsApp ${response.status}: ${JSON.stringify(data)}`
        );

    }

    return data;

}

module.exports = {
    enviarMensajeWhatsApp
};