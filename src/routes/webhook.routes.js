const express = require("express");

const router = express.Router();

const controller = require("../controllers/webhook.controller");

router.get("/", controller.verificarWebhook);

router.post("/", controller.recibirEvento);

module.exports = router;