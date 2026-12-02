---
name: dtc-landing-page-and-klaviyo-email
description: >-
  DTC 高转化着陆页（17 段软文 Advertorial / 6 大理由 Listicle）、竞品落地页像素级结构克隆、
  一键转 Shopify 可编辑 Liquid Sections 发布，以及 600px Klaviyo HTML 邮件设计与切片导出全链路技能
  （提炼自 SCALE Live Builds 与 Claude Design 8 节实战课，100% 适配 Antigravity 本地原生执行，完全免依赖 Claude 账号）。
  适用于 Left Glowing、高尔夫 POD、酸面包 POD 及 Mushroom Bot 多品牌矩阵的落地页转化率优化（CRO）与 Klaviyo 邮件留存变现。
---

# DTC 高转化着陆页与 Klaviyo 邮件全链路技能（免 Claude 原生替代版）

> 动笔前必须先读取目标品牌的 `brand/brand-dna.md`、`brand/brand-voice.md` 与 `brand/icp-cards.md`（例如 `/Users/roo/.gemini/antigravity/scratch/pod-dtc-brands/<brand>/brand/`），确保页面字体、主色、口吻、VoC 原话与禁用词 100% 对齐品牌地基。

---

## 一、高转化 Listicle / Advertorial 落地页构建规范
1. **高转化广告承接页铁律（无干扰单目标转化）**：
   - **严禁顶部导航栏（No Nav Bar）与底部杂乱页脚（No Footer）**，把冷流量 100% 锁定在阅读与点击 CTA 上；
   - 必须同时做 **Mobile-First 移动端优先 + Desktop 桌面端响应式**；
   - 两种核心高转化页型：
     - **6-Reason Listicle（列表理由页，最适合 POD 服装冷流量）**：Hero（痛点/身份停滑 + 星级背书）→ 6 个带编号理由模块（统一图文节奏，配真实 6.1 oz 质感/场景图与 VoC 原话）→ 结尾对比/保障 + 强 CTA 导向商品页；
     - **17-Section Advertorial（深度软文页）**：标题 → 作者/专家背书 → Hero 图 → 情绪 Hook → 痛点放大 → 方案引入 → 材质/工艺拆解 → 买家反馈 → 前后对比 → 时间线 → 横向对比表 → 价格与套装 → 退换保障 → CTA → 合规免责声明；
   - **一键变体测款（Angle Variants）**：同一套已验证页面结构，保持设计系统不变，仅替换 **Angle / Hook / 6 个理由标题**（例如 Left Glowing 的“静奢反鸡汤角度” vs “瑜伽老师送礼角度”），快速产出多角度着陆页变体跑 Meta A/B 测试。

## 二、竞品爆款落地页结构克隆法（Competitor Page Cloning）
1. 用户用 Chrome 扩展 `Go Full Page` 截取竞品高转化落地页长图（或直接提供 URL）；
2. 逐段拆解竞品的 **区块顺序、视觉节奏、说服逻辑与转化组件**；
3. 100% 套用我方品牌的 `brand-dna.md` 设计系统（如 Left Glowing 的 `Fraunces` + `DM Sans`、`#35241E` / `#F8F5EF` / `#5F605B`）与 `brand-voice.md` 重写全部文案，替换真实产品平铺/场景图，严禁照抄竞品文案或品牌元素。

## 三、一键转 Shopify 可编辑 Liquid Sections 并上线
按 SCALE 官方规范将生成的落地页 HTML 转为商家后台可直接改字的原生 Shopify 主题代码：
1. 拆分模块化 Sections：`sections/listicle-hero.liquid`、`sections/listicle-reason.liquid`、`sections/listicle-closer.liquid`；
2. 配套模板与样式：`templates/page.listicle.json` + `assets/listicle.css` + 图片 `.webp` 压缩；
3. 拉取/安全增量推送：`shopify theme pull --store=<domain>.myshopify.com --live` → **仅推送新增文件** `shopify theme push --live --allow-live --only sections/listicle-*.liquid templates/page.listicle.json assets/listicle.css`（绝不覆盖现有主题文件），最后在 Shopify 后台创建页面并绑定 `page.listicle` 模板。

## 四、600px Klaviyo HTML 邮件设计与切片导出规范
1. **邮件设计硬约束**：
   - 严格 **`600px` 最大宽度、居中单栏（Single Column）**；
   - **零 CSS 动画、零 Hover 特效**（确保 Gmail / Apple Mail / Outlook 100% 稳定渲染）；
   - 严格对齐品牌色卡、字号层级与移动端可读性。
2. **两种 Klaviyo 交付模式**：
   - **模式 A（纯代码响应式 HTML）**：直接输出内联 CSS 表格布局 `.html`，粘贴进 Klaviyo Custom HTML 模板即用；
   - **模式 B（切片图像块模式，对标课程 Figma Slice SOP）**：按不同跳转链接区块（Hero 图、卖点块、单品推荐块、CTA 按钮块）用本地脚本无损自动切出 `600px` 宽高清 PNG 切片，在 Klaviyo 空白模板中逐块插入 Image Block 并分别绑定不同商品/集合落地页 URL（删掉默认页眉页脚）。
