/**
 * CLIENTE MCP: Orquestador de Conexiones
 * 
 * Este servicio es el encargado de gestionar las conexiones con los diferentes 
 * servidores MCP (Drive, Gmail, etc.). 
 * 
 * Funciones clave:
 * - connect(): Inicia el proceso del servidor y establece un canal de comunicación (Stdio).
 * - callTool(): Ejecuta una función específica en uno de los servidores conectados.
 */
const { Client } = require("@modelcontextprotocol/sdk/client/index.js");
const { StdioClientTransport } = require("@modelcontextprotocol/sdk/client/stdio.js");

class MCPClient {
  constructor() {
    this.clients = new Map();
  }

  async connect(name, serverPath, env = {}) {
    try {
      const transport = new StdioClientTransport({
        command: "node",
        args: [serverPath],
        env: { ...process.env, ...env }
      });

      const client = new Client(
        {
          name: `InvoiceProcessorClient-${name}`,
          version: "1.0.0",
        },
        {
          capabilities: {
            tools: {},
          },
        }
      );

      await client.connect(transport);
      this.clients.set(name, client);
      console.log(`Conectado al servidor MCP [${name}]:`, serverPath);
    } catch (error) {
      console.error(`Error al conectar con el servidor MCP [${name}]:`, error.message);
      throw error;
    }
  }

  async callTool(serverName, toolName, args = {}) {
    const client = this.clients.get(serverName);
    if (!client) throw new Error(`Cliente MCP [${serverName}] no conectado`);
    
    try {
      return await client.callTool({
        name: toolName,
        arguments: args,
      });
    } catch (error) {
      console.error(`Error llamando a la herramienta ${toolName} en [${serverName}]:`, error.message);
      throw error;
    }
  }
}

module.exports = new MCPClient();
