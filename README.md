# Chatbot con RAG, memoria y WhatsApp

Backend en **Node.js + Express** de un asistente virtual de atención al cliente. Responde preguntas con **Google Gemini**, a partir de una base de conocimiento propia.

Cómo funciona:
- **RAG:** la información se guarda como vectores en **Qdrant**. Antes de responder, el bot busca los fragmentos más parecidos a la pregunta.
- **Memoria:** guarda las conversaciones en **MySQL**. Así entiende preguntas de seguimiento como "¿y cuánto cuesta?".
- **WhatsApp:** está conectado a la **WhatsApp Cloud API de Meta** mediante un webhook, así que responde directamente en WhatsApp.

> Proyecto de aprendizaje. Funciona en local, con el número de prueba de Meta y un túnel ngrok. Aún no está desplegado en un servidor.

## Funcionalidades

- **Base de conocimiento:** recibe un texto, lo divide en fragmentos de 120 palabras (con 20 de solapamiento), genera sus *embeddings* con Gemini y los guarda en Qdrant.
- **Búsqueda semántica:** encuentra los 3 fragmentos más parecidos a una pregunta, con un puntaje mínimo configurable (`RAG_MIN_SCORE`).
- **Chat con memoria y RAG:**
  - usa los últimos 10 mensajes de la conversación y los documentos recuperados para responder;
  - devuelve la respuesta junto con las fuentes usadas.
- **Historial:** lista las conversaciones de un usuario y los mensajes de cada una.
- **Webhook de WhatsApp:**
  - **Verificación del webhook** (`hub.challenge`) con un token propio.
  - **Validación de la firma `X-Hub-Signature-256`**, con HMAC-SHA256 y el App Secret de Meta. Rechaza con 401 las peticiones que no vienen de Meta.
  - **Idempotencia:** cada mensaje se registra por su ID con `INSERT IGNORE`. Si Meta reenvía un mensaje, no se responde dos veces.
  - **Respuesta inmediata:** devuelve 200 a Meta enseguida y procesa el mensaje después. Cada mensaje guarda su estado: `received`, `processing`, `processed`, `failed` o `ignored`.
  - **Usuarios automáticos:** crea el usuario la primera vez que escribe, identificado por su número de WhatsApp.
- **Seguridad básica:**
  - cabeceras HTTP seguras con `helmet`;
  - límite de 100 peticiones cada 15 minutos en `/api/` con `express-rate-limit`;
  - límite de 1 MB por petición;
  - validación de entradas;
  - manejo centralizado de errores.

## Tecnologías

| Tecnología | Uso |
|---|---|
| Node.js (CommonJS) | Entorno de ejecución. Probado con Node 26. |
| Express 5 | API REST |
| @google/genai 3 | Gemini: generación de respuestas y *embeddings* (`gemini-embedding-001`, 768 dimensiones) |
| Qdrant (`@qdrant/js-client-rest`) | Base de datos vectorial, en Docker |
| MySQL 8 (`mysql2`) | Usuarios, conversaciones, mensajes y control de webhooks |
| WhatsApp Cloud API (Meta) | Recepción y envío de mensajes |
| helmet, express-rate-limit | Seguridad |
| dotenv | Variables de entorno |
| Jest 30 + Supertest | Pruebas |
| nodemon | Reinicio automático en desarrollo |
| ngrok | Exponer el servidor local a Meta durante el desarrollo |

## Arquitectura

```
src/
├── server.js                 → Comprueba MySQL y arranca el servidor
├── app.js                    → Configura Express: middlewares, rutas y errores
├── config/                   → Clientes de MySQL, Gemini y Qdrant
├── routes/                   → Definición de endpoints
├── controllers/              → Validan la petición y arman la respuesta
├── services/
│   ├── chat.services.js      → Flujo de una conversación (memoria + RAG)
│   ├── rag.service.js        → Busca en Qdrant y le pregunta a Gemini
│   ├── vector.service.js     → Guarda y busca vectores en Qdrant
│   ├── embedding.service.js  → Convierte texto en vectores con Gemini
│   └── whatsapp-inbound.service.js → Procesa un mensaje entrante de WhatsApp
├── integrations/
│   └── whatsapp.service.js   → Envía mensajes por la API de Meta
├── repositories/             → Consultas SQL a MySQL
├── middlewares/              → Manejador global de errores
└── utils/text-chunker.js     → Divide textos en fragmentos
tests/                        → Pruebas con Jest
```

