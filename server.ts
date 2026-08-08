import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route for AI Pharmacy Location Text Generation
  app.post('/api/gemini/location-text', async (req, res) => {
    try {
      const {
        phone = '',
        recipientName = '',
        note = '',
        storeName = 'PharmaPro Pharmacy',
        branch = 'Main Branch',
        address = 'Bole Road, Near Central Hospital, Addis Ababa',
        phoneNum = '+251 911 234 567',
        googleMapsUrl = 'https://maps.google.com/?q=Addis+Ababa+Pharmacy'
      } = req.body;

      const apiKey = process.env.GEMINI_API_KEY;

      if (!apiKey) {
        // High quality fallback message if GEMINI_API_KEY is missing
        let textMsg = `📍 *${storeName.toUpperCase()} (${branch}) LOCATION*\n\n`;
        if (recipientName) textMsg += `Hello ${recipientName}! 👋\n`;
        textMsg += `Here is our exact pharmacy location and details:\n\n`;
        textMsg += `🏢 *Store Name:* ${storeName}\n`;
        textMsg += `📍 *Address:* ${address}\n`;
        textMsg += `📞 *Hotline:* ${phoneNum}\n`;
        textMsg += `🗺️ *Google Maps:* ${googleMapsUrl}\n`;
        textMsg += `⏰ *Hours:* Mon - Sun (8:00 AM - 10:00 PM)\n`;
        if (note) textMsg += `\n💬 *Note:* ${note}\n`;
        textMsg += `\nWe look forward to serving you!`;

        return res.json({
          success: true,
          textMessage: textMsg,
          fallback: true
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const prompt = `You are a helpful AI assistant for ${storeName} (${branch}).
Draft a concise, courteous, and professional SMS / WhatsApp text message to send a patient/customer our pharmacy's location and directions.

Details:
- Recipient Name: ${recipientName || 'Valued Customer'}
- Customer Context / Note: ${note || 'Standard location query'}
- Store Name: ${storeName}
- Branch: ${branch}
- Address / Directions: ${address}
- Contact Phone: ${phoneNum}
- Google Maps Link: ${googleMapsUrl}
- Operating Hours: Mon-Sun 8:00 AM - 10:00 PM

Requirements:
1. Use clean emojis and clear section formatting (bullet points).
2. Include the Google Maps link, address, hotline, and operating hours.
3. Keep the tone warm, welcoming, and helpful.
4. Keep it concise so it fits nicely in WhatsApp or SMS text messages.
Return ONLY the text message body. Do not include markdown code block quotes.`;

      const aiResponse = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt
      });

      const generatedText = aiResponse.text || '';

      res.json({
        success: true,
        textMessage: generatedText.trim()
      });
    } catch (err: any) {
      console.error('Gemini Location Text API Error:', err);
      res.status(500).json({
        success: false,
        error: err.message || 'Failed to generate location text'
      });
    }
  });

  // Vite Middleware for Development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
