const pool = require("../config/database");

// Buscar usuario por ID
async function findUserById(userId) {

    const [rows] = await pool.execute(
        "SELECT id, name FROM users WHERE id = ?",
        [userId]
    );

    return rows[0] || null;
}


// Crear una conversación
async function createConversation(userId) {

    const [result] = await pool.execute(

        "INSERT INTO conversations (user_id) VALUES (?)",

        [userId]

    );

    return result.insertId;
}


// Buscar una conversación de un usuario
async function findConversationById(conversationId, userId) {

    const [rows] = await pool.execute(

        `SELECT id, user_id, status
         FROM conversations
         WHERE id = ? AND user_id = ?`,

        [conversationId, userId]

    );

    return rows[0] || null;
}


// Guardar un mensaje
async function saveMessage(conversationId, role, content) {

    const [result] = await pool.execute(

        `INSERT INTO messages
        (conversation_id, role, content)
        VALUES (?, ?, ?)`,

        [conversationId, role, content]

    );

    return result.insertId;
}


// Consultar conversaciones de un usuario
async function getConversationsByUserId(userId) {

    const [rows] = await pool.execute(

        `SELECT id, user_id, status, created_at, updated_at
         FROM conversations
         WHERE user_id = ?
         ORDER BY updated_at DESC`,

        [userId]

    );

    return rows;
}


// Consultar mensajes de una conversación
async function getMessagesByConversationId(conversationId) {

    const [rows] = await pool.execute(

        `SELECT id, role, content, created_at
         FROM messages
         WHERE conversation_id = ?
         ORDER BY id ASC`,

        [conversationId]

    );

    return rows;
}

async function getRecentMessagesByConversationId(
    conversationId,
    limit = 10
) {

    // Limitar la cantidad de mensajes recuperados
    const safeLimit = Math.max(
        1,
        Math.min(Number(limit) || 10, 20)
    );

    const [rows] = await pool.execute(

        `SELECT role, content, created_at
         FROM messages
         WHERE conversation_id = ?
         ORDER BY id DESC
         LIMIT ?`,

        [conversationId, safeLimit]

    );

    // Invertimos para mantener el orden cronológico
    return rows.reverse();

}

async function registrarEvento(waMessageId) {

    const [result] = await pool.execute(

        `INSERT IGNORE INTO processed_webhook_messages
        (wa_message_id, status)
        VALUES (?, 'received')`,

        [waMessageId]

    );

    return result.affectedRows === 1;

}

async function findOrCreateUserByWhatsApp(waId, name) {

    await pool.execute(

        `INSERT IGNORE INTO users (name, whatsapp_id)
         VALUES (?, ?)`,

        [name || waId, waId]

    );

    const [rows] = await pool.execute(

        `SELECT id
         FROM users
         WHERE whatsapp_id = ?`,

        [waId]

    );

    if (!rows[0]) {
        throw new Error("No se pudo crear el usuario de WhatsApp");
    }

    return rows[0].id;

}


async function findOrCreateOpenConversation(userId) {

    const [rows] = await pool.execute(

        `SELECT id
         FROM conversations
         WHERE user_id = ?
         AND status = 'open'
         ORDER BY updated_at DESC
         LIMIT 1`,

        [userId]

    );

    if (rows.length > 0) {
        return rows[0].id;
    }

    return createConversation(userId);

}


async function registrarWebhookMessage(waMessageId) {

    const [result] = await pool.execute(

        `INSERT IGNORE INTO processed_webhook_messages
        (wa_message_id, status)
        VALUES (?, 'received')`,

        [waMessageId]

    );

    return result.affectedRows === 1;

}


async function actualizarEstadoWebhook(waMessageId, status, error = null) {

    await pool.execute(

        `UPDATE processed_webhook_messages
         SET status = ?, error_message = ?
         WHERE wa_message_id = ?`,

        [status, error, waMessageId]

    );

}


module.exports = {
    findUserById,
    createConversation,
    findConversationById,
    saveMessage,
    getConversationsByUserId,
    getMessagesByConversationId,
    getRecentMessagesByConversationId,
    findOrCreateUserByWhatsApp,
    findOrCreateOpenConversation,
    registrarWebhookMessage,
    actualizarEstadoWebhook
};