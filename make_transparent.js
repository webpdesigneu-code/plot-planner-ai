const { Jimp } = require('jimp');
const glob = require('glob');

async function processImages() {
  const files = glob.sync('public/assets/*.png');
  for (const file of files) {
    console.log(`Processing ${file}...`);
    try {
      const image = await Jimp.read(file);
      // Scan all pixels
      image.scan(0, 0, image.bitmap.width, image.bitmap.height, function(x, y, idx) {
        const red = this.bitmap.data[idx + 0];
        const green = this.bitmap.data[idx + 1];
        const blue = this.bitmap.data[idx + 2];
        const alpha = this.bitmap.data[idx + 3];

        // If the pixel is very light (almost white), make it transparent
        if (red > 230 && green > 230 && blue > 230) {
          this.bitmap.data[idx + 3] = 0; // alpha = 0
        }
      });
      await image.write(file);
      console.log(`Saved ${file}`);
    } catch (e) {
      console.error(`Error processing ${file}:`, e);
    }
  }
}

processImages();
