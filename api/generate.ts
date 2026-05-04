import { GoogleGenAI } from '@google/genai';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { prompt } = req.body;
  if (!prompt) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  // Używamy ukrytej zmiennej środowiskowej z serwera Vercel
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Brak GEMINI_API_KEY w ustawieniach Vercel (Environment Variables)' });
  }

  const ai = new GoogleGenAI({ apiKey });

  try {
    const response = await ai.models.generateImages({
      model: 'imagen-4.0-generate-001',
      prompt: prompt,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/jpeg',
        aspectRatio: '16:9'
      }
    });

    if (response.generatedImages && response.generatedImages.length > 0) {
      const base64Image = response.generatedImages[0].image.imageBytes;
      return res.status(200).json({ image: `data:image/jpeg;base64,${base64Image}` });
    } else {
      return res.status(500).json({ error: 'Model nie zwrócił obrazu' });
    }
  } catch (error) {
    console.error("Vercel API Error:", error);
    return res.status(500).json({ error: error.message || 'Wystąpił błąd po stronie serwera AI' });
  }
}
