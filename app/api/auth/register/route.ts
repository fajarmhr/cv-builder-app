import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession, hashPassword, readAuthBody } from "@/lib/auth";
import { PayloadTooLargeError } from "@/lib/utils/request-body";

export async function POST(req: NextRequest) {
  try {
    const { username, password, fullName } = await readAuthBody(req);

    if (
      typeof username !== "string" || !username.trim() ||
      typeof password !== "string" || !password ||
      typeof fullName !== "string" || !fullName.trim()
    ) {
      return NextResponse.json(
        { error: "Username, password, and full name are required" },
        { status: 400 }
      );
    }

    const normalizedUsername = username.trim().toLowerCase();

    if (normalizedUsername.length < 3) {
      return NextResponse.json(
        { error: "Username must be at least 3 characters" },
        { status: 400 }
      );
    }
    if (Buffer.byteLength(password, "utf8") > 72) {
      return NextResponse.json(
        { error: "Password must be at most 72 bytes in UTF-8" },
        { status: 400 }
      );
    }
    if ([...password].length < 15) {
      return NextResponse.json(
        { error: "Password must be at least 15 characters" },
        { status: 400 }
      );
    }

    const session = await getSession();
    const existing = await prisma.user.findUnique({
      where: { username: normalizedUsername },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Username is already taken" },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        username: normalizedUsername,
        passwordHash,
        fullName: fullName.trim(),
      },
      select: { id: true },
    });

    session.userId = user.id;
    session.loginTime = Date.now();
    await session.save();

    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      return NextResponse.json({ error: "Request body is too large" }, { status: 413 });
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json(
        { error: "Username is already taken" },
        { status: 409 }
      );
    }
    console.error("Registration failed");
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
