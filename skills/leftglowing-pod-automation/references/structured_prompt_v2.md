# DesignGPT v2 结构化提示词规范（Structured Prompt Format）

> 长段流水账提示词容易让生图模型丢失约束（拼写出错、跑出渐变、超色数）。采用以下 **4 段式声明结构**，模型遵循度最高。

## 标准模板（直接套用）

```text
Create a [style descriptor] t-shirt graphic. Flat vector-style screen-print illustration on a solid pure white #FFFFFF background (or solid transparent background), standalone design file only, no apparel or mockup.

TEXT (render exactly, spelled correctly):
- Main headline in [exact typography style]: "[EXACT HEADLINE]"
- Supporting line [placement], smaller: "[EXACT SUPPORTING TEXT]"
(If no text, state: STRICTLY NO TEXT in this design.)

SCENE (centered composition, contained well inside the frame with generous margin on all sides):
- [1. Primary focal element — the hero of the design]
- [2. Secondary supporting element]
- [3. Optional balancing detail]
(Maximum 4–5 scene elements ranked by importance; never clutter.)

STYLE:
- [Print Press Style + specific Art Style / cultural era reference]
- [Linework/technique, e.g., bold flat screen-print shapes, carved linocut negative space, subtle 25% weathered distress]
- Solid colors ONLY — cel-shaded flat color blocks, no gradients, no shading blends
- Palette limited to: [max 3–4 named colors with hex codes]
- Strong contrast, 40–60% negative space, distinctive silhouette readable from 10–15 feet away

Mood: [3–4 precise mood descriptors].
```

## 关键执行铁律
1. **文字指令永远放第一段（`TEXT`）**：并用双引号锁死精确拼写；若某张图仅文字拼错，直接用 `"same image, fix the text spelling only"` 定向二次修正，不要重写整段提示词。
2. **留白防裁切指令只在 `SCENE` 标题写一次**：重复写多遍反而会干扰模型构图。
3. **强制反渐变咒语**：始终同时包含 `Solid colors ONLY — cel-shaded flat color blocks, no gradients, no shading blends`（除非该款明确选用 `heritage_fresco` 暗底古典油画壁画风格）。
4. **控制元素上限**：`SCENE` 中元素绝对不超过 4–5 个，否则构图杂乱、手机缩略图糊成一团。
5. **与 Left Glowing 图字分离流水线配合**：若由本地 `boutique_styles.py` 排字，则在 `TEXT` 段声明 `STRICTLY NO TEXT in this design.`，让 AI 100% 专注把 `SCENE` 画到极致。
