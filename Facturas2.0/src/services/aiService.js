const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require('fs');

class AIService {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: "gemini-flash-lite-latest" });
  }

  async extractInvoiceData(filePath, mimeType) {
    try {
      const fileData = fs.readFileSync(filePath);
      const base64Data = fileData.toString('base64');

      const prompt = `
        Extrae los datos de esta factura y devuélvelos estrictamente en formato JSON.
        Si no encuentras un dato, pon null.
        Campos requeridos:
        {
          "proveedor": "Nombre de la empresa",
          "numeroFactura": "ID o número de factura",
          "fecha": "YYYY-MM-DD",
          "subtotal": 0.0,
          "impuestos": 0.0,
          "total": 0.0
        },
      `;

      const result = await this.model.generateContent([
        prompt,
        {
          inlineData: {
            data: base64Data,
            mimeType: mimeType
          }
        }
      ]);

      const response = await result.response;
      let text = response.text();
      
      // Limpiar markdown del JSON si existe
      text = text.replace(/```json/g, '').replace(/```/g, '').trim();
      
      return JSON.parse(text);
    } catch (error) {
      console.error('Error en extracción con IA:', error.message);
      throw error;
    }
  }
}

module.exports = new AIService();
