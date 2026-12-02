---
name: leftglowing-pod-automation
description: >-
  Left Glowing (leftglowing.com) 专属 POD 自动化智能体技能：用于执行冥想/呼吸/古典瑜伽选题研究、
  分批精做 1080x1080 高清双色/单色双轨 PNG 设计图、自动合成 2048px Comfort Colors 1717 高清 Mockup、
  以及一键导出 Pinterest / Meta 广告 / 邮件流数字营销素材。
---

# Left Glowing POD 自动化执行技能

当用户提到 **Left Glowing**、**每周上新研究**、**批量出 1080×1080 图**、**批量套 Mockup**、或 **导出营销包** 时，激活本技能并严格按以下规范执行。

## 1. 品牌红线（不可违背）
- **品牌定位**：冥想（Meditation）、呼吸（Pranayama）、精神层面（Stillness）与古典瑜伽（Classical Yoga / Patanjali Yoga Sutras / Eight Limbs / Mudras）。
- **核心叙事**：*"After the practice, the glow stays."*（练习之后的余韵与内在微光）。
- **绝对禁区**：❌ 不画卡通动物；❌ 不做廉价圣诞节/普拉提器材梗；❌ 不做硬边实心大矩形块/实心绿拱门等不透气色块；❌ 不做高饱和七彩渐变；❌ **任何衣服设计图案与文案中严禁出现品牌名 `Left Glowing`**（品牌尚未知名，放胸口既无笑点又破坏设计视觉）。
- **四大产品线配额（每周 25–30 款）**：
  1. `PRANA` 呼吸线（28%）：方块呼吸 `4·4·4·4`、左右脉交替呼吸、长呼气、屏息留白；
  2. `SUTRA` 古典瑜伽线（28%）：《瑜伽经》原典编号（如 `II.46`、`I.2`）、八支瑜伽博物图鉴、手印图谱；
  3. `STILLNESS` 深度冥想线（24%）：天空与天气、地平线微光、禅圆 Enso、留白隐喻；
  4. `LIGHTNESS` 修行者轻幽默（20%）：Savasana 走神、静坐对抗运动等极克制活版排版。
- **色彩、字体与工艺标准（v5.0 单款独立策展引擎 · Per-SKU Creative Profile）**：
  - **彻底告别统一模板感**：每款设计独立定义专属搭配属性（`art_medium`、`mode`、`color_mode`、`bg_mode`、`hero_garments`、`placement_scale` / `placement_y`、`typo_font`），同一批 3–5 款强制错开画风、构图、有无文字与本命底色，绝不共享同一套模板或机械套 4 色；
  - **按媒介切换生图护栏（Medium-Aware Prompting）**：
    - `narrative_etching`：强视觉隐喻叙事版画（零文字，如毛毛虫照镜子/鸟笼拆线化鸟）；
    - `heritage_fresco` + `bg_mode: "black_fresco"`：暗底自然羽化融边的古寺油画/矿物壁画肌理（专配深色底衫，零硬边方框）；
    - `risograph_duotone` + `color_mode: "duotone"`：强对比复古双色粗木刻/孔版套印（1 主墨色 + 1 复古点睛色）；
    - `conceptual_typo_v5` / `pure_typo_v4`：文字即画面的概念视觉排版或微弧形高定混排（本地 3× 超采样直接渲染，免调 AI 生图）；
  - **清晰度、Printify 真实印图比例与自动防撞色规范**：印前成品严格为 **`1080×1080 px` 透明底 PNG**（3× 超采样 `3240×3240 -> 1080×1080` + 双段 `UnsharpMask` 锐化）；Mockup 自动升采样至 **2048×2048** 1:1 合成，**严格对齐 Printify Comfort Colors 1717 真实前胸可印区域（`12"×16"` 安全框内，距领口下方约 3" 起印、不碰腋下缝线、不逼近下摆）**：标准满版前胸 `--scale 0.36–0.38`（`--y-ratio 0.25–0.27`）、标准居中 `0.32–0.35`、胸口微章 `0.22–0.26`，代码硬上限 `0.39`；合成前强制执行**底衫真实 RGB 采样与自动防撞色检测**（仅纯浅白/奶油底用 `Multiply`，一切有色/中深底衫如 `Bay`/`Moss`/`Pepper`/`Black` 自动启用保色织物纹理融合，防止冷蓝/绿衣把暖色印花乘脏，且自动拦截低对比或同色系撞色组合）；加 `--hero-only` 仅按每款 `hero_garments` 本命底色合成。

- **核心参考规范库（按需读取 `references/`，不占用日常上下文）**：
  1. **100 分评分审核标准**：[design_audit_rubric.md](./references/design_audit_rubric.md) —— 5 维度 100 分制 + 5 项一票否决（10ft/眯眼测试、高对比防撞色、Printify `12"×16"` 领口/侧缝 3" 安全区、Perimeter Rule 边缘道具法则、Facebook 10-Mockup 周四→周日测款纪律）；**≥ 85 分且 0 否决项**方可放行同步 Google Drive；
  2. **Design Gem 设计方程式 & A/B/C/D 变体法**：[design_gem_equation.md](./references/design_gem_equation.md) —— `Print Press Style + Art Style + Mood` 防重复组合库、17 类精准字体描述、Design File Only 质量门禁、A/B/C/D 四路战略赛马法（Proven / Style Shift / Mood Pivot / Cross-Niche Fusion）；
  3. **DesignGPT v2 结构化提示词模板**：[structured_prompt_v2.md](./references/structured_prompt_v2.md) —— `TEXT → SCENE (≤4–5 elements) → STYLE (cel-shaded flat color blocks, no gradients) → Mood` 分段声明式模板；
  4. **空白平铺 Mockup 母版生图规范**：[blank_mockup_generator.md](./references/blank_mockup_generator.md) —— 1080×1080 紧构图满幅、1.5 圈微卷袖口、严禁下摆打结、100% 冥想/古典瑜伽左下/右下角道具、上胸频域熨平 + 2D 织物置换、成对永久保留空白母版、以及 **Printify CC1717 官方色卡 HEX 强制核验（如 `Pepper = #5F605B`，误差 `±3` RGB 内，严禁凭印象估色）**。

