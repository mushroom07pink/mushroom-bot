# 空白 T 恤平铺 Mockup 母版生图规范（v2 · 对标高转化 Comfort Colors 1717 实拍结构）

> 本规范基于经验证的 Etsy / Shopify 高转化 Comfort Colors 1717 实拍参考结构提炼，用于生成极具真实触感、自然垂坠与高点击率的空白底衫母版（支持 Black / Navy Blue / Pepper / Moss / Ivory 及 Facebook 10-Mockup 单变量测款包）。

## 1. 核心构图与造型 5 大铁律（每条生图提示词必含）
1. **紧致满幅构图（Tight Edge-to-Edge Framing + Bottom Bleed）**：
   - `1080x1080 pixels, square format 1:1 aspect ratio.`
   - 领口紧贴画面顶部（距顶边仅约 3%），微卷袖口几乎触及左右画面边缘（留白极小），**下摆自然垂落并延伸出画面底部边缘（bottom hem extends softly past the bottom edge）**——衣身占满整个画面 **75%–80%**，彻底消除死板留白框感。
2. **自然立体微卷袖口（Loose Organic Rolled Cuffs）**：
   - 双侧短袖自然手卷 1.5–2 圈（`both short sleeves casually rolled/cuffed loosely 1.5 times with soft dimensional folds and visible inner cuff shadow, slightly asymmetrical and relaxed`），呈现真实手工卷袖的松弛空气感，拒绝僵硬对称折边。
3. **上平下拢的自然褶皱结构（Smooth Print Chest + Sculpted Lower-Torso Drape）**：
   - **绝对禁止打结（STRICTLY NO KNOTTED HEM）**；
   - **上胸印花区保持柔和舒展平整**（仅带极轻微的天然棉布织纹，确保叠加印花文字与线条绝不扭曲）；
   - **下半身腰部至下摆自然向内轻拢交叠**（`the lower torso and bottom hem are naturally gathered and draped inward with organic diagonal fabric folds cascading toward the bottom edge`），制造高级重磅水洗棉的真实立体光影。
4. **道具严格置于左下 / 右下双角且 100% 契合瑜伽/冥想细分领域（Bottom-Corner Niche Grounding Only）**：
   - **上部肩领两侧 100% 留白无任何道具**，把全部视线锁死在领口与胸口；
   - **道具必须 100% 贴合冥想 / 呼吸 / 古典瑜伽细分场景**，仅放置于左下角与右下角两个空隙处（绝不碰触胸口印花区）：如卷起的米白棉质瑜伽拉伸带、108 颗木质流苏念珠、软木瑜伽砖、手工锤纹铜颂钵与木槌、卷起的黄麻/软木瑜伽垫、素陶禅茶杯/抹茶碗、圣木（Palo Santo）与干燥鼠尾草束、陶瓷线香碟、布面冥想笔记、折叠大地色瑜伽裤或棉麻冥想披肩；
   - **严禁无关街潮/户外杂项道具或任何武器类道具**。
5. **Comfort Colors 重磅水洗质感与斜射柔窗光**：
   - 明确指定 `heavyweight garment-dyed Comfort Colors cotton with authentic soft matte weave, subtle washed seam fades around collar and cuffs, no sheen, no plastic look` + 侧上方柔和自然窗光与轻微细腻投影。
6. **成对归档空白母版铁律（Mandatory Blank Master Retention）**：
   - 每次生成 10-Mockup 测款包时，**必须成对永久保留 `blanks/`（10 张无印花空白母版）与 `ready/`（10 张合成测款图）**；周一复盘选出冠军 Mockup 后，直接复用 `blanks/` 中对应的空白母版批量套全店设计。

## 2. 印花合成防 AI 穿帮铁律（频域熨平 + 真实织物置换 + 上胸安全区）
1. **上胸平整区与领口呼吸感（对标实拍平铺标准）**：
   - 空白底衫生图时，明确要求**上胸至中腹（衣身上部 70%）保持平整舒展**，深斜褶皱仅限**底部 25% 下摆区域**；
   - 若空白母版上胸仍有轻微干扰褶皱，必须在合成前执行**衣身遮罩频域分离熨烫（Garment-Masked Frequency Separation）**：保留 100% 高频真实棉布织纹、仅抚平中频褶皱阴影，且模糊前必须用衣身中位色填充背景像素，杜绝浅背景溢色光晕；
   - 印花按有效图形 `bbox` 裁紧后，采用 `y_ratio=0.205`（领口下方约 1.5–2 英寸自然留白，绝不顶领口）、`max_w_ratio=0.41–0.43`、`max_h_ratio=0.435–0.46`（印花底边稳稳落在平整胸腹区，**严禁让底部文字横跨深褶皱阴影区**）。
2. **强制 2D 织物置换（Displacement Map）+ 褶皱阴影衰减**：
   - 合成时必须基于衣服灰度高度图与梯度执行 2D 像素置换，让文字和线条随棉布微起伏自然弯曲，同时按底布明暗比例衰减阴影处的油墨亮度并透出微棉布织纹，彻底杜绝“僵硬 2D 贴纸浮在褶皱上”的 AI 穿帮感。

## 3. Printify Comfort Colors 1717 官方色卡强制核验铁律（严禁凭印象估色！）
- **严禁凭经验估算或用通用色值替代 Printify 官方色卡**：制作任何颜色的 CC1717 空白母版或换色前，**必须以 Printify 官方对应色卡 HEX 为唯一基准**；
- **交付与上传前必须执行胸口 RGB 抽样门禁**：调用 `server.sample_garment_rgb()` 核验每张空白母版的胸口中心 RGB，要求与 Printify 官方色卡 HEX 误差控制在 **`±3` RGB 以内**，未通过严禁交付或上传 Google Drive；
- **已锁定 Printify 官方核验色值**（其余颜色在首次制作前须向 Printify 色卡或用户精确核对后再锁定）：
  - `Pepper`：**`#5F605B`**（RGB `95, 96, 91`，已由用户对照 Printify 官方色卡核验锁定）
  - 店铺 9 色全清单：`Black` / `Pepper (#5F605B)` / `Espresso` / `Moss` / `Ivory` / `Butter` / `Khaki` / `Bay` / `Chalky Mint`。
