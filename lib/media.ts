import fs from "fs";
import path from "path";

export type MediaItem = {
  src: string;
  loops: number;
};

const mediaDir = path.join(process.cwd(), "public", "media");
const validExtensions = new Set([".mp4", ".webm", ".gif", ".jpg", ".png"]);

export function getMediaItems(): MediaItem[] {
  if (!fs.existsSync(mediaDir)) {
    return [];
  }

  const entries = fs.readdirSync(mediaDir, { withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => validExtensions.has(path.extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({
      src: `/media/${encodeURIComponent(name)}`,
      loops: 1,
    }));
}
