---
name: ad-script-writer
description: Writes full ad scripts for DTC brands and creative agencies in two modes — Produced (30-60s polished video ads using one of 6 proven DR frameworks) and UGC (15-20s native-feeling creator scripts using the Direct Response formula). Reads ALL THREE foundation files (brand/brand-dna.md, brand/brand-voice.md, brand/icp-cards.md) plus optionally reads briefs from /briefs/ folder to expand into scripts. Auto-detects script mode from user request or asks. For Produced mode, auto-selects or asks which framework fits best (Problem-Solution, Villain vs Hero, Founder Story, Demo-First, Testimonial-Driven, or Educational). Outputs production-ready scripts with shot direction, on-screen text, voiceover, and CTA placement. Trigger on any request to write, generate, draft, or build an ad script, video script, UGC script, TikTok script, Reels script, or Meta video ad script for a DTC brand or agency client.
---

# Ad Script Writer

Writes full ad scripts that creative teams or UGC creators can shoot directly. Reads all three foundation files for brand context, optionally reads briefs from `./briefs/` to expand into scripts, and outputs scripts in one of two modes: **Produced** (polished 30-60s video ads using one of 6 proven DR frameworks) or **UGC** (15-20s native-feeling creator scripts using the Direct Response formula).

## Critical Rules

- ALWAYS read ALL THREE foundation files before writing any script: `./brand/brand-dna.md`, `./brand/brand-voice.md`, AND `./brand/icp-cards.md`. If any file is missing, tell the user which foundation skill to run first.
- ALWAYS check `./briefs/` folder for relevant briefs that could inform the script. If found, offer to use them.
- ALWAYS auto-detect or ask which mode to use (Produced vs UGC) based on the user's request.
- ALWAYS use real voice-of-customer language from `icp-cards.md` for the hook and problem sections — never invented phrases.
- ALWAYS include shot direction, voiceover lines, on-screen text, and CTA placement.
- NEVER write generic scripts that could apply to any brand. Every script must reference specific personas, voice anchors, and brand context.
- Save the output to `./scripts/[brand-name]-script-[YYYY-MM-DD]-[mode].md`.

## Process

### Step 1: Foundation file check

Check for all three required foundation files:

1. `./brand/brand-dna.md` (created by Brand DNA Builder)
2. `./brand/brand-voice.md` (created by Brand Voice Profiler)
3. `./brand/icp-cards.md` (created by ICP Deep Dive)

For agency project structures, check `./clients/[client-name]/brand/` instead.

**If any file is missing**, tell the user which foundation skill to run first. Same pattern as Hook Writer.

Do NOT proceed without all three files.

### Step 2: Check for relevant briefs

Look for files in `./briefs/` (or `./clients/[client-name]/briefs/` for agency projects).

If briefs exist, ask the user:

> "I found [X] brief(s) in your project. Want me to use one as the input for this script, or are we starting from a different concept?"

If they want to use a brief, read the brief file and extract:
- The persona being targeted
- The hypothesis
- The creative ask
- The messaging direction
- Concept territories or variants

This becomes the structural input for the script.

### Step 3: Determine the script mode

Ask the user one focused question:

> "What kind of script do you need?
>
> 1. **Produced ad** — polished 30-60s video for Meta/YouTube. Studio production, voiceover, B-roll, professional edit. I'll pick or ask which DR framework fits best (Problem-Solution, Villain vs Hero, Founder Story, Demo-First, Testimonial-Driven, or Educational).
> 2. **UGC** — 15-20s native-feeling creator script for TikTok/Reels. One creator on camera, conversational, feels like a friend recommending a product. Uses the Direct Response formula."

Auto-detect from the user's initial request when possible:
- "TikTok script", "UGC script", "creator script", "Reels script" → **UGC mode**
- "Video ad script", "30-second script", "60-second commercial", "produced ad", "Meta video ad" → **Produced mode**

If it's unclear, ask.

### Step 4: Gather mode-specific input

Each mode needs slightly different input.

**For both modes, collect:**
- Product or campaign focus (or use brief if available)
- Target persona (if multiple personas exist in `icp-cards.md`)
- Number of script variations (default: 1, can do 2-3 if requested)
- Length (defaults: Produced = 30s, UGC = 20s)

**For Produced mode, also ask (or auto-select) the framework:**

Read `references/script-frameworks.md` for the full breakdown of all 6 frameworks and the framework selection logic.

