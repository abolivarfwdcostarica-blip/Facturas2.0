/**
 * SERVIDOR MCP: Gmail
 * 
 * Este servidor MCP permite a la aplicación interactuar con Gmail de forma estandarizada.
 * Utiliza OAuth2 para acceder a cuentas personales de Gmail de forma segura.
 */
const { Server } = require("@modelcontextprotocol/sdk/server/index.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { CallToolRequestSchema, ListToolsRequestSchema } = require("@modelcontextprotocol/sdk/types.js");
const { google } = require('googleapis');
const fs = require('fs');

const server = new Server(
  {
    name: "gmail-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Configuración de Auth (OAuth2 para cuenta personal)
const oAuth2Client = new google.auth.OAuth2(
  process.env.GMAIL_CLIENT_ID,
  process.env.GMAIL_CLIENT_SECRET,
  process.env.GMAIL_REDIRECT_URI
);

oAuth2Client.setCredentials({
  refresh_token: process.env.GMAIL_REFRESH_TOKEN
});

const gmail = google.gmail({ version: 'v1', auth: oAuth2Client });

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "list_messages",
        description: "Lista correos no leídos que tienen archivos adjuntos",
        inputSchema: {
          type: "object",
          properties: {
            query: { type: "string", description: "Query de búsqueda (ej: 'is:unread has:attachment')" },
          },
        },
      },
      {
        name: "get_attachments",
        description: "Obtiene información de los adjuntos de un mensaje",
        inputSchema: {
          type: "object",
          properties: {
            messageId: { type: "string" },
          },
          required: ["messageId"],
        },
      },
      {
        name: "download_attachment",
        description: "Descarga un archivo adjunto de Gmail",
        inputSchema: {
          type: "object",
          properties: {
            messageId: { type: "string" },
            attachmentId: { type: "string" },
            destPath: { type: "string" },
          },
          required: ["messageId", "attachmentId", "destPath"],
        },
      },
      {
        name: "mark_as_read",
        description: "Marca un mensaje como leído (quita etiqueta UNREAD)",
        inputSchema: {
          type: "object",
          properties: {
            messageId: { type: "string" },
          },
          required: ["messageId"],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === "list_messages") {
      const res = await gmail.users.messages.list({
        userId: 'me',
        q: args.query || 'is:unread has:attachment',
      });
      return { content: [{ type: "text", text: JSON.stringify(res.data.messages || []) }] };
    }

    if (name === "get_attachments") {
      const res = await gmail.users.messages.get({
        userId: 'me',
        id: args.messageId,
      });
      
      const parts = res.data.payload.parts || [];
      const attachments = parts
        .filter(part => part.filename && part.body.attachmentId)
        .map(part => ({
          filename: part.filename,
          mimeType: part.mimeType,
          attachmentId: part.body.attachmentId
        }));

      return { content: [{ type: "text", text: JSON.stringify(attachments) }] };
    }

    if (name === "download_attachment") {
      const res = await gmail.users.messages.attachments.get({
        userId: 'me',
        messageId: args.messageId,
        id: args.attachmentId,
      });

      const data = Buffer.from(res.data.data, 'base64');
      fs.writeFileSync(args.destPath, data);
      
      return { content: [{ type: "text", text: `Archivo guardado en ${args.destPath}` }] };
    }

    if (name === "mark_as_read") {
      await gmail.users.messages.modify({
        userId: 'me',
        id: args.messageId,
        resource: {
          removeLabelIds: ['UNREAD'],
        },
      });
      return { content: [{ type: "text", text: "Mensaje marcado como leído" }] };
    }

    throw new Error(`Herramienta no encontrada: ${name}`);
  } catch (error) {
    console.error(`[Gmail MCP Error] ${name}:`, error);
    return {
      isError: true,
      content: [{ type: "text", text: error.message }],
    };
  }
});

const transport = new StdioServerTransport();
server.connect(transport).catch(console.error);
