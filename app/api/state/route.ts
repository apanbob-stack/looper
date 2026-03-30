import { mergeState, state } from "@/lib/state";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(state, {
    headers: {
      "cache-control": "no-store, no-cache, must-revalidate, proxy-revalidate",
    },
  });
}

export async function POST(request: NextRequest) {
  const update = await request.json();
  return NextResponse.json(mergeState(update));
}