## 2. 本地工程路径与工具
- **工程根目录**：`/Users/roo/.gemini/antigravity/scratch/leftglowing-pod-agent`
- **已验证 CC 1717 空白 Mockup 目录**：`/Users/roo/.gemini/antigravity/scratch/leftglowing-pod-agent/mockups/`
- **无字原插画缓存目录**：`/Users/roo/.gemini/antigravity/scratch/leftglowing-pod-agent/output/raw_art/`
- **1080×1080 设计成品输出目录**：`/Users/roo/.gemini/antigravity/scratch/leftglowing-pod-agent/output/designs_1080/`
- **高清套图成品输出目录**：`/Users/roo/.gemini/antigravity/scratch/leftglowing-pod-agent/output/mockups_ready/`
- **营销 CSV 输出目录**：`/Users/roo/.gemini/antigravity/scratch/leftglowing-pod-agent/output/marketing/`

## 3. 标准化自动化执行命令（由 Antigravity 直接替用户运行，用户零代码！）

### 工作流 A：每周选题研究自动化（用户说“帮我做本周选题研究”）
1. 使用 `search_web` 调研最新趋势：竞品 `etherlotus.com` 新品、Reddit (`r/Meditation`, `r/yoga`, `r/breathwork`) 本周高赞痛点、以及古典瑜伽/呼吸法微主题。
2. 按四大产品线配额生成 **25–30 款**结构化 JSON 写入 `/Users/roo/.gemini/antigravity/scratch/leftglowing-pod-agent/data/weekly_batch.json`（每条含 `id`, `pillar`, `title`, `headline`, `subtitle`, `mode`, `art_prompt`, `shopify_story`, `fb_hook`, `pinterest_title`, `tags`）。
3. 运行导出营销表命令生成最新 CSV。

### 工作流 B：分批出 1080×1080 设计图 + 自动套 2048px CC 1717 Mockup + 审图拼图
```bash
cd /Users/roo/.gemini/antigravity/scratch/leftglowing-pod-agent
# 1. 分批精做生成 1080x1080 透明底双轨 PNG（示例仅渲染指定 3-5 款；加 --force-regen-art 可重抽单款原画）
python3 pipeline.py render-all --engine gemini --ids LG-1201-V4-01,LG-1201-V4-02,LG-1201-V4-03
# 2. 自动 2048px 1:1 融合套进 CC1717 空白母版（严格对齐 Printify 真实前胸可印比例 scale=0.36, y-ratio=0.26）
python3 pipeline.py composite-all --mockup CC1717_ --design-filter lg_v5 --hero-only --scale 0.36 --y-ratio 0.26
# 3. 生成本批高清审图拼图，并用 read_file 展示给用户过目
python3 pipeline.py contact-sheet --target mockups --filter lg_1201_v4
```

### 工作流 C：一键导出数字营销包（Pinterest + Meta 广告文案）
```bash
cd /Users/roo/.gemini/antigravity/scratch/leftglowing-pod-agent
python3 pipeline.py export-marketing
```

### 工作流 D：自动同步全部成品至用户的 Google Drive (`LeftGlowing_POD`)
- Google Drive 根目录：`https://drive.google.com/drive/folders/1R2M4y0ZgtCiV47PBhl1-FRD4XHPoEFLN`
- 子目录 ID 已保存在 `/Users/roo/.gemini/antigravity/scratch/leftglowing-pod-agent/data/gdrive_folders.json`：
  - `01_印前成品_1080x1080`: `1W90yrhP7HCaUgGP6NCnGnjdROMfd-mUK`
  - `02_CC1717_高清套图`: `1QXfFIU2yFnZ3XhT5WLPbHOtQ03qbwhuy`
  - `03_Pinterest_2x3_Pin图`: `1cnkBuBSai_7L0WG24eJHViMeSRIShMcl`
  - `04_营销CSV表格`: `1ua50l_SrVe6h8SzP7tCTB8QMf8pQgqGS`
  - `05_空白Mockup母版_Blanks`: `1UWBg_FDnpT9twk-1x5BdPX0XqEH8Zm2a`（含 `Black_05s_Blanks`、`Moss_Blanks`、`Pepper_Blanks`、`Pepper_Ready_LG21_APARIGRAHA`）
- 使用 `gdrive mutate upload <本地文件> --parent <FOLDER_ID>` 自动上传最新成品。

### 工作流 E：启动可视化浏览器点按钮工作台
```bash
open /Users/roo/.gemini/antigravity/scratch/leftglowing-pod-agent/启动_LeftGlowing_Studio.command
```
