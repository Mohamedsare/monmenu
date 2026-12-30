import { NextResponse } from "next/server";
import { lireSuivi } from "@/lib/suivi";

export async function GET(_: Request, { params }: { params: Promise<{ jeton: string }> }) {
  try {
    const s = await lireSuivi((await params).jeton);
    return NextResponse.json(s, { status: s ? 200 : 404, headers: { "cache-control": "no-store" } });
  } catch { return NextResponse.json(null, { status: 503 }); }
}
