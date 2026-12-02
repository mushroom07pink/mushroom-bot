---
name: creative-brief-generator
description: Generates production-ready creative briefs for DTC brands and creative agencies. Reads ALL THREE foundation files (brand/brand-dna.md, brand/brand-voice.md, brand/icp-cards.md) and optionally reads recent hooks from the /hooks/ folder to inform the brief. Auto-selects the right brief mode (Iteration / Test / New Concept) based on what's prompting the brief, then outputs a structured brief with context, hypothesis, audience, test plan, deliverables, and creative direction. Trigger on any request to write, generate, draft, or build a creative brief, ad brief, campaign brief, production brief, iteration brief, or new concept brief for paid creative.
---

# Creative Brief Generator

Generates production-ready creative briefs that creative teams (in-house, agency, or freelance) can execute against. Reads brand foundation files for context, optionally pulls from recent hooks the user has generated, and outputs a brief in one of three modes: Iteration (refresh a winning ad), Test (validate a creative hypothesis), or New Concept (build fresh creative). Built for DTC brands and agencies running performance creative on Meta and other paid social channels.

## Critical Rules

- ALWAYS read ALL THREE foundation files before writing the brief: `./brand/brand-dna.md`, `./brand/brand-voice.md`, AND `./brand/icp-cards.md`. If any file is missing, tell the user which foundation skill to run first.
- ALWAYS check for recent hooks files in `./hooks/` and offer to incorporate them if relevant.
- ALWAYS auto-select the brief mode (Iteration / Test / New Concept) based on what's prompting the brief — don't make the user pick a template type.
- ALWAYS include a clear hypothesis ("If we do X, we expect Y because Z") in every brief.
- ALWAYS include a test plan with control + variants when the brief is for a test or iteration.
- NEVER output a generic brief that could apply to any brand. The brief must reference specific personas, voice anchors, and brand context.
- Save the output to `./briefs/[brand-name]-brief-[YYYY-MM-DD]-[mode].md`.

## Process

### Step 1: Foundation file check

Check for all three required foundation files:

1. `./brand/brand-dna.md` (created by Brand DNA Builder)
2. `./brand/brand-voice.md` (created by Brand Voice Profiler)
3. `./brand/icp-cards.md` (created by ICP Deep Dive)

For agency project structures, check `./clients/[client-name]/brand/` instead.

**If any file is missing**, tell the user which foundation skill to run first. Use the same error message pattern as Hook Writer.

Do NOT proceed without all three files.

### Step 2: Check for recent hooks

Look for files in `./hooks/` (or `./clients/[client-name]/hooks/` for agency projects).

If recent hooks files exist, note them in working memory. You may incorporate them into the brief later (e.g., as the "creative direction" or as candidate variants in a test plan).

### Step 3: Determine the brief mode

Ask the user one focused question:

> "What's prompting this brief?
>
> 1. **Iteration** — We have a winning ad we want to refresh or iterate on
> 2. **Test** — We have a creative insight or hypothesis we want to test
> 3. **New Concept** — We need fresh creative for a new product, angle, or audience"

Based on the answer, select the matching brief mode and read the corresponding template from `references/brief-modes.md`.

If the user has already specified the mode in their initial request (e.g., "iterate on our top ad"), skip the question.

### Step 4: Gather mode-specific input

Each mode needs slightly different input. Ask only for what's needed.

**For Iteration mode:**
- Reference ad URL or description ("which ad are we iterating on?")
- Why iterate now? (ad fatigue, want to test new hook, refresh creative, etc.)
- What stays the same vs. what changes?

**For Test mode:**
- Creative insight or hypothesis being tested
- The variable being tested (hook, offer, format, audience, etc.)
- Success metric (CTR, CPA, ROAS, video view rate, etc.)

**For New Concept mode:**
- Product or campaign focus
- The angle, hook direction, or insight inspiring the concept
- Format requirements (video, static, carousel, etc.)
- Mood / tone direction beyond the brand voice baseline

For ALL modes, also collect:
- Target persona (if multiple personas exist in `icp-cards.md`)
- Deliverable specs (formats, dimensions, count, due date)
- Asset references (brand assets folder, product photography, existing footage)

### Step 5: Pull context from foundation files and hooks

From `brand-dna.md`:
- Brand identity, positioning, priority products
- Competitive context
- Forbidden tones / approved claims

From `brand-voice.md`:
- Voice summary and anchors (for the "tone" section of the brief)
- Do/don't word lists (for the messaging section)

From `icp-cards.md`:
- The targeted persona's pain points, voice-of-customer phrases, buying triggers, objections
- Use direct quoted phrases from the persona card wherever possible

From `./hooks/` (if available):
- Recent hooks that match the brief's mode/audience can be referenced as creative direction or variant candidates
- For Iteration mode: hooks can become the new variant openers
- For Test mode: hooks can be the testing variable
- For New Concept mode: hooks can be the starting point for the concept

### Step 6: Build the brief

Use the corresponding template from `references/brief-modes.md` for the selected mode. Each template has the same core sections plus mode-specific fields:

**Core sections (all modes):**
- Brief metadata (brand, mode, date, persona targeted, due date)
- Why (what's prompting this brief)
- Audience (specific persona with pain points and language)
- Hypothesis (If we do X, we expect Y because Z)
- Creative ask (what the creative team needs to make)
- Messaging direction (voice rules, copy guidance, key claims)
- Test plan (control + variants, success metric)
- Deliverables (formats, specs, count, due date)
- Asset references (links to existing assets)
- Brand guardrails (forbidden tones from brand-dna.md and brand-voice.md)

**Iteration mode adds:**
- Reference ad (the winning creative being iterated)
- What's changing vs. staying the same

**Test mode adds:**
- Testing variable (what's being isolated)
- Learning objective (what the test will tell us)

**New Concept mode adds:**
- Mood board / inspiration references
- Concept territories (multiple directions to explore)

### Step 7: Save the brief file

Save to:

`./briefs/[brand-name]-brief-[YYYY-MM-DD]-[mode].md`

Where `[mode]` is `iteration`, `test`, or `new-concept`.

For agency projects: `./clients/[client-name]/briefs/[brand-name]-brief-[YYYY-MM-DD]-[mode].md`

Create the `briefs/` folder if it doesn't exist.

### Step 8: Confirm and suggest next steps

```
✅ Creative brief saved to ./briefs/[brand-name]-brief-[YYYY-MM-DD]-[mode].md

Brief summary:
- Mode: [Iteration / Test / New Concept]
- Persona: [persona name from icp-cards.md]
- Hypothesis: [the hypothesis line]
- Variants: [count]
- Due date: [date]

Next steps in the SCALE AI system:
- Run Ad Script Writer to expand any concept in this brief into a full 30-60s script
- Run Hook Writer if you need additional hook variations beyond what's in the brief
- Hand this brief directly to your creative team, designer, or video editor — it's ready to execute against
```

## Required Input

- All three foundation files (`brand-dna.md`, `brand-voice.md`, `icp-cards.md`)
- User input on brief mode and mode-specific details
- Optional: existing hooks files in `./hooks/`, asset references, mood board links

## Output

A single file: `./briefs/[brand-name]-brief-[YYYY-MM-DD]-[mode].md` containing a complete creative brief in the selected mode.

## Examples

### Example 1: Iteration brief for a winning ad

User says: "Build an iteration brief for our top-performing Magic Spoon ad — we want to test new hooks but keep everything else the same"

Actions:
1. Read all three foundation files
2. Check `./hooks/` for recent Magic Spoon hooks → find a fresh batch
3. Mode: Iteration (auto-detected from "iterate" + "test new hooks")
4. Ask for the reference ad URL
5. Ask for due date and deliverable count
6. Build the brief using Iteration mode template
7. Reference 3-5 hooks from the latest hooks file as variant candidates
8. Save to `./briefs/magic-spoon-brief-2026-04-07-iteration.md`

### Example 2: Test brief for a hypothesis

User says: "I want to test a new hypothesis: that nostalgia hooks outperform health hooks for Magic Spoon"

Actions:
1. Read foundation files
2. Mode: Test (auto-detected from "test a hypothesis")
3. Ask for the success metric (CTR? CPA?)
4. Ask for variant count
5. Build the brief with the explicit hypothesis ("If we lead with nostalgia hooks vs. health hooks, we expect [metric] to improve because [reason from ICP cards]")
6. Use ICP card pain points to support the hypothesis
7. Save to `./briefs/magic-spoon-brief-2026-04-07-test.md`

### Example 3: New concept brief for a product launch

User says: "We're launching Magic Spoon's new chocolate flavor next month. Build a creative brief for fresh ad concepts."

Actions:
1. Read foundation files
2. Mode: New Concept (auto-detected from "fresh ad concepts" + "launching")
3. Ask for mood/tone direction beyond the brand voice baseline
4. Ask for format requirements and due date
5. Build the brief with 2-3 concept territories the creative team can explore
6. Pull persona-specific language for the messaging direction
7. Save to `./briefs/magic-spoon-brief-2026-04-07-new-concept.md`

## Troubleshooting

**Missing foundation files:**
- Stop. Tell the user which file to create first. Same pattern as Hook Writer.

**User unclear on which mode to use:**
- Ask: "Are you starting from a winning ad you want to improve (Iteration), a specific creative hypothesis you want to validate (Test), or a blank page you need to fill (New Concept)?"
- If still unclear, default to New Concept mode — it's the most flexible.

**No recent hooks file but the brief would benefit from hooks:**
- Suggest: "I notice you don't have any recent hooks files. Want me to run Hook Writer first to generate hooks I can incorporate into the brief? Or proceed without?"
- Honor the user's choice.

**Multiple personas in icp-cards.md:**
- Ask which persona to target for this brief
- Build the brief around that persona specifically — don't try to write a brief for all personas at once

**User has an existing brief template they want to use:**
- Ask them to paste it
- Map their template structure to the closest mode (Iteration / Test / New Concept) and fill it in with foundation file context

**Hypothesis feels generic:**
- Push for specificity. "If we do X, then Y" should reference specific persona pain points, voice patterns, or competitive insights from the foundation files.
- Generic example: "If we test new hooks, we'll get higher CTR." Bad.
- Specific example: "If we lead with [persona pain quote from ICP cards], we expect CTR to improve because our ICP research shows this is the #1 unaddressed pain point in the category." Good.

**User wants a brief for a brand they don't have foundation files for:**
- Stop. Tell them to run Brand DNA Builder, Brand Voice Profiler, and ICP Deep Dive for that brand first. Don't write generic briefs.
