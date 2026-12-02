# Brief Modes Reference

The Creative Brief Generator supports three modes. Each mode uses the same core sections plus mode-specific fields. Use this reference to know which structure to apply based on the user's selected mode.

---

## Mode 1: Iteration Brief

**When to use:** A winning ad needs to be refreshed, iterated on, or scaled with new variants. The core concept is proven — you're testing variations of one element.

**Output structure:**

```markdown
# Iteration Brief — [Brand Name]

*Mode: Iteration*
*Generated: [YYYY-MM-DD]*
*Brand: [name]*
*Persona targeted: [persona name from icp-cards.md]*
*Due date: [date]*

---

## 🖼️ Reference Ad

**Ad URL or description:** [link or description of the winning ad being iterated]
**Why this ad is the reference:** [performance data or qualitative reason — why this is worth iterating on]

---

## 🤔 Why Iterate Now

[1-2 sentences on what's prompting the iteration. Examples: "CTR has been declining over the past 14 days — we need fresh hooks to refresh the audience. Hook is the only variable changing." or "Top performer hit a new spend ceiling — we want to test new hook variants to see if we can scale further."]

---

## 💁‍♀️ Audience

**Persona:** [Persona name from icp-cards.md]

**Pain we're addressing:** [Specific pain point from the persona card]

**Voice-of-customer phrases to draw from:**
- "[real phrase from persona card]"
- "[real phrase]"
- "[real phrase]"

**Buying trigger:** [The "I need this NOW" moment from the persona card]

---

## 🔮 Creative Ask

[Specific instructions for the creative team. Be precise about what's changing vs. staying the same.]

**What stays the same:**
- [Element 1]
- [Element 2]
- [Element 3]

**What changes:**
- [Element being iterated]

---

## 🤔 Hypothesis

> If we [change X] in the proven ad, then we expect [Y metric] to improve because [specific reason grounded in ICP research, recent performance data, or brand insight].

---

## 🧪 Test Plan

**Testing variable:** [What's being isolated — usually the hook, opening visual, or one specific element]

**Success metric:** [CTR / CPA / ROAS / hook rate / video view rate]

**Variants:**
- **Control:** [reference ad]
- **Variant 1:** [short label/description, tied to hook from /hooks/ folder if available]
- **Variant 2:** [short label/description]
- **Variant 3:** [short label/description]

---

## 📄 Messaging Direction

**Voice anchors (from brand-voice.md):** [3-5 voice adjectives]

**Copy guidance:**
- Use this language: [pull 5-10 do-use phrases from brand-voice.md]
- Avoid this language: [pull 5 don't-use phrases from brand-voice.md]

**Approved claims:** [from brand-dna.md compliance section if applicable]

---

## 📁 Deliverables

**Format & specs:**
- [e.g., 3x vertical videos, 9:16, 15s]
- [e.g., 2x static images, 1:1]

**Due date:** [date]

**Asset references:**
- Brand assets: [link or note]
- Product photography: [link or note]
- Reference footage: [link to existing winning ad]

---

## 🚫 Brand Guardrails

**Forbidden tones (from brand-dna.md):**
- [Tone 1]
- [Tone 2]

**Forbidden words (from brand-voice.md):**
- [Word 1, Word 2, Word 3, etc.]

**Compliance notes:** [any regulatory or claim restrictions]

---

## 📎 Reference Materials

- Brand DNA: `./brand/brand-dna.md`
- Brand Voice: `./brand/brand-voice.md`
- ICP Cards: `./brand/icp-cards.md`
- Recent hooks: [path to hooks file if used]
```

---

## Mode 2: Test Brief

**When to use:** The team has a creative insight or hypothesis they want to validate with a structured test. The goal is learning, not just shipping creative.

**Output structure:**

