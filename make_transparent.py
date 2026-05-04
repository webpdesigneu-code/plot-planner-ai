from PIL import Image
import glob
import os

for filepath in glob.glob('public/assets/*.png'):
    print(f"Processing {filepath}...")
    img = Image.open(filepath).convert("RGBA")
    datas = img.getdata()
    
    newData = []
    # Using a threshold to catch off-white pixels as well
    for item in datas:
        # item is (R, G, B, A)
        if item[0] > 230 and item[1] > 230 and item[2] > 230:
            newData.append((255, 255, 255, 0))
        else:
            newData.append(item)
            
    img.putdata(newData)
    img.save(filepath, "PNG")
    print(f"Saved {filepath}")

