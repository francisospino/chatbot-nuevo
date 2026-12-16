const express = require("express");

const helmet = require("helmet");

const {rateLimit} = require("express-rate-limit");

const healthRoutes = require("./routes/health.routes");

const chatRoutes = require("./routes/chat.routes");

const knowledgeRoutes =
    require("./routes/knowledge.routes");

const conversationsRoutes =
    require("./routes/conversations.routes");

const app = express();

const webhookRoutes = require("./routes/webhook.routes");

const errorHandler =
    require("./middlewares/error.middleware");

app.use(helmet());

const limiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    limit: 100,

    standardHeaders: "draft-8",

    legacyHeaders: false

});

app.use("/api/", limiter);


app.use(express.json({
    limit: "1mb",

    verify: (req, res, buffer) => {
        req.rawBody = Buffer.from(buffer);
    }
}));

app.use("/api/health", healthRoutes);

app.use("/api/chat", chatRoutes);

app.use("/api/conversations", conversationsRoutes);

app.use("/api/knowledge", knowledgeRoutes);

app.use("/webhooks", webhookRoutes);

app.use(errorHandler);

app.use((req, res) => {

    res.status(404).json({
        error: "Ruta no encontrada"
    });

});

module.exports = app;