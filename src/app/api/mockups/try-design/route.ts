import fs from "fs";
import { NextResponse } from "next/server";
import { autoRemoveSolidBackground, compositeDesignOnMockup } from "@/lib/mockup-engine";
import { resolveDataFilePath } from "@/lib/store";

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const mockupImageUrl = String(formData.get("mockupImageUrl") || "").trim();
  const isDarkGarment = String(formData.get("isDarkGarment") || "true") === "true";

  if (!file || !mockupImageUrl) {
    return NextResponse.json({ error: "请上传设计图并选择已就绪的空白母版" }, { status: 400 });
  }

  const mockupPath = resolveDataFilePath(mockupImageUrl);
  if (!mockupPath || !fs.existsSync(mockupPath)) {
    return NextResponse.json({ error: "找不到对应的空白母版文件" }, { status: 404 });
  }

  try {
    const rawBuf = Buffer.from(await file.arrayBuffer());
    const cleaned = await autoRemoveSolidBackground(rawBuf);
    const mockupBuf = fs.readFileSync(mockupPath);

    const composited = await compositeDesignOnMockup(mockupBuf, cleaned.buffer, {
      blendMode: isDarkGarment ? "screen" : "multiply",
      blendOpacity: 0.92,
      scale: 0.42,
      xOffset: 0,
      yRatio: 0.21,
      isDarkGarment,
    });

    const previewDataUri = `data:image/jpeg;base64,${composited.toString("base64")}`;
    return NextResponse.json({ ok: true, previewDataUri });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "试套设计图失败" },
      { status: 500 }
    );
  }
}
