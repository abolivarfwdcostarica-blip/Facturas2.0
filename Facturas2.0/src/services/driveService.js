const mcpClient = require('./mcpClient');
const path = require('path');

class DriveService {
  async listFiles(folderId) {
    try {
      const response = await mcpClient.callTool("drive", "list_files", { folderId });
      return JSON.parse(response.content[0].text);
    } catch (error) {
      console.error('Error MCP al listar archivos:', error.message);
      throw error;
    }
  }

  async downloadFile(fileId, destPath) {
    try {
      await mcpClient.callTool("drive", "download_file", { fileId, destPath });
      return destPath;
    } catch (error) {
      console.error('Error MCP al descargar archivo:', error.message);
      throw error;
    }
  }

  async moveFile(fileId, targetFolderId) {
    // Opcional
  }
}

module.exports = new DriveService();
