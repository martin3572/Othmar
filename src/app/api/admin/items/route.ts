import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { getAdminItems, saveItem, validateItemInput, type ItemInput } from "@/lib/admin-items";

export const runtime = "nodejs";

async function adminId() {
  const user = await getCurrentUser();
  return user?.role === "admin" ? user.id : null;
}

export async function GET() {
  if (!(await adminId())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  return NextResponse.json({ items: await getAdminItems() });
}

export async function POST(request: Request) {
  const actorId = await adminId();
  if (!actorId) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  let body: { id?: string; item?: ItemInput };
  try {
    body = (await request.json()) as { id?: string; item?: ItemInput };
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  if (!body.item) return NextResponse.json({ error: "item payload is required" }, { status: 400 });
  const errors = validateItemInput(body.item);
  if (errors.length) return NextResponse.json({ errors }, { status: 400 });

  try {
    const item = await saveItem(body.item, actorId, body.id);
    revalidatePath("/game/inventory");
    revalidatePath("/admin/items");
    return NextResponse.json({ item }, { status: body.id ? 200 : 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "save failed" },
      { status: 409 },
    );
  }
}