```markdown
# Test Brief — [Brand Name]

*Mode: Test*
*Generated: [YYYY-MM-DD]*
*Brand: [name]*
*Persona targeted: [persona name from icp-cards.md]*
*Due date: [date]*

---

## 🧠 The Insight

[1-2 sentences on the data or creative insight that inspired this test. Pull from research, ICP cards, performance data, competitor observations, or qualitative customer feedback.]

---

## 🤔 Hypothesis

> If we [test X], then we expect [Y metric] to improve because [specific reason grounded in research or insight].

**The reasoning:** [2-3 sentences explaining WHY this hypothesis is plausible. Reference specific persona pain points, voice-of-customer phrases, or competitive observations.]

---

## 💁‍♀️ Audience

**Persona:** [Persona name from icp-cards.md]

**Why this persona:** [Why this test is relevant to this specific persona]

**Pain we're targeting:** [Specific pain point from persona card]

**Voice-of-customer phrases to draw from:**
- "[real phrase from persona card]"
- "[real phrase]"
- "[real phrase]"

---

## 🧪 The Test

**Testing variable:** [The single element being tested — hook type, offer framing, format, audience targeting, etc.]

**What's being isolated:** [Make sure ONE thing is changing so the test produces clean learnings]

**Success metric:** [Primary KPI — CTR, CPA, ROAS, video view rate, etc.]

**Secondary metrics:** [Other things to watch — engagement rate, comments, save rate]

**Learning objective:** [What this test will tell us, regardless of which variant wins]

**Variants:**
- **Control:** [Baseline ad or current best performer]
- **Variant 1:** [short label/description]
- **Variant 2:** [short label/description]
- **Variant 3:** [short label/description, optional]

---

## 🔮 Creative Ask

[What the creative team needs to make. Be specific about format, tone, and what to emphasize.]

---

## 📄 Messaging Direction

**Voice anchors (from brand-voice.md):** [3-5 voice adjectives]

**Core message:** [The one sentence that must land in every variant]

**Supporting points:** [2-3 proof points or angles]

**Copy guidance:**
- Use this language: [5-10 do-use phrases from brand-voice.md]
- Avoid this language: [5 don't-use phrases from brand-voice.md]

---

## 📁 Deliverables

**Format & specs:**
- [Per variant, list format and dimensions]

**Due date:** [date]

**Asset references:**
- Brand assets: [link]
- Product photography: [link]

---

## 🚫 Brand Guardrails

**Forbidden tones (from brand-dna.md):**
- [Tone 1]

**Forbidden words (from brand-voice.md):**
- [Word 1, Word 2, etc.]

**Compliance notes:** [any restrictions]

---

## 📎 Reference Materials

- Brand DNA: `./brand/brand-dna.md`
- Brand Voice: `./brand/brand-voice.md`
- ICP Cards: `./brand/icp-cards.md`
- Recent hooks: [path if used]
```

---

## Mode 3: New Concept Brief

**When to use:** The team needs fresh creative for a new product, audience, angle, or campaign. Starting from a blank page, not iterating on existing work.

**Output structure:**

