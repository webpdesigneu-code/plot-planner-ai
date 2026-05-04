import type { PlacedItem } from './App';

export const generatePromptFromLayout = (items: PlacedItem[]): string => {
  if (items.length === 0) {
    return "A hyper-realistic aerial drone photography of a beautiful empty lakeside plot of land, grassy terrain, sunny morning, photorealistic architecture rendering style, 8k resolution, octane render.";
  }

  // Szukamy głównego obiektu (stodoły) jako punktu odniesienia
  const centerItem = items.find(i => i.type === 'cottage') || items[0];
  const otherItems = items.filter(i => i.id !== centerItem.id);

  let prompt = `A hyper-realistic aerial drone photography of a lakeside recreational plot. `;
  
  if (centerItem.type === 'cottage') {
    prompt += `In the center, there is a modern barn style wooden cottage with a dark standing seam metal roof and a wooden patio. `;
  } else if (centerItem.type === 'sauna') {
    prompt += `In the center, there is a small wooden outdoor sauna with a dark roof. `;
  } else if (centerItem.type === 'jacuzzi') {
    prompt += `In the center, there is a round outdoor jacuzzi with blue water. `;
  } else {
    prompt += `In the center, there is a lush green bush. `;
  }

  if (otherItems.length > 0) {
    prompt += `Surrounding it, there are other elements: `;
    otherItems.forEach(item => {
      // Bardzo proste określenie relacji (dla uproszczenia promptu)
      let direction = "";
      if (item.lat > centerItem.lat) direction += "north ";
      if (item.lat < centerItem.lat) direction += "south ";
      if (item.lng > centerItem.lng) direction += "east ";
      if (item.lng < centerItem.lng) direction += "west ";
      
      let itemDesc = "";
      switch (item.type) {
        case 'cottage': itemDesc = "a modern barn cottage"; break;
        case 'sauna': itemDesc = "a small wooden sauna"; break;
        case 'jacuzzi': itemDesc = "an outdoor jacuzzi hot tub"; break;
        case 'bush': itemDesc = "a green deciduous bush"; break;
      }

      prompt += `To the ${direction.trim()} there is ${itemDesc}. `;
    });
  }

  prompt += `The plot borders a beautiful lake at the bottom. Sunny morning lighting, photorealistic architecture rendering style, 8k resolution, highly detailed natural environment, grass and trees in the background.`;

  return prompt;
};