**Flujo de un mensaje de WhatsApp:**

```
Usuario → Meta → POST /webhooks → valida firma → registra el mensaje → responde 200
        → busca o crea el usuario y su conversación → recupera el historial
        → busca en Qdrant → Gemini genera la respuesta → guarda en MySQL
        → envía la respuesta por la API de WhatsApp → Usuario
```

## Instalación

**Requisitos:** Node.js 18 o superior, MySQL 8, Docker y una API key de Gemini (de Google AI Studio). Para WhatsApp también necesitas una app en Meta for Developers y ngrok.

1. Clona el repositorio e instala las dependencias:
   ```bash
   git clone https://github.com/francisospino/chatbot-nuevo.git
   cd chatbot-nuevo
   npm install
   ```

2. Crea la base de datos en MySQL:
   ```sql
   CREATE DATABASE chatbot_nuevo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   USE chatbot_nuevo;

   CREATE TABLE users (
     id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
     name VARCHAR(100) NOT NULL,
     whatsapp_id VARCHAR(32) NULL UNIQUE,
     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
   );

   CREATE TABLE conversations (
     id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
     user_id INT UNSIGNED NOT NULL,
     status ENUM('open','closed') DEFAULT 'open',
     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
     updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
     CONSTRAINT fk_conversations_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
   );

   CREATE TABLE messages (
     id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
     conversation_id INT UNSIGNED NOT NULL,
     role ENUM('user','assistant') NOT NULL,
     content TEXT NOT NULL,
     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
     CONSTRAINT fk_messages_conversation FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
   );

   CREATE TABLE processed_webhook_messages (
     id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
     wa_message_id VARCHAR(255) NOT NULL UNIQUE,
     status ENUM('received','processing','processed','failed','ignored') DEFAULT 'received',
     error_message TEXT,
     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
     updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
   );

   -- Usuario de prueba para la API de chat
   INSERT INTO users (name) VALUES ('Usuario de prueba');
   ```

3. Levanta Qdrant con Docker:
   ```bash
   docker run -d --name qdrant-chatbot -p 6333:6333 --restart unless-stopped qdrant/qdrant
   ```
   La colección se crea sola la primera vez que guardas conocimiento.

4. Copia `.env.example` como `.env` y completa los valores (ver la siguiente sección).

5. Arranca el servidor:
   ```bash
   npm run dev     # desarrollo, con nodemon
   npm start       # normal
   ```
   Queda en `http://localhost:3000`.

## Variables de entorno

| Variable | Descripción |
|---|---|
| `PORT` | Puerto del servidor (por defecto `3000`) |
| `GEMINI_API_KEY` | API key de Google AI Studio |
| `GEMINI_MODEL` | Modelo que genera las respuestas (p. ej. un modelo `gemini-*-flash`) |
| `GEMINI_EMBEDDING_MODEL` | Modelo de *embeddings* (`gemini-embedding-001`) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Conexión a MySQL |
| `QDRANT_URL` | URL de Qdrant (por defecto `http://localhost:6333`) |
| `QDRANT_COLLECTION` | Nombre de la colección (por defecto `chatbot_knowledge`) |
| `RAG_MIN_SCORE` | Similitud mínima para usar un fragmento (por defecto `0.35`) |
| `META_VERIFY_TOKEN` | Texto que inventas tú y escribes igual en Meta al configurar el webhook |
| `META_APP_SECRET` | App Secret de tu app en Meta (se usa para validar la firma) |
| `WHATSAPP_ACCESS_TOKEN` | Token de acceso de la WhatsApp Cloud API |
| `WHATSAPP_PHONE_NUMBER_ID` | ID del número de WhatsApp que envía los mensajes |
| `WHATSAPP_API_VERSION` | Versión de la Graph API (p. ej. `v25.0`) |
| `NUMERO_AUTORIZADO_DE_PRUEBA` | Tu número, solo para el script `src/test-whatsapp.js` |

