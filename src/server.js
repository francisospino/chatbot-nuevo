require("dotenv").config();

const app = require("./app");

const pool = require("./config/database");

const PORT = process.env.PORT || 3000;


async function startServer() {

    try {

        await pool.query("SELECT 1");

        console.log("Conexión MySQL exitosa");

        app.listen(PORT, () => {

            console.log(
                `Servidor iniciado en http://localhost:${PORT}`
            );

        });

    } catch (error) {

        console.error(
            "No se pudo conectar a MySQL:",
            error.message
        );

        process.exit(1);

    }

}

startServer();