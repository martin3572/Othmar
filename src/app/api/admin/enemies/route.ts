import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { isEnemyCreatureInput, validateEnemyInput } from "@/lib/enemy-contracts";
import { getAdminEnemies, saveEnemy } from "@/lib/enemies";

export const runtime = "nodejs";

async function adminId() {
  const user = await getCurrentUser();
  return user?.role === "admin" ? user.id : null;
}

export async function GET() {
  if (!(await adminId())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  return NextResponse.json({ enemies: await getAdminEnemies() });
}

export async function POST(request: Request) {
  const actorId = await adminId();
  if (!actorId) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "request body must be an object" }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  if (payload.id !== undefined && typeof payload.id !== "string") {
    return NextResponse.json({ error: "id must be a string" }, { status: 400 });
  }
  if (!isEnemyCreatureInput(payload.enemy)) {
    return NextResponse.json({ errors: ["Enemy payload is incomplete or invalid."] }, { status: 400 });
  }
  const errors = validateEnemyInput(payload.enemy);
  if (errors.length) return NextResponse.json({ errors }, { status: 400 });

  try {
    const enemy = await saveEnemy(payload.enemy, actorId, payload.id);
    revalidatePath("/admin/enemies");
    revalidatePath("/game/expeditions");
    return NextResponse.json({ enemy }, { status: payload.id ? 200 : 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "An enemy with that slug already exists." }, { status: 409 });
    }
    throw error;
  }
}