> Nunca subas el archivo `.env`: ya está excluido en `.gitignore`.

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/health` | Comprueba que la API está funcionando |
| POST | `/api/knowledge` | Guarda un texto en la base de conocimiento |
| POST | `/api/knowledge/search` | Búsqueda semántica (sin IA generativa) |
| POST | `/api/knowledge/ask` | Pregunta suelta respondida con RAG, sin memoria |
| POST | `/api/chat` | Mensaje de chat con memoria y RAG |
| GET | `/api/conversations?userId=1` | Conversaciones de un usuario |
| GET | `/api/conversations/{id}/messages?userId=1` | Mensajes de una conversación |
| GET | `/webhooks` | Verificación del webhook por parte de Meta |
| POST | `/webhooks` | Recepción de mensajes de WhatsApp (requiere firma de Meta) |

### Ejemplos

Guardar conocimiento:
```json
POST /api/knowledge
{
  "texto": "El horario de atención es de lunes a viernes de 9:00 a 18:00.",
  "source": "manual-atencion",
  "category": "horarios"
}
```

Conversar (sin `conversationId` se crea una conversación nueva):
```json
POST /api/chat
{ "userId": 1, "mensaje": "¿Cuál es el horario de atención?" }
```

Respuesta:
```json
{
  "conversationId": 6,
  "respuesta": "El horario de atención es de lunes a viernes, de 9:00 a. m. a 6:00 p. m.",
  "fuentes": [{ "categoria": "horarios", "fuente": "manual-atencion", "score": 0.79 }]
}
```

Para seguir la misma conversación, envía el `conversationId` en el siguiente mensaje.

**Códigos de error:**
- `400`: datos inválidos o JSON mal formado;
- `401`: firma de Meta inválida;
- `403`: token de verificación incorrecto;
- `404`: usuario, conversación o ruta inexistente;
- `409`: conversación cerrada;
- `429`: límite de peticiones superado.

## Conectar WhatsApp (desarrollo)

1. Expón el servidor con ngrok: `ngrok http 3000`.
2. En Meta for Developers, abre **WhatsApp → Configuración → Webhook** y llena:
   - **URL de devolución de llamada:** `https://<tu-dominio-ngrok>/webhooks`;
   - **Token de verificación:** el mismo valor de `META_VERIFY_TOKEN`.
3. Suscríbete al campo **`messages`**.
4. Con el número de prueba de Meta, solo puedes escribir a los números que agregues como destinatarios.
5. Fuera de la ventana de 24 horas desde el último mensaje del usuario, Meta solo permite enviar plantillas aprobadas.

## Pruebas

```bash
npm test
```

Son 4 pruebas en 2 archivos:
- `tests/text-chunker.test.js`: la división de textos en fragmentos.
- `tests/api.test.js`: `/api/health` responde 200, y `/api/chat` rechaza un mensaje vacío con 400.

También hay scripts manuales en `src/`:
- `test-chunker.js`;
- `test-embedding.js`;
- `test-whatsapp.js`, que envía un mensaje real a `NUMERO_AUTORIZADO_DE_PRUEBA`.

## Pendiente / limitaciones

- **Sin despliegue:** no está en ningún servidor. Funciona en local, con ngrok y el número de prueba de Meta.
- **Token temporal:** el token de WhatsApp vence cada 24 horas. Para producción se necesita un token permanente de usuario del sistema.
- **Sin reintentos:** si Gemini responde "alta demanda" (503), el mensaje queda como `failed` y no se reintenta.
- **Sin autenticación:** la API de chat confía en el `userId` que recibe.
- **Solo texto:** los mensajes de WhatsApp que no son texto (audio, imagen) se ignoran.
- **Pocas pruebas:** cubren poco. Faltan pruebas de knowledge, conversaciones y webhook.
