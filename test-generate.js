import { GoogleGenAI } from '@google/genai';
const ai = new GoogleGenAI({ apiKey: 'AIzaSyAh9S9EHHDWimGpGECh94L84RJf2Ah-XzU' });

async function testModel(modelName) {
  try {
    console.log(`Testing ${modelName}...`);
    const response = await ai.models.generateImages({
      model: modelName,
      prompt: 'A tiny simple blue cube',
      config: { numberOfImages: 1, outputMimeType: 'image/jpeg', aspectRatio: '1:1' }
    });
    if (response.generatedImages && response.generatedImages.length > 0) {
      console.log(`SUCCESS: ${modelName} works!`);
      return true;
    }
  } catch (e) {
    console.error(`FAILED ${modelName}:`, e.message);
    return false;
  }
}

async function run() {
  const models = [
    'gemini-2.5-flash-image',
    'gemini-3-pro-image-preview',
    'imagen-4.0-generate-001',
    'imagen-3.0-generate-001'
  ];
  for (const m of models) {
    await testModel(m);
  }
}
run();
