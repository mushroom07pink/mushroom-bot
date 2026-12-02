---
name: seo-agency-workflow
description: >-
  DTC 与独立站全自动 SEO 增长工作流技能（基于 SEO Agency In A Box 实战体系，内置 Left Glowing 预设）：
  支持全站 6 维度 SEO 存量审计、SERP 竞品逆向调研、TOFU/MOFU/BOFU 全漏斗选题规划、
  品牌化长文写作与 Sitemap 自动内链、视觉 SEO 配图规范、跨平台分发（LinkedIn/YouTube），
  以及调度本地 seo-writer 引擎批量生成并一键推送 Shopify 博客草稿。
  当用户提到“做SEO”、“写SEO博客”、“SEO审计”、“批量生成SEO文章”、“推送博客到Shopify”或“跑SEO流程”时激活。
---

# SEO Agency 全自动增长工作流技能

当用户需要为独立站/DTC 品牌（含 `leftglowing.com` 或任意新品牌）执行 SEO 审计、选题规划、竞品调研、文章批量生产、旧文翻新或推送 Shopify 时，严格按本技能的 5 大标准工作流与质量铁律执行。

---

## 一、核心质量铁律（不可违背）

1. **绝不凭空写文章**：动笔前必须先分析目标词的 Google SERP 前 5–10 名、精选摘要（Featured Snippet）、PAA（People Also Ask）与相关搜索，明确搜索意图、胜出内容形态、漏斗阶段（TOFU/MOFU/BOFU）及竞品内容缺口（Content Gap）。
2. **不擅自加年份**：除非用户输入的关键词本身包含年份，否则搜索词、H1、Meta Title、Meta Description、URL Slug 严禁擅自添加年份。
3. **精准内链铁律**：先同步网站 `sitemap.xml` 获取全站页面标题与摘要；每篇自然嵌入 **3–7 条**描述性锚文本内链；**同一个 URL 在单篇文章中最多只出现一次**；核心变现/集合页配强制关键词内链规则。
4. **按漏斗分层打磨 Meta**：
   - **Meta Title（50–60 字符）**：主词前置、无多余特殊符号；TOFU 承诺看懂学会，MOFU 承诺对比选对，BOFU 承诺具体结果。
   - **Meta Description（150–160 字符）**：痛点/核心利益开头 + 自然融入 1–2 个次级词 + 轻度 CTA。
   - **URL Slug（3–5 词）**：全小写连字符、含主词、去掉 `the/a/of` 等停用词。
5. **去 AI 味、联动 SCALE 品牌三地基与结构化组件**：动笔前必须优先读取目标品牌目录下的三份权威地基档案（`brand/brand-dna.md`、`brand/brand-voice.md`、`brand/icp-cards.md`，如 `/Users/roo/.gemini/antigravity/scratch/pod-dtc-brands/<brand>/brand/`），同步最新品牌语调、真实在售版型（如 Left Glowing 专印 Comfort Colors 1717）与完整禁用词黑名单；长文标配文首 **Table of Contents (TOC)** + 文末 **5–8 个精准 FAQ**（承接 PAA 流量），深度指南正文 **`≥ 1,400` 词**。
6. **视觉 SEO 规范**：每篇配 3–4 张辅助理解的信息图（**禁止饼图/环形图**，优先柱状对比、大号数据、流程图），强制每张图配 **`125–150` 字符 SEO Alt Text** 和 **20–40 词价值型图注**。
7. **发布前 7 项自动化 QA 门禁与草稿安全阀（Pre-Publish Automated QA Gate）**：推送到 Shopify（或交付给 Mushroom Bot）前，**必须通过以下 7 项硬质检**，任一项不达标须先自动修复再放行：
   - ① **0 条站内 404 死链**：正文所有内链必须 100% 命中 `SitemapPage` 真实已上线 URL（严禁提前链向未创建的集合页，严禁拼错商品 Slug）；
   - ② **0 个黑名单禁用词**（含 `delve`、`tapestry`、`game-changer` 及品牌 `Don't Use` 清单）；
   - ③ **静奢品牌 Meta 0 感叹号 & 0 泛滥 Emoji**；
   - ④ **Meta 字符精准达标**：Title `50–60` 字符、Description `148–160` 字符；
   - ⑤ **内链数量合规**：单篇 `3–7` 条唯一站内链接（同一 URL 最多 1 次）；
   - ⑥ **配图 Alt Text 达标**：每张图 `125–150` 字符；
   - ⑦ **默认草稿发布**：推送 Shopify 强制 `published: false`（草稿），人工预览后再上线。

## 多品牌矩阵与 Mushroom Bot 复用规范
- **多品牌隔离**：本技能原生支持多 POD/DTC 品牌复用（如 `left-glowing`、`golf-pod`、`sourdough-pod`）。每新增一个品牌，只需在 `/Users/roo/.gemini/antigravity/scratch/pod-dtc-brands/<brand>/brand/` 跑完地基 3 技能并在 `seo-writer` 建一条对应 `Brand` 记录 + 同步该站 `sitemap.xml`，即可 100% 复制整套全自动 SEO 流水线。
- **Mushroom Bot 挂载路径**：本技能目录为 `/Users/roo/.gemini/config/skills/seo-agency-workflow/`（含 `SKILL.md` 与 `references/prompts-and-rubric.md`），底层引擎位于 `/Users/roo/.gemini/antigravity/scratch/seo-writer`（SQLite `prisma/dev.db` + HTTP API `http://localhost:5000`），可直接被 Mushroom Bot 调度执行选题、批量成文、QA 核验与 Shopify 草稿推送。

