import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, readAuthBody, verifyPassword } from "@/lib/auth";
import { PayloadTooLargeError } from "@/lib/utils/request-body";

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await readAuthBody(req);

    if (
      typeof username !== "string" || !username.trim() ||
      typeof password !== "string" || !password
    ) {
      return NextResponse.json(
        { error: "Username and password are required" },
        { status: 400 }
      );
    }

    const session = await getSession();
    const normalizedUsername = username.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { username: normalizedUsername },
      select: { id: true, passwordHash: true },
    });

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json(
        { error: "Invalid username or password" },
        { status: 401 }
      );
    }

    session.userId = user.id;
    session.loginTime = Date.now();
    await session.save();

    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof PayloadTooLargeError) {
      return NextResponse.json({ error: "Request body is too large" }, { status: 413 });
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
