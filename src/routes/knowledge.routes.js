const express = require("express");

const router = express.Router();

const knowledgeController =
    require("../controllers/knowledge.controller");


// Registrar información
router.post(
    "/",
    knowledgeController.registrarConocimiento
);


// Buscar información
router.post(
    "/search",
    knowledgeController.buscarInformacion
);

router.post(
    "/ask",
    knowledgeController.consultarAsistente
);


module.exports = router;