Auto-select when possible based on the brief, brand DNA, or user signals. For example:
- Brand explicitly positions against a competitor or category → Villain vs Hero
- Strong founder story in brand DNA → Founder Story
- Visually impressive product → Demo-First
- Strong reviews and testimonials available → Testimonial-Driven
- Brand has a contrarian or educational angle → Educational
- Otherwise → Problem-Solution (most universal)

If you can't auto-select confidently, ask the user:

> "Which framework fits this script best?
>
> 1. **Problem-Solution** — Lead with the pain, introduce the product as the answer
> 2. **Villain vs Hero** — Position against a competitor, category, or habit
> 3. **Founder Story** — Origin story, personal experience, authentic build
> 4. **Demo-First** — Open with the visually impressive result
> 5. **Testimonial-Driven** — Lead with a customer story
> 6. **Educational** — Teach an insight, then reframe the product as the answer
>
> Or I can recommend one based on your brand context — want me to suggest?"

Also collect format preference (vertical 9:16, square 1:1, horizontal 16:9, or all).

**For UGC mode, also ask:**
- Creator type (woman/man/age range if relevant)
- Setting (kitchen, bathroom, gym, outdoors, etc.)
- Hook style preference (auditory / visual / word overlay)

If the user has already specified all of this in their initial request or in a brief, skip the question and confirm what you're doing instead.

### Step 5: Pull context from foundation files

From `brand-dna.md`:
- Brand identity and positioning
- Priority products
- Approved claims (use these for any product claims in the script)
- Forbidden tones
- Competitive context (informs the "villain" in Produced mode)

From `brand-voice.md`:
- Voice summary and anchors (sets the tone)
- Sentence structure rules (dictates script pacing)
- Do/don't word lists (filters every word in the voiceover)
- The "How to Write a Body Paragraph" quick reference

From `icp-cards.md`:
- Target persona's voice-of-customer phrases (use for hook, problem section)
- Specific pain points (frame the problem section)
- Buying triggers (frame the urgency in the CTA)
- Objections (address them in the script body)

The persona's pain language drives the hook and problem section. The voice rules dictate how every line is written.

### Step 6: Write the script using the right framework

Read `references/script-frameworks.md` for the full structural breakdown of all frameworks.

**For Produced mode**, use the framework selected in Step 4. Each framework has its own 5-6 part structure with specific timing for each section. Follow the structure exactly — the timing, the section purposes, and the universal rules apply to every framework.

**For UGC mode**, use the Direct Response 6-part formula:
1. **Hook** (0-3s) — auditory, visual, or word overlay. Stop the scroll.
2. **Problem** (3-7s) — the specific pain point, in customer language
3. **Solution** (7-10s) — natural transition to the product ("then I tried...")
4. **Value Prop** (10-14s) — 1-2 specific differentiators
5. **Social Proof** (14-17s) — implied credibility, viral validation, authority
6. **CTA** (17-20s) — clear action, urgency

For both modes, the universal rules apply: hook in first 3 seconds, voice-of-customer language from icp-cards.md, brand voice from brand-voice.md, every claim backed by proof, specific CTA.

### Step 7: Format the script for production

**For Produced mode**, use a two-column format (Visual | Audio + Text) so the production team can read shot-by-shot:

```
| TIME | VISUAL | AUDIO / VOICEOVER | ON-SCREEN TEXT |
|------|--------|-------------------|----------------|
| 0:00-0:03 | [Shot description] | [VO line] | [Text overlay] |
| 0:03-0:12 | [Shot description] | [VO line] | [Text overlay] |
```

**For UGC mode**, use a single-column conversational format with inline shot direction:

```
[HOOK — 0:00-0:03]
On-screen: [creator delivery and setting]
Spoken: "[exact line creator says]"
Visual: [b-roll or camera direction if any]
On-screen text: [text overlay if any]

[PROBLEM — 0:03-0:07]
...
```

Both formats should include:
- Time stamps for each section
- Exact spoken lines (voiceover or creator dialogue)
- On-screen text overlays
- Shot direction and B-roll cues
- CTA placement

### Step 8: Save the script file

Save to:

`./scripts/[brand-name]-script-[YYYY-MM-DD]-[mode].md`

Where `[mode]` is `produced` or `ugc`.

For agency projects: `./clients/[client-name]/scripts/[brand-name]-script-[YYYY-MM-DD]-[mode].md`

Create the `scripts/` folder if it doesn't exist.

If multiple variations were requested, save them all in one file with clear separators.

### Step 9: Confirm and suggest next steps