```markdown
# New Concept Brief — [Brand Name]

*Mode: New Concept*
*Generated: [YYYY-MM-DD]*
*Brand: [name]*
*Persona targeted: [persona name from icp-cards.md]*
*Due date: [date]*

---

## 🖼️ Mood Board / Inspiration

[Embed or link to mood board references — visual style, tone references, competitor ads, related creative the brand admires]

**Notes:** [1-2 sentences on the visual / tonal direction beyond the brand voice baseline]

---

## 🤔 Why This Concept

[1-2 sentences on what's prompting this concept. Examples: "We're launching the new chocolate flavor and need fresh creative that doesn't reuse the existing concept." or "We want to reach a new audience segment we haven't targeted before — Persona 2 from our ICP cards."]

---

## 💁‍♀️ Audience

**Persona:** [Persona name from icp-cards.md]

**Pain we're addressing:** [Specific pain from persona card]

**Voice-of-customer phrases to draw from:**
- "[real phrase from persona card]"
- "[real phrase]"
- "[real phrase]"

**Buying trigger:** [The moment this persona decides they're ready to buy]

**Their objections:** [Top 2-3 hesitations from the persona card — these become the things the creative needs to overcome]

---

## 🔮 Creative Ask

[Specific instructions for the creative team. What you need them to make.]

**Concept territories to explore:**
- **Concept 1:** [direction/territory — e.g., "humor-led, fast-cut, meme-friendly"]
- **Concept 2:** [direction — e.g., "founder-led, story-driven, longer form"]
- **Concept 3:** [direction — e.g., "product-first, demo-led, before/after"]

---

## 🤔 Hypothesis

> If we [test this concept direction], then we expect [Y metric] to improve because [specific reason grounded in research or persona insight].

---

## 🧪 Test Plan

**Testing variable:** [What's being tested — concept territory, hook approach, format, etc.]

**Success metric:** [Primary KPI]

**Variants:**
- **Control:** [Baseline if there is one, or "No control — fresh concept"]
- **Variant 1:** [Concept territory 1, short label]
- **Variant 2:** [Concept territory 2, short label]
- **Variant 3:** [Concept territory 3, short label]

---

## 📄 Messaging Direction

**Core message:** [The one clear sentence the ad must land. Example: "This bottle keeps water ice-cold for 24 hours."]

**Supporting points:** [2-3 proof points, objections to address, or offer details]

**Voice anchors (from brand-voice.md):** [3-5 voice adjectives]

**Copy guidance:**
- Use this language: [5-10 do-use phrases from brand-voice.md]
- Avoid this language: [5 don't-use phrases from brand-voice.md]

**Script or copy (optional):** [Paste a draft if you want it followed, otherwise leave open for creatives to riff]

---

## 📁 Deliverables

**Format & specs:**
- [e.g., 3x static images, 1:1]
- [e.g., 2x vertical videos, 9:16, 15s]
- [e.g., 1x story sequence, 3 frames]

**Notes:** [Export format requirements]

**Due date:** [date]

**Asset references:**
- Brand assets: [link]
- Product photography: [link]
- Mood board: [link]

---

## 🚫 Brand Guardrails

**Forbidden tones (from brand-dna.md):**
- [Tone 1]
- [Tone 2]

**Forbidden words (from brand-voice.md):**
- [Word 1, Word 2, Word 3]

**Compliance notes:** [any restrictions]

---

## 📎 Reference Materials

- Brand DNA: `./brand/brand-dna.md`
- Brand Voice: `./brand/brand-voice.md`
- ICP Cards: `./brand/icp-cards.md`
- Recent hooks: [path if used]
```

---

## Mode Selection Logic

When the user describes what they want, auto-detect the mode:

| User says... | Mode |
|---|---|
| "Iterate on our top ad" | Iteration |
| "Refresh this winning creative" | Iteration |
| "Test new hooks against our control" | Iteration (testing hooks against a winner) |
| "Test the hypothesis that X" | Test |
| "I want to validate that Y works" | Test |
| "We have an insight from customer research" | Test |
| "Build fresh concepts for our launch" | New Concept |
| "We need new creative for a new audience" | New Concept |
| "Brief for our chocolate flavor launch" | New Concept |

If unclear, ask the user the three-option question from Step 3 of the SKILL.md.

---

## Universal Rules (apply to all three modes)

1. **Every brief has a hypothesis.** Even New Concept briefs. The hypothesis frames the creative work and gives the test plan a goal.
2. **Every brief references real persona language.** Pull voice-of-customer quotes from `icp-cards.md` directly into the audience section.
3. **Every brief includes brand guardrails.** Forbidden tones from brand DNA, forbidden words from brand voice. Non-negotiable.
4. **Every brief has a clear test plan.** Even if there's no formal test, list the variants being produced and the success metric to watch.
5. **Briefs are written for execution, not for theory.** Every section should give the creative team something concrete to act on.
