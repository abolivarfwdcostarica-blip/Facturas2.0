require('dotenv').config();
const express = require('express');
const cors = require('cors');
const sequelize = require('./config/database');
const Factura = require('./models/Factura');
const driveService = require('./services/driveService');
const gmailService = require('./services/gmailService');
const aiService = require('./services/aiService');
const path = require('path');
const fs = require('fs');
const mcpClient = require('./services/mcpClient');

const app = express();
app.use(cors());
app.use(express.json());

// Endpoint para obtener facturas
app.get('/api/facturas', async (req, res) => {
  try {
    const facturas = await Factura.findAll({
      order: [['createdAt', 'DESC']]
    });
    res.json(facturas);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener facturas' });
  }
});

const TEMP_DIR = path.join(__dirname, '../temp');
if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR);

// Guardamos el momento de arranque menos 15 minutos para margen de maniobra
const BOOT_TIME = Date.now() - (15 * 60 * 1000);
console.log(`Sistema monitoreando desde: ${new Date(BOOT_TIME).toLocaleString()}`);

async function processInvoices() {
  console.log('--- Iniciando ciclo de procesamiento ---');
  
  try {
    const files = await driveService.listFiles(process.env.DRIVE_FOLDER_ID);
    console.log(`Encontrados ${files.length} archivos en Drive.`);

    for (const file of files) {
      // Ignorar archivos creados antes del arranque
      const fileTime = new Date(file.createdTime).getTime();
      if (fileTime < BOOT_TIME) {
        continue;
      }

      console.log(`Revisando archivo: ${file.name} (${file.id})`);

      console.log(`Procesando archivo: ${file.name} (${file.id})`);

      const localPath = path.join(TEMP_DIR, file.name);
      await driveService.downloadFile(file.id, localPath);

      try {
        const data = await aiService.extractInvoiceData(localPath, file.mimeType);
        
        await Factura.create({
          driveFileId: file.id,
          nombreArchivo: file.name,
          ...data,
          status: 'PROCESSED',
          rawResponse: JSON.stringify(data)
        });

        console.log(`✅ Éxito: Factura de ${data.proveedor} guardada.`);
      } catch (error) {
        const errorDetails = error.errors ? error.errors.map(e => e.message).join(', ') : error.message;
        console.error(`❌ Error procesando ${file.name}:`, errorDetails);
        try {
          await Factura.create({
            driveFileId: file.id,
            nombreArchivo: file.name,
            status: 'ERROR'
          });
        } catch (dbError) {
          // Si falla al guardar el error (ej: ya existe), solo lo logueamos
          console.error(`No se pudo guardar el estado de ERROR en DB para ${file.name}`);
        }
      } finally {
        if (fs.existsSync(localPath)) fs.unlinkSync(localPath);
      }
    }
  } catch (error) {
    console.error('Error en el ciclo de Drive:', error.message);
  }

  // Bloque de Gmail (independiente del de Drive)
  try {
    const emails = await gmailService.getNewInvoices(BOOT_TIME);
    if (emails.length > 0) {
      console.log(`Encontrados ${emails.length} correos nuevos con adjuntos.`);
    }

    for (const email of emails) {
      for (const attachment of email.attachments) {
        console.log(`Procesando adjunto: ${attachment.filename} de correo ${email.messageId}`);
        
        const localPath = path.join(TEMP_DIR, `gmail_${attachment.filename}`);
        await gmailService.downloadAttachment(email.messageId, attachment.attachmentId, localPath);

        try {
          const data = await aiService.extractInvoiceData(localPath, attachment.mimeType);
          
          const crypto = require('crypto');
          const uniqueId = crypto.createHash('md5').update(`gmail_${email.messageId}_${attachment.attachmentId}`).digest('hex');
          
          await Factura.create({
            driveFileId: uniqueId,
            nombreArchivo: attachment.filename,
            ...data,
            status: 'PROCESSED',
            rawResponse: JSON.stringify(data)
          });

          console.log(`✅ Éxito (Gmail): Factura de ${data.proveedor} guardada.`);
        } catch (error) {
          const errorDetails = error.errors ? error.errors.map(e => e.message).join(', ') : error.message;
          console.error(`❌ Error procesando adjunto ${attachment.filename}:`, errorDetails);
        } finally {
          if (fs.existsSync(localPath)) fs.unlinkSync(localPath);
        }
      }
      await gmailService.markProcessed(email.messageId);
    }
  } catch (error) {
    console.error('Error en el ciclo de Gmail:', error.message);
  }

  console.log('--- Fin del ciclo. Reintentando en 30s ---');
}

async function start() {
  try {
    // Conectar al servidor MCP de Drive
    const driveServerPath = path.join(__dirname, 'mcp-servers/driveServer.js');
    await mcpClient.connect("drive", driveServerPath);

    // Conectar al servidor MCP de Gmail
    const gmailServerPath = path.join(__dirname, 'mcp-servers/gmailServer.js');
    await mcpClient.connect("gmail", gmailServerPath);
    
    console.log('Clientes MCP (Drive y Gmail) conectados y listos.');

    await sequelize.sync();
    console.log('Base de datos sincronizada.');
    
    // Iniciar servidor web
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
      console.log(`Servidor API corriendo en http://localhost:${PORT}`);
    });
    
    // Ejecutar inmediatamente y luego cada 40 segundos
    processInvoices();
    setInterval(processInvoices, 40000);
    
  } catch (error) {
    console.error('Error al iniciar la aplicación:', error);
  }
}

start();
