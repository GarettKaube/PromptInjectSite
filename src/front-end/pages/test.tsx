import { readFile } from 'node:fs/promises';

interface Image {
  image: string;
}

async function loadModelImageName(filePath: string): Promise<string> {
    const rawData = await readFile(filePath, 'utf-8');
    const image: Image = JSON.parse(rawData);
    return image.image;
  }

const image_name = loadModelImageName("./current-docker-image.json")

console.log("yoo",image_name)