> 详细提示词模板与 6 维度审计评分细则见：[prompts-and-rubric.md](./references/prompts-and-rubric.md)

---

## 二、本地自动化引擎路径与配置

- **本地工程目录**：`/Users/roo/.gemini/antigravity/scratch/seo-writer`
- **Web 控制台**：`http://localhost:5000`（生产模式 Express 单进程，SQLite 数据库 `dev.db`）
- **环境配置文件**：`/Users/roo/.gemini/antigravity/scratch/seo-writer/.env`
  - 多模型路由已改造完毕，不强依赖 Claude：
    - `WRITER_PROVIDER` / `WRITER_MODEL`：支持 `openai`（如 `gpt-4o`）、`gemini`（如 `gemini-2.5-pro`）、`claude`
    - `RESEARCH_PROVIDER` / `RESEARCH_MODEL`：支持 `openai`（如 `gpt-4o-mini`）、`gemini`（如 `gemini-2.5-flash`）
  - 核心外部服务：`SERPAPI_API_KEY`（Google SERP）、`FIRECRAWL_API_KEY`（竞品抓正文）、`FAL_API_KEY`（Nano Banana Pro 配图，可选）
  - Shopify 一键发布：`SHOPIFY_SHOP_DOMAIN`、`SHOPIFY_ADMIN_TOKEN`（需 `read_content` + `write_content` 权限）、`SHOPIFY_BLOG_TITLE`（默认 `Journal`）

---

## 三、五大标准化自动化工作流

### 工作流 A：全站存量 6 维度 SEO 审计（用户说“帮我审计网站 SEO”）
1. 抓取目标站的 `robots.txt`、`sitemap.xml`（含子 Sitemap：products / collections / pages / blogs）及首页、核心集合页、独立页 HTML。
2. 统计并检查：博客收录数、每页 `<title>` 长度与定位匹配度、`<meta name="description">` 是否缺失或超过 160 字符被截断、`<h1>` 数量是否严格等于 1、冗余 `<h2>`、图片缺失 `alt` 数、Canonical 与 JSON-LD。
3. 按 6 维度（Content Depth / Keyword Optimization / Structure & Formatting / Meta Tags / Readability & Engagement / Prioritized Action Items）输出 **0–100 量化评分**、**逐页可直接复制的 Title/Meta 修复对照表** 和 **P0–P2 执行清单**。

### 工作流 B：全漏斗 30 篇 SEO 选题矩阵规划（用户说“帮我规划 SEO 选题”）
1. 读取品牌定位与产品线结构（如 `Left Glowing` 四大线：PRANA 呼吸 / SUTRA 古典瑜伽 / STILLNESS 深度冥想 / LIGHTNESS 轻幽默）。
2. 按漏斗比例规划 30 篇 90 天内容矩阵：**TOFU 科普引流 ~45% · MOFU 对比穿搭评估 ~30% · BOFU 购礼导购转化 ~25%**。
3. 每条明确：产品线、漏斗阶段、主关键词、文章标题、胜出形态、目标内链集合页 URL。

### 工作流 C：单篇/批量 SEO 深度成文（通过本地 `seo-writer` 跑全自动 5 步流水线）
```bash
# 1. 启动本地 seo-writer 服务（如尚未运行）
cd /Users/roo/.gemini/antigravity/scratch/seo-writer
NODE_ENV=production PORT=5000 node server/index.js

# 2. 同步最新网站 Sitemap 进入自动内链库（以 Left Glowing 为例）
node -e "import('dotenv/config'); import('./server/db.js').then(async ({default: prisma}) => { const {syncSitemap} = await import('./server/utils/sitemap.js'); const b = await prisma.brand.findFirst({where:{name:'Left Glowing'}}); console.log(await syncSitemap(b.sitemapUrl, b.id)); await prisma.\$disconnect(); });"
```
- **API 批量创建并触发生成**：
  - 批量建任务：`POST http://localhost:5000/api/jobs/batch`（传 `brandId` 与最多 20 条 `topics: [{ topic, keywords }]`）
  - 启动单篇生成：`POST http://localhost:5000/api/jobs/:id/generate`
  - 启动整批生成：`POST http://localhost:5000/api/jobs/batch/:batchId/generate`
  - 查看队列与状态：`GET http://localhost:5000/api/jobs`

### 工作流 D：一键推送 Shopify 博客草稿（用户说“把文章推到 Shopify”）
- 在 Web 界面（`http://localhost:5000`）文章详情页点击右上角 **`Push to Shopify (Draft)`**；
- 或直接调用本地 API 批量推送：
```bash
curl -X POST http://localhost:5000/api/jobs/<JOB_ID>/publish/shopify \
  -H "Content-Type: application/json" \
  -d '{"published": false}'
```
- 自动完成：Markdown → 干净 HTML（自动剥离首行 H1 避免与 Shopify 标题重复）、封面图上传、SEO `global.title_tag` / `global.description_tag` 写入、URL Slug 与标签设置，并返回 Shopify 后台编辑链接。

### 工作流 E：一鱼多吃跨平台分发（LinkedIn/X + YouTube）
- **LinkedIn / X 长文**：调用 `POST http://localhost:5000/api/jobs/:id/repurpose/linkedin`（800–1500 词纯文本、1–2 行强 Hook、短段多留白、**严禁任何 Markdown 星号/井号**、结尾提问 + 3–5 标签）。
- **YouTube 脚本**：调用 `POST http://localhost:5000/api/jobs/:id/repurpose/youtube`（1500–3000 词口语化脚本、前 15 秒 Hook、穿插 `[SEGMENT]` / `[B-ROLL]` / `[ON-SCREEN TEXT]` / `[PAUSE]`）。
