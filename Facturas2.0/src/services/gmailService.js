const mcpClient = require('./mcpClient');
const path = require('path');

class GmailService {
  async getNewInvoices(startTime = null) {
    try {
      let query = 'is:unread has:attachment';
      if (startTime) {
        // startTime debe ser un timestamp en segundos
        query += ` after:${Math.floor(startTime / 1000)}`;
      }
      
      const response = await mcpClient.callTool("gmail", "list_messages", {
        query: query
      });
      const messages = JSON.parse(response.content[0].text);
      
      const results = [];
      for (const msg of messages) {
        const attachRes = await mcpClient.callTool("gmail", "get_attachments", {
          messageId: msg.id
        });
        const attachments = JSON.parse(attachRes.content[0].text);
        
        // Solo nos interesan PDF o imágenes
        const validAttachments = attachments.filter(a => 
          a.mimeType === 'application/pdf' || a.mimeType.startsWith('image/')
        );

        if (validAttachments.length > 0) {
          results.push({
            messageId: msg.id,
            attachments: validAttachments
          });
        } else {
          // Si no tiene adjuntos válidos, lo marcamos como leído para no reintentar
          await this.markProcessed(msg.id);
        }
      }
      return results;
    } catch (error) {
      console.error('Error en GmailService:', error.message);
      return [];
    }
  }

  async downloadAttachment(messageId, attachmentId, destPath) {
    await mcpClient.callTool("gmail", "download_attachment", {
      messageId,
      attachmentId,
      destPath
    });
    return destPath;
  }

  async markProcessed(messageId) {
    await mcpClient.callTool("gmail", "mark_as_read", { messageId });
  }
}

module.exports = new GmailService();
