import { GoogleGenAI } from '@google/genai';
const ai = new GoogleGenAI({ apiKey: 'AIzaSyAh9S9EHHDWimGpGECh94L84RJf2Ah-XzU' });

async function run() {
  try {
    const models = await ai.models.list();
    for await (const m of models) {
      if (m.name.includes('image')) console.log(m.name);
    }
  } catch (e) {
    console.error(e.message);
  }
}
run();
