const express = require("express");

const router = express.Router();

router.get("/", (req, res) => {

    res.status(200).json({
        estado: "OK",
        mensaje: "API de chatbot funcionando correctamente"
    });

});

module.exports = router;