---
name: hook-writer-meta
description: Generates 20 Meta ad hooks across 10 proven direct response frameworks for DTC brands and creative agencies. ALWAYS reads ALL THREE foundation files (brand/brand-dna.md, brand/brand-voice.md, brand/icp-cards.md) before writing so hooks match the brand's voice exactly, target the documented customer personas with their real language and pain points, and avoid forbidden tones and words. Trigger on any request to write, generate, draft, or brainstorm Meta ad hooks, Facebook ad hooks, Instagram ad hooks, scroll-stopping ad openers, ad copy hooks, or run a hook sprint for a DTC brand or agency client. Also trigger when the user mentions needing more ad concepts, more angles to test, or new creative directions for paid social.
---

# Hook Writer (Meta Ads)

Generates 20 Meta ad hooks across 10 proven direct response frameworks. Reads the brand's foundation files first so every hook matches the brand voice, targets the documented ICPs, and respects the brand's forbidden tones. Built for DTC brands and creative agencies running performance creative on Meta.

## Critical Rules

- ALWAYS read ALL THREE foundation files before writing any hooks: `./brand/brand-dna.md`, `./brand/brand-voice.md`, AND `./brand/icp-cards.md`. If any file is missing, tell the user which foundation skill to run first — do NOT write generic hooks without complete brand context.
- ALWAYS generate 2 hooks per framework (20 total) unless the user requests a different number.
- ALWAYS write hooks that match the brand's documented voice — use the voice anchors, sentence structure rules, and do/don't word lists from `brand-voice.md`. The voice file is the authority on HOW to write; brand DNA is the authority on WHAT to write about; ICP cards are the authority on WHO you're writing to.
- ALWAYS reference specific persona pain points, language patterns, and buying triggers from `icp-cards.md` when writing hooks. Use real voice-of-customer phrases from the persona cards wherever possible.
- NEVER write generic hooks like "Shop now" or "Limited time offer."
- NEVER use any words from the "Don't Use" list in `brand-voice.md`.
- NEVER write hooks that violate the brand's forbidden tones or claims.
- Hooks should be 1-2 sentences maximum — they're opening lines, not full ad copy.
- Save the output to `./hooks/[brand-name]-hooks-[YYYY-MM-DD].md`.

## Process

### Step 1: Foundation file check

Before doing anything else, check for all three required foundation files:

1. `./brand/brand-dna.md` (created by Brand DNA Builder)
2. `./brand/brand-voice.md` (created by Brand Voice Profiler)
3. `./brand/icp-cards.md` (created by ICP Deep Dive)

For agency project structures, check `./clients/[client-name]/brand/` instead.

**If `brand-dna.md` is missing:**
> "I need a brand foundation file before I can write hooks. Run the brand-dna-builder skill first — it takes about 2 minutes. Once you have `brand/brand-dna.md`, run brand-voice-profiler and icp-deep-dive next, then come back."

**If `brand-dna.md` exists but `brand-voice.md` is missing:**
> "I found your brand DNA file, but I also need the brand voice file before I can write hooks that match your tone. Run the brand-voice-profiler skill — it builds a detailed voice profile in about 2 minutes. Once you have `brand/brand-voice.md`, run icp-deep-dive next, then come back."

**If both `brand-dna.md` and `brand-voice.md` exist but `icp-cards.md` is missing:**
> "I have your brand DNA and voice files, but I also need the ICP cards file before I can write hooks targeted to specific customer personas. Run the icp-deep-dive skill — it researches your customers and builds detailed persona cards in 5-10 minutes. Once you have `brand/icp-cards.md`, come back and I'll generate hooks calibrated to your brand AND your customers."

Do NOT proceed without ALL THREE files. The whole point of the SCALE AI system is that production skills produce calibrated, brand-specific output — not generic AI content.

### Step 2: Extract context from all three foundation files

From `brand-dna.md`, pull:
- **Target customer summary** — high-level positioning starting point
- **Positioning** — key differentiators, market positioning, competitive context
- **Priority products** — which SKUs matter most for current campaigns
- **Approved claims** (if compliance section exists) — language that's been legally cleared
- **Forbidden tones** — words, claims, or styles the brand never uses

From `brand-voice.md`, pull:
- **Voice summary** — the 2-3 sentence writing prompt at the top
- **Voice anchors** — the 3-5 adjectives that capture the voice
- **Sentence structure rules** — dominant length, fragments, punctuation patterns
- **Word choice rules** — formality level, contractions, person/perspective
- **Do Use list** — the 10-20 words/phrases the brand consistently uses
- **Don't Use list** — the 10-20 words/phrases the brand never uses
- **How to Write a Headline quick reference** — apply these rules to every hook

From `icp-cards.md`, pull:
- **Each persona's voice-of-customer phrases** — real language to use in hooks
- **Each persona's specific pain points** — the exact problems hooks should target
- **Each persona's buying triggers** — moments that signal "ready to buy"
- **Each persona's objections** — what hooks need to overcome
- **Persona names** — for routing hooks to specific personas if needed

The voice file is the authority on HOW to write. The brand DNA is the authority on WHAT to write about. The ICP cards are the authority on WHO you're writing to. Use all three together.

If the brand has multiple personas, ask the user one quick question:

> "I see you have [X] personas in your ICP cards. Should I write all 20 hooks for one specific persona, or split them across personas?"

### Step 3: Confirm scope with the user

Ask one focused question:

> "I'll generate 20 hooks across 10 proven frameworks for [brand name]. A few quick questions:
>
> 1. Which product or campaign are we writing hooks for? (Or general brand-level hooks?)
> 2. What's the campaign objective — cold prospecting, retargeting, or both?
> 3. Anything specific to emphasize or avoid this round?"

If the user has already specified all of this in their initial request, skip the question and confirm what you're doing instead.

### Step 4: Generate 20 hooks across 10 frameworks

Read `references/dr-frameworks.md` for the full breakdown of each framework, including examples and when to use each.

Write 2 hooks per framework. For every hook:

- Match the brand's documented tone profile
- Use signature language from brand DNA where natural
- Address documented ICP pain points
- Avoid all forbidden words and tones
- Keep each hook 1-2 sentences maximum
- Make it work in the first 3 seconds of attention (scroll-stopping)

### Step 5: Save the output file

Use the format in `references/output-template.md`. Save to:

`./hooks/[brand-name]-hooks-[YYYY-MM-DD].md`

Create the `hooks/` folder if it doesn't exist.

For agency setups, use `./clients/[client-name]/hooks/[brand-name]-hooks-[YYYY-MM-DD].md`.

### Step 6: Add Top 5 Recommendations

After all 20 hooks, add a "Top 5 Recommendations" section at the bottom of the file. Pick the 5 strongest hooks from the 20 based on:

- Best fit for the brand's documented voice
- Strongest match for the documented ICP pain points
- Most differentiated from typical category messaging
- Highest scroll-stopping power

For each pick, write 1 sentence explaining why it's likely to perform.

### Step 7: Confirm and suggest next steps

```
✅ 20 hooks saved to ./hooks/[brand-name]-hooks-[YYYY-MM-DD].md

Top 5 picks for this round:
1. [Hook 1] — [why]
2. [Hook 2] — [why]
3. [Hook 3] — [why]
4. [Hook 4] — [why]
5. [Hook 5] — [why]

Next steps in the SCALE AI system:
- Run Creative Brief Generator to turn these hooks into full creative briefs
- Run Ad Script Writer to expand any of these hooks into full 30-60s scripts
- Run Ad Copy Variation Engine to generate 10-20 copy variations of your favorite hooks
```

## Required Input

- A `brand/brand-dna.md` file in the project (or `clients/[client-name]/brand/brand-dna.md` for agencies)
- Optional: specific product, campaign objective, or emphasis instructions

## Output

A single file: `./hooks/[brand-name]-hooks-[YYYY-MM-DD].md`

Contains:
- 20 hooks across 10 DR frameworks (2 per framework)
- Framework name and "best for" guidance for each section
- Top 5 Recommendations with rationale
- Reference to the brand DNA file used as context

## Examples

### Example 1: Standard hook sprint for a DTC brand

User says: "Write me 20 Meta ad hooks for my new energy drink launch"

Actions:
1. Read `./brand/brand-dna.md`
2. Extract voice, ICPs, forbidden tones, positioning
3. Confirm: "I'll generate 20 hooks for your energy drink launch. Cold prospecting or retargeting focus?"
4. Generate 20 hooks across 10 frameworks, each calibrated to the brand DNA
5. Save to `./hooks/[brand-name]-hooks-2026-04-06.md`
6. Suggest Creative Brief Generator next

### Example 2: Agency client with multi-folder structure

User says: "Generate hooks for the Maelys Sparkling Energy launch"

Actions:
1. Look for `./clients/maelys/brand/brand-dna.md`
2. Read brand context from that file
3. Same generation flow
4. Save to `./clients/maelys/hooks/sparkling-energy-hooks-2026-04-06.md`

### Example 3: Iteration on winning hooks

User says: "Hooks 3, 7, and 14 from last week performed best. Write 10 more like those."

Actions:
1. Read the previous hooks file from `./hooks/`
2. Identify which frameworks those 3 hooks used
3. Read brand DNA for context
4. Generate 10 new hooks in those specific frameworks, pushing the angles further
5. Save as a new dated file

### Example 4: User asks for hooks without running Brand DNA Builder first

User says: "Write me 20 ad hooks"

Actions:
1. Look for `./brand/brand-dna.md`
2. File doesn't exist
3. Stop and tell the user to run brand-dna-builder first
4. Do NOT write generic hooks

## Troubleshooting

**No brand-dna.md file found:**
- Stop. Tell the user to run brand-dna-builder first. Do not write generic hooks.

**brand-dna.md exists but no brand-voice.md:**
- Stop. Tell the user to run brand-voice-profiler. The voice file is required for tone-accurate hooks.

**brand-dna.md and brand-voice.md exist but no icp-cards.md:**
- Stop. Tell the user to run icp-deep-dive. The ICP cards are required for persona-targeted hooks.

**Foundation files are incomplete (some sections missing):**
- Use what's available. If specific sections are missing, ask the user one targeted question to fill the gap.
- Don't refuse to write hooks if 80% of each file is filled in.

**Hooks all sound the same:**
- Push harder on framework differentiation. A problem-solution hook should feel completely different from a curiosity gap hook.
- Vary sentence structure: some hooks should be questions, some statements, some fragments.
- Re-read the brand-voice.md sentence structure rules — make sure you're using the documented variety patterns.

**User wants hooks for a specific product not in brand DNA:**
- Ask for product details: name, key benefits, target customer, what makes it different
- Use this product context on top of the brand DNA for that specific batch

**User wants hooks for video vs static:**
- For video: hooks need to work spoken aloud in 1-3 seconds. Shorter, more conversational.
- For static: hooks need to work as overlay text on an image. Punchier, more visual language.
- Ask which format if not specified.

**User wants a different number than 20:**
- Honor the request. If they want 30 hooks in one framework, generate 30 in that framework.
- If they want fewer hooks, generate fewer but maintain the framework diversity.

**Brand voice forbidden tones limit creative range:**
- That's a feature, not a bug. The forbidden tones exist to prevent off-brand output.
- If the user pushes back, explain: "Your brand voice file says [X is forbidden]. I can write hooks that go in that direction, but they'll be off-brand. Want me to flag that and write them anyway, or keep within the voice rules?"

**Multiple personas in icp-cards.md — which to target?**
- Ask the user which persona to focus on for this batch
- If they say "all of them," split the 20 hooks evenly across personas (e.g., 10 hooks per persona for 2 personas, ~7 per persona for 3 personas)
- Each persona group should reference that persona's specific voice-of-customer phrases and pain points
