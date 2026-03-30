import { readExperienceAsset } from "@/lib/experiences";
import { NextRequest, NextResponse } from "next/server";

const contentTypes: Record<string, string> = {
  "index.html": "text/html; charset=utf-8",
  "player.js": "application/javascript; charset=utf-8",
};

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ experience: string; asset: string }> }
) {
  const { experience, asset } = await context.params;

  if (!(asset in contentTypes)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const file = await readExperienceAsset(experience, asset);
    return new NextResponse(file, {
      headers: {
        "content-type": contentTypes[asset],
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
