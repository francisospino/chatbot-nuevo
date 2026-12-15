const express = require("express");

const router = express.Router();

const chatController =
    require("../controllers/chat.controller");

router.get("/", chatController.listarConversaciones);

router.get("/:id/messages", chatController.listarMensajes);

module.exports = router;