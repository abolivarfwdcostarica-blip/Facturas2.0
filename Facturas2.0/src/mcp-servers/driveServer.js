/**
 * SERVIDOR MCP: Google Drive
 * 
 * Este archivo implementa un servidor basado en el protocolo MCP (Model Context Protocol).
 * Su función es actuar como un puente entre la aplicación principal y la API de Google Drive.
 */
const { Server } = require("@modelcontextprotocol/sdk/server/index.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { CallToolRequestSchema, ListToolsRequestSchema } = require("@modelcontextprotocol/sdk/types.js");
const { google } = require('googleapis');
const fs = require('fs');

// Este es el servidor MCP que envuelve la funcionalidad de Google Drive
const server = new Server(
  {
    name: "google-drive-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Configuración de Auth (usando las credenciales que ya existen)
const auth = new google.auth.GoogleAuth({
  keyFile: process.env.GOOGLE_APPLICATION_CREDENTIALS,
  scopes: ['https://www.googleapis.com/auth/drive.readonly'],
});
const drive = google.drive({ version: 'v3', auth });

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "list_files",
        description: "Lista archivos de una carpeta de Google Drive",
        inputSchema: {
          type: "object",
          properties: {
            folderId: { type: "string" },
          },
          required: ["folderId"],
        },
      },
      {
        name: "download_file",
        description: "Descarga un archivo de Google Drive",
        inputSchema: {
          type: "object",
          properties: {
            fileId: { type: "string" },
            destPath: { type: "string" },
          },
          required: ["fileId", "destPath"],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === "list_files") {
      const res = await drive.files.list({
        q: `'${args.folderId}' in parents and trashed = false`,
        fields: 'files(id, name, mimeType, createdTime)',
      });
      return { content: [{ type: "text", text: JSON.stringify(res.data.files) }] };
    }

    if (name === "download_file") {
      const dest = fs.createWriteStream(args.destPath);
      const res = await drive.files.get(
        { fileId: args.fileId, alt: 'media' },
        { responseType: 'stream' }
      );
      
      await new Promise((resolve, reject) => {
        res.data.pipe(dest);
        dest.on('finish', resolve);
        dest.on('error', reject);
        res.data.on('error', reject);
      });
      return { content: [{ type: "text", text: `Archivo descargado en ${args.destPath}` }] };
    }

    throw new Error(`Herramienta no encontrada: ${name}`);
  } catch (error) {
    return {
      isError: true,
      content: [{ type: "text", text: error.message }],
    };
  }
});

const transport = new StdioServerTransport();
server.connect(transport).catch(console.error);
