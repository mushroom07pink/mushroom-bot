import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";

const SKILLS_DIR = path.join(process.cwd(), "skills");

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();

  const manifestPath = path.join(SKILLS_DIR, "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    return NextResponse.json({ total: 0, skills: [] });
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as {
    updatedAt: string;
    total: number;
    skills: { id: string; category: string; label: string; skillPath: string; installed: boolean }[];
  };

  if (id) {
    const entry = manifest.skills.find((s) => s.id === id);
    if (!entry) {
      return NextResponse.json({ error: `Skill not found: ${id}` }, { status: 404 });
    }
    const fullPath = path.join(process.cwd(), entry.skillPath);
    const content = fs.existsSync(fullPath) ? fs.readFileSync(fullPath, "utf-8") : "";
    return NextResponse.json({ ...entry, content });
  }

  return NextResponse.json(manifest);
}
