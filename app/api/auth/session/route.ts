import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    const user = await getCurrentUser();
    return NextResponse.json({ isLoggedIn: !!user, user: user ?? null }, { headers });
  } catch {
    return NextResponse.json({ isLoggedIn: false, user: null }, { headers });
  }
}