```
✅ Ad script saved to ./scripts/[brand-name]-script-[YYYY-MM-DD]-[mode].md

Script summary:
- Mode: [Produced / UGC]
- Length: [X seconds]
- Persona: [persona name from icp-cards.md]
- Variations: [count]
- Hook: "[the actual hook line]"
- CTA: "[the actual CTA line]"

Next steps in the SCALE AI system:
- Hand this script to your creative team, video editor, or UGC creator
- Run Ad Copy Variation Engine if you need 10-20 variations of the script's hook
- Run Hook Writer if you want to test different hook variations against this script
```

## Required Input

- All three foundation files (`brand-dna.md`, `brand-voice.md`, `icp-cards.md`)
- Script mode (auto-detected or asked)
- Mode-specific details (villain for Produced, creator type for UGC)
- Optional: a brief from `./briefs/` to expand into a script

## Output

A single file: `./scripts/[brand-name]-script-[YYYY-MM-DD]-[mode].md`

Contains a fully-formatted ad script with:
- Time stamps
- Shot direction
- Voiceover or creator dialogue
- On-screen text overlays
- B-roll cues
- CTA placement
- (Optional) multiple variations

## Examples

### Example 1: Produced ad from a brief

User says: "Write a 30-second produced ad script for Magic Spoon based on the latest brief in my project"

Actions:
1. Read all three foundation files
2. Check `./briefs/` and find the latest Magic Spoon brief
3. Read the brief — extract persona, hypothesis, creative ask, messaging
4. Mode: Produced (30s Meta ad)
5. Auto-detect from brief: villain = "regular sugary cereal that crashes you at 2pm"
6. Write the script using Villain vs Hero structure
7. Format as two-column (Visual | Audio | On-screen text)
8. Save to `./scripts/magic-spoon-script-2026-04-07-produced.md`

### Example 2: UGC script from scratch

User says: "Write me a TikTok UGC script for Magic Spoon"

Actions:
1. Read foundation files
2. No brief specified, so ask for product focus and key angle
3. Mode: UGC (auto-detected from "TikTok")
4. Ask: which persona, creator type, setting
5. Pull voice-of-customer phrases from icp-cards.md for hook/problem
6. Write using DR formula (Hook → Problem → Solution → Value Prop → Social Proof → CTA)
7. Format as single-column with inline shot direction
8. Save to `./scripts/magic-spoon-script-2026-04-07-ugc.md`

### Example 3: Multiple variations

User says: "Write 3 UGC script variations for Magic Spoon — same product, different hooks"

Actions:
1. Read foundation files
2. Mode: UGC, 3 variations
3. Generate 3 different hooks (auditory / visual / word overlay) but same problem and product
4. Each script follows the DR formula but with a unique opening
5. Save all 3 in one file with clear headers

## Troubleshooting

**Missing foundation files:**
- Stop. Tell the user which file to create first. Same pattern as Hook Writer.

**Brief in /briefs/ doesn't match the script type the user wants:**
- If the brief is for a Produced ad but they want UGC, offer to adapt the brief's persona/hypothesis to UGC mode
- Don't force a brief into the wrong format

**Script feels generic:**
- Re-check the foundation files. The hook should use exact voice-of-customer phrases from icp-cards.md, not invented ones.
- The villain in Produced mode should reference real competitive context from brand-dna.md.

**User wants a script longer than 60s:**
- Push back gently. Most paid social ads cap at 60s for Meta and 90s for YouTube. Anything longer underperforms.
- If they insist, write it but note in the file that it's outside best-practice length.

**User wants a script shorter than 15s:**
- Possible for snippet-style content but the DR formula is hard to fit. Ask which sections to drop.
- Hook + Problem + CTA is the absolute minimum for a working short script.

**User has multiple personas and wants one script that targets all of them:**
- Push back. One script targets one persona. Generic scripts that try to address multiple personas dilute the message and underperform.
- Offer to write multiple scripts, one per persona, instead.

**User wants the script in the brand voice but the brand voice rules conflict with UGC authenticity:**
- UGC scripts should still follow brand voice rules (do/don't words, tone), but they can be slightly more conversational than the brand's web copy.
- If the brand voice is very formal (8+/10), warn the user that UGC may not be the right format for their brand. Some brands work better with Produced ads only.

**No briefs in the project but user is asking for script "from the latest brief":**
- Tell them no briefs exist. Offer to run Creative Brief Generator first, or proceed without a brief by asking for direct input.
