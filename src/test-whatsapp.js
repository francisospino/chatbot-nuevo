require("dotenv").config();

const {
    enviarMensajeWhatsApp
} = require("./integrations/whatsapp.service");

async function probar() {

    try {

        const respuesta = await enviarMensajeWhatsApp(
            process.env.NUMERO_AUTORIZADO_DE_PRUEBA,
            "Hola, este es un mensaje enviado desde nuestro chatbot."
        );

        console.log(respuesta);

    } catch (error) {

        console.error("Error:", error.message);

    }

}

probar();