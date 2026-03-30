import { promises as fs } from "fs";
import path from "path";

const experiencesDir = path.join(process.cwd(), "experiences");

export async function getExperienceNames() {
  const entries = await fs.readdir(experiencesDir, { withFileTypes: true });
  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
}

export async function readExperienceAsset(experience: string, asset: string) {
  const safeExperience = path.basename(experience);
  const safeAsset = path.basename(asset);
  const filePath = path.join(experiencesDir, safeExperience, safeAsset);

  return fs.readFile(filePath);
}
