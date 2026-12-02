import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { DATA_ROOT } from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  const safePath = path.normalize(path.join(DATA_ROOT, ...segments));
  if (!safePath.startsWith(DATA_ROOT) || !fs.existsSync(safePath)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const buf = fs.readFileSync(safePath);
  const ext = path.extname(safePath).toLowerCase();
  const mime =
    ext === ".png"
      ? "image/png"
      : ext === ".jpg" || ext === ".jpeg"
      ? "image/jpeg"
      : ext === ".svg"
      ? "image/svg+xml"
      : "application/octet-stream";

  return new NextResponse(buf, {
    headers: {
      "Content-Type": mime,
      "Cache-Control": "no-store",
    },
  });
}
