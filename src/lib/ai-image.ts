import fs from "fs";

function loadEnvKey(varName: string): string {
  if (process.env[varName]) return process.env[varName]!.trim();
  const candidates = [
    "/Users/roo/.gemini/antigravity/scratch/mushroom-bot/.env.local",
    "/Users/roo/.gemini/antigravity/scratch/mushroom-bot/.env",
    "/Users/roo/.gemini/antigravity/scratch/seo-writer/.env",
  ];
  for (const envPath of candidates) {
    try {
      if (fs.existsSync(envPath)) {
        for (const l of fs.readFileSync(envPath, "utf-8").split("\n")) {
          if (l.trim().startsWith(`${varName}=`)) {
            const val = l.trim().split("=").slice(1).join("=").trim().replace(/^["']|["']$/g, "");
            if (val) return val;
          }
        }
      }
    } catch {
      // ignore
    }
  }
  return "";
}

export interface GenerateAiImageOptions {
  prompt: string;
  aspectRatio?: "1:1" | "16:9" | "4:5" | "4:3";
  resolution?: "1K" | "2K" | "4K";
  outputFormat?: "png" | "jpeg";
  referenceDataUri?: string;
}

export interface GenerateAiImageResult {
  buffer: Buffer;
  provider: "kie-nano-banana-pro" | "gemini" | "openai-gpt-image-2" | "openai-gpt-image-2.5" | "fal";
  remoteUrl?: string;
}

function mapAspectToOpenAiSize(aspect: string): string {
  if (aspect === "16:9" || aspect === "4:3") return "1536x1024";
  if (aspect === "4:5") return "1024x1536";
  return "1024x1024";
}

function parseDataUri(uri: string): { mimeType: string; data: string } | null {
  const m = uri.match(/^data:([^;]+);base64,(.+)$/);
  if (!m) return null;
  return { mimeType: m[1], data: m[2] };
}

/**
 * Multi-provider AI image generator (Kie.ai Nano Banana Pro -> Gemini -> OpenAI gpt-image-2 -> FAL):
 * 1. Priority #1: Kie.ai API (nano-banana-pro 2K) whenever KIE_API_KEY is configured
 * 2. Priority #2: Google Gemini Image (gemini-3-pro-image -> gemini-3.1-flash-image -> gemini-2.5-flash-image)
 * 3. Fallback #3: OpenAI ChatGPT Image (gpt-image-2 -> gpt-image-2.5-flare)
 * 4. Fallback #4: FAL Nano Banana Pro
 */
export async function generateAiImage(opts: GenerateAiImageOptions): Promise<GenerateAiImageResult> {
  const aspect = opts.aspectRatio || "1:1";
  const errors: string[] = [];

  // 0. Priority #1: Kie.ai API (nano-banana-pro, 4K) with 1 automatic retry on transient Internal Error
  const kieKey = loadEnvKey("KIE_API_KEY");
  if (kieKey) {
    for (let kieTry = 0; kieTry < 2; kieTry++) {
      try {
        const inputPayload: Record<string, unknown> = {
          prompt: opts.prompt,
          aspect_ratio: aspect,
          resolution: opts.resolution || "4K",
          output_format: opts.outputFormat || "png",
        };
        if (opts.referenceDataUri && opts.referenceDataUri.startsWith("http")) {
          inputPayload.image_input = [opts.referenceDataUri];
        }

        const createRes = await fetch("https://api.kie.ai/api/v1/jobs/createTask", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${kieKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "nano-banana-pro",
            input: inputPayload,
          }),
        });

        const createJson = (await createRes.json()) as {
          code?: number;
          msg?: string;
          message?: string;
          data?: { taskId?: string };
        };

        const taskId = createJson?.data?.taskId;
        let shouldRetry = false;
        if (createRes.ok && taskId) {
          // Poll recordInfo up to ~200s (80 x 2.5s) to accommodate full native 4K generation
          for (let attempt = 0; attempt < 80; attempt++) {
            await new Promise((r) => setTimeout(r, 2500));
            const pollRes = await fetch(
              `https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${encodeURIComponent(taskId)}`,
              {
                headers: { Authorization: `Bearer ${kieKey}` },
              }
            );
            if (!pollRes.ok) continue;
            const pollJson = (await pollRes.json()) as {
              data?: {
                state?: string;
                status?: string;
                resultJson?: string;
                failMsg?: string;
              };
            };
            const state = (pollJson.data?.state || pollJson.data?.status || "").toLowerCase();
            if (state === "success" || state === "completed" || state === "done") {
              let resultUrl = "";
              try {
                const parsed = JSON.parse(pollJson.data?.resultJson || "{}") as {
                  resultUrls?: string[];
                  images?: string[];
                };
                resultUrl = parsed.resultUrls?.[0] || parsed.images?.[0] || "";
              } catch {
                // ignore
              }
              if (resultUrl) {
                const imgRes = await fetch(resultUrl);
                if (imgRes.ok) {
                  return {
                    buffer: Buffer.from(await imgRes.arrayBuffer()),
                    provider: "kie-nano-banana-pro",
                    remoteUrl: resultUrl,
                  };
                }
              }
              errors.push("Kie.ai: succeeded but no resultUrl");
              break;
            }
            if (state === "fail" || state === "failed" || state === "error") {
              const msg = pollJson.data?.failMsg || "unknown";
              if (kieTry === 0 && /internal/i.test(msg)) {
                shouldRetry = true;
              } else {
                errors.push(`Kie.ai failed: ${msg}`);
              }
              break;
            }
          }
        } else {
          errors.push(`Kie.ai createTask(${createJson.code || createRes.status}): ${createJson.msg || createJson.message || "error"}`);
        }

        if (shouldRetry) {
          await new Promise((r) => setTimeout(r, 3000));
          continue;
        }
        break;
      } catch (e) {
        errors.push(`Kie.ai: ${e instanceof Error ? e.message : String(e)}`);
        break;
      }
    }
  }

  // 1. Priority #2: Google Gemini Image Generation (supports reference images & aspect ratio)
  const geminiKey = loadEnvKey("GEMINI_API_KEY");
  if (geminiKey) {
    const parts: Record<string, unknown>[] = [{ text: opts.prompt }];
    if (opts.referenceDataUri) {
      const parsed = parseDataUri(opts.referenceDataUri);
      if (parsed) {
        parts.unshift({ inlineData: { mimeType: parsed.mimeType, data: parsed.data } });
      }
    }

    for (const model of ["gemini-3-pro-image", "gemini-3.1-flash-image", "gemini-2.5-flash-image"] as const) {
      try {
        const gemRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: {
                responseModalities: ["IMAGE"],
                imageConfig: { aspectRatio: aspect },
              },
            }),
          }
        );
        if (gemRes.ok) {
          const gemJson = (await gemRes.json()) as {
            candidates?: { content?: { parts?: { inlineData?: { data?: string } }[] } }[];
          };
          const b64 = gemJson.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData?.data;
          if (b64) {
            return {
              buffer: Buffer.from(b64, "base64"),
              provider: "gemini",
            };
          }
        } else {
          const errTxt = await gemRes.text();
          errors.push(`Gemini ${model}(${gemRes.status}): ${errTxt.slice(0, 120)}`);
          // If 402 billing depleted, skip remaining Gemini models immediately to avoid wasted latency
          if (gemRes.status === 402) break;
        }
      } catch (e) {
        errors.push(`Gemini ${model}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }

  // 2. Automatic Fallback #2: OpenAI ChatGPT Image (2026 flagship gpt-image-2 -> gpt-image-2.5-flare)
  const openaiKey = loadEnvKey("OPENAI_API_KEY");
  const openaiBase = (loadEnvKey("OPENAI_BASE_URL") || "https://api.openai.com/v1").replace(/\/$/, "");
  if (openaiKey) {
    for (const model of ["gpt-image-2", "gpt-image-2.5-flare"] as const) {
      try {
        const size = mapAspectToOpenAiSize(aspect);
        const oaRes = await fetch(`${openaiBase}/images/generations`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model,
            prompt: opts.prompt.slice(0, 3900),
            n: 1,
            size,
            quality: "high",
          }),
        });

        if (oaRes.ok) {
          const oaJson = (await oaRes.json()) as {
            data?: { b64_json?: string; url?: string }[];
          };
          const first = oaJson.data?.[0];
          const providerName = model === "gpt-image-2" ? "openai-gpt-image-2" : "openai-gpt-image-2.5";
          if (first?.b64_json) {
            return {
              buffer: Buffer.from(first.b64_json, "base64"),
              provider: providerName,
            };
          }
          if (first?.url) {
            const imgRes = await fetch(first.url);
            if (imgRes.ok) {
              return {
                buffer: Buffer.from(await imgRes.arrayBuffer()),
                provider: providerName,
                remoteUrl: first.url,
              };
            }
          }
        } else {
          const errTxt = await oaRes.text();
          errors.push(`OpenAI ${model}(${oaRes.status}): ${errTxt.slice(0, 120)}`);
        }
      } catch (e) {
        errors.push(`OpenAI ${model}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }

  // 3. Automatic Fallback #3: FAL Nano Banana Pro
  const falKey = loadEnvKey("FAL_API_KEY") || loadEnvKey("FAL_KEY");
  if (falKey) {
    try {
      const endpoint = opts.referenceDataUri
        ? "https://fal.run/fal-ai/nano-banana-pro/edit"
        : "https://fal.run/fal-ai/nano-banana-pro";
      const payload: Record<string, unknown> = {
        prompt: opts.prompt,
        aspect_ratio: aspect,
        resolution: opts.resolution || "2K",
        output_format: opts.outputFormat || "png",
        num_images: 1,
      };
      if (opts.referenceDataUri) payload.image_urls = [opts.referenceDataUri];
      const falRes = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Key ${falKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      if (falRes.ok) {
        const falJson = (await falRes.json()) as { images?: { url?: string }[] };
        const url = falJson.images?.[0]?.url;
        if (url) {
          const imgRes = await fetch(url);
          if (imgRes.ok) {
            return {
              buffer: Buffer.from(await imgRes.arrayBuffer()),
              provider: "fal",
              remoteUrl: url,
            };
          }
        }
      } else {
        const errTxt = await falRes.text();
        errors.push(`FAL(${falRes.status}): ${errTxt.slice(0, 120)}`);
      }
    } catch (e) {
      errors.push(`FAL: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  throw new Error(`全部生图引擎不可用（已依次尝试 Gemini → ChatGPT → FAL）：${errors.join(" | ")}`);
}
