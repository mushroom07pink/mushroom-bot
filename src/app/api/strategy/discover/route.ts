import fs from "fs";
import { NextResponse } from "next/server";

function loadOpenAiKey(): { key: string; baseUrl: string } {
  let key = process.env.OPENAI_API_KEY || "";
  let baseUrl = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
  if (!key) {
    try {
      const envPath = "/Users/roo/.gemini/antigravity/scratch/seo-writer/.env";
      if (fs.existsSync(envPath)) {
        for (const l of fs.readFileSync(envPath, "utf-8").split("\n")) {
          if (l.trim().startsWith("OPENAI_API_KEY=")) {
            key = l.trim().split("=").slice(1).join("=").trim().replace(/^["']|["']$/g, "");
          }
          if (l.trim().startsWith("OPENAI_BASE_URL=")) {
            baseUrl = l.trim().split("=").slice(1).join("=").trim().replace(/^["']|["']$/g, "");
          }
        }
      }
    } catch {
      // ignore
    }
  }
  return { key, baseUrl: baseUrl.replace(/\/$/, "") };
}

export async function POST(request: Request) {
  const body = await request.json();
  const niche = String(body.niche || "").trim();
  if (!niche) {
    return NextResponse.json({ error: "请先输入细分市场关键词" }, { status: 400 });
  }

  const { key, baseUrl } = loadOpenAiKey();

  if (key) {
    try {
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.5,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "You are a senior DTC e-commerce market researcher. Return ONLY valid JSON. Use Chinese for explanations and keep real store URLs & English keywords accurate. Suggest REAL, well-known independent DTC/Shopify apparel or lifestyle benchmark websites in this exact niche.",
            },
            {
              role: "user",
              content: `Explore the niche "${niche}" for a US heavyweight graphic tee DTC brand. Return JSON:
{
  "overview": "2-sentence market overview & demand trend",
  "subNiches": [
    { "name": "Sub-niche title", "demand": "高需求 / 蓝海高溢价", "angle": "Differentiation angle", "sampleBuyer": "Who buys this" }
  ],
  "benchmarks": [
    { "name": "Real Brand Name", "url": "https://...", "positioning": "Short positioning tag", "priceTier": "$34-$48", "whyStudy": "Why benchmark this store" }
  ],
  "recommendedMockup": {
    "surface": "Best flatlay surface in English for image generation",
    "nicheProps": "Best 100% niche-authentic bottom-corner props in English (strictly bottom-left & bottom-right corners only)",
    "lighting": "Best editorial daylight mood in English"
  }
}
Provide 4 subNiches and 4 real benchmarks.`,
            },
          ],
        }),
      });

      if (res.ok) {
        const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        const parsed = JSON.parse(json.choices?.[0]?.message?.content || "{}");
        return NextResponse.json({ ok: true, niche, ...parsed, source: "ai" });
      }
    } catch (err) {
      console.error("[Discover API] fallback:", err);
    }
  }

  // Fallback structured discovery board
  const lower = niche.toLowerCase();
  const isGolf = lower.includes("golf") || lower.includes("高尔夫");
  const isSourdough = lower.includes("sourdough") || lower.includes("bak") || lower.includes("面包");

  if (isGolf) {
    return NextResponse.json({
      ok: true,
      niche,
      source: "template",
      overview: "美国高尔夫年轻化与休闲复古穿搭趋势强劲，周末球友与父亲节/生日礼赠对 $36-$45 重磅复古球场 T 恤需求极高。",
      subNiches: [
        { name: "复古乡村俱乐部美学 (Vintage Country Club)", demand: "高溢价蓝海", angle: "做旧水洗棉 + 1970s 经典俱乐部徽章", sampleBuyer: "28-45 岁周末球友" },
        { name: "球场冷幽默金句 (Dry Golfer Wit)", demand: "高转化送礼", angle: "克制排版、只有打球人懂的推杆/沙坑梗", sampleBuyer: "给伴侣/父亲买礼物的女性" },
        { name: "极简球杆/球道线稿 (Minimalist Course Art)", demand: "高复购日常", angle: "可日常穿进咖啡馆的高级简约版画", sampleBuyer: "注重审美的年轻高尔夫玩家" },
        { name: "晨间开球与咖啡 (Dawn Patrol & Coffee)", demand: "新兴细分", angle: "早场 6 点开球 + 咖啡仪式感结合", sampleBuyer: "早起打球的重度爱好者" },
      ],
      benchmarks: [
        { name: "Malbon Golf", url: "https://malbongolf.com", positioning: "潮流静奢高尔夫标杆", priceTier: "$48-$65", whyStudy: "首页强生活方式 Hero 与社区感极强" },
        { name: "Eastside Golf", url: "https://eastsidegolf.com", positioning: "文化驱动高尔夫服饰", priceTier: "$45-$60", whyStudy: "品牌故事与鲜明标识度" },
        { name: "Random Golf Club", url: "https://randomgolfclub.com", positioning: "松弛感高尔夫社区", priceTier: "$38-$48", whyStudy: "自然幽默文案与内容营销（SEO/视频）" },
        { name: "Bogey Boys", url: "https://bogeyboys.com", positioning: "复古球场美学", priceTier: "$45-$55", whyStudy: "复古色彩搭配与复古字体体系" },
      ],
      recommendedMockup: {
        surface: "warm sunlit aged oak wood and woven oatmeal linen surface",
        nicheProps: "vintage wooden golf tees, a classic dimpled white golf ball, and a folded leather yardage scorecard strictly in far bottom-left and bottom-right corners",
        lighting: "crisp golden morning fairway window sunlight with soft organic shadows",
      },
    });
  }

  if (isSourdough) {
    return NextResponse.json({
      ok: true,
      niche,
      source: "template",
      overview: "欧美家庭手工酸面包烘焙社区高度活跃，烘焙爱好者极爱展示圈层身份，但市面多为廉价围裙与土味标语，精品重磅棉 T 恤几乎空白。",
      subNiches: [
        { name: "慢烘焙日常美学 (Slow Kitchen Ritual)", demand: "高溢价蓝海", angle: "木刻小麦/欧包版画 + 静奢亚麻厨房感", sampleBuyer: "25-48 岁手工烘焙女性" },
        { name: "酵种养育干幽默 (Starter Keeper Wit)", demand: "爆款礼赠", angle: "关于喂养天然酵种的克制幽默金句", sampleBuyer: "烘焙圈同好与节日送礼" },
        { name: "法式乡村面包房排版 (Artisan Boulangerie)", demand: "日常百搭", angle: "法式衬线排版，穿去农夫市集超好看", sampleBuyer: "热爱法式生活方式的人群" },
        { name: "面粉与手艺图腾 (Craft & Grain)", demand: "高复购", angle: "极简麦穗、割包刀与铸铁锅线稿", sampleBuyer: "深度烘焙发烧友" },
      ],
      benchmarks: [
        { name: "King Arthur Baking", url: "https://www.kingarthurbaking.com", positioning: "烘焙界权威内容标杆", priceTier: "$28-$45", whyStudy: "顶级 SEO 食谱内容漏斗与信任背书" },
        { name: "Hedley & Bennett", url: "https://www.hedleyandbennett.com", positioning: "高端厨房穿搭 DTC", priceTier: "$45-$95", whyStudy: "极强厨房实拍视觉与高转化产品页" },
        { name: "Farmhouse Pottery", url: "https://www.farmhousepottery.com", positioning: "静奢乡村手作美学", priceTier: "$40-$120", whyStudy: "暖阳、亚麻、陶土的静奢视觉调性" },
        { name: "Tartine Bakery", url: "https://tartinebakery.com", positioning: "传奇酸面包文化符号", priceTier: "$36-$48", whyStudy: "极简克制的文化周边溢价逻辑" },
      ],
      recommendedMockup: {
        surface: "warm sunlit raw butcher-block wood and natural unbleached linen kitchen cloth",
        nicheProps: "a small woven linen banneton basket edge, dried wheat stalks, and a wooden bread lame strictly in far bottom-left and bottom-right corners",
        lighting: "soft warm bakery morning window daylight with gentle organic shadows",
      },
    });
  }

  return NextResponse.json({
    ok: true,
    niche,
    source: "template",
    overview: `${niche} 细分赛道在欧美具备稳定的圈层复购与送礼需求，用重磅水洗棉（Comfort Colors 1717）+ 克制高级的编辑感印花可快速跳出低价竞争。`,
    subNiches: [
      { name: "静奢生活美学款 (Quiet Editorial)", demand: "高溢价蓝海", angle: "经典衬线 + 植物/器物版画，日常百搭", sampleBuyer: "26-45 岁注重质感的圈层爱好者" },
      { name: "圈内人冷幽默款 (Insider Dry Wit)", demand: "高分享爆款", angle: "只有真玩家懂的高级幽默，拒绝土味口号", sampleBuyer: "社媒高频分享与送礼人群" },
      { name: "仪式感与哲学符号 (Ritual & Heritage)", demand: "高客单价", angle: "深度文化概念与经典视觉图腾", sampleBuyer: "深度资深从业者与导师" },
      { name: "极简日常基础款 (Minimalist Staple)", demand: "高复购", angle: "小幅克制胸口图形，四季实穿", sampleBuyer: "复购老客" },
    ],
    benchmarks: [
      { name: "Left Glowing", url: "https://www.leftglowing.com", positioning: "静奢重磅棉垂直标杆", priceTier: "$35.95", whyStudy: "9 色低饱和水洗调色 + 零廉价口号的高级感" },
      { name: "Sporty & Rich", url: "https://sportyandrich.com", positioning: "复古健康生活方式", priceTier: "$55-$75", whyStudy: "顶级编辑感视觉与高品牌溢价" },
      { name: "Parks Project", url: "https://parksproject.us", positioning: "垂直文化印花 T 恤", priceTier: "$38-$44", whyStudy: "清晰的内容支柱与社区故事" },
      { name: "Alo Yoga", url: "https://www.aloyoga.com", positioning: "高端生活方式视觉", priceTier: "$58-$88", whyStudy: "极简官网 Hero 构图与移动端体验" },
    ],
    recommendedMockup: {
      surface: "warm sunlit natural cream travertine stone and woven oatmeal linen",
      nicheProps: `subtle authentic ${niche} lifestyle props strictly placed in the far bottom-left and bottom-right corners only`,
      lighting: "soft natural morning window daylight with gentle organic shadows",
    },
  });
}
