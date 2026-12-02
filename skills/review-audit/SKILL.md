---
name: review-audit
description: Mines customer reviews to extract voice-of-customer language, pain points, buying triggers, objections, transformations, and ad-ready phrases for DTC ad copy. Reads brand/brand-dna.md for product context. Accepts review data as a CSV file dropped into the project folder or pasted directly into the chat. Scores reviews by quality, filters garbage, and organizes findings into 5 actionable buckets. Writes standout voice-of-customer phrases back to brand/icp-cards.md. Trigger on any request to analyze reviews, mine reviews, extract VOC, find ad language from reviews, review audit, or customer language analysis.
---

# Review Audit

Mines customer reviews to extract the raw material for ads — real language, real pain, real moments, and real transformations that customers experienced. The output feeds directly into Hook Writer, Ad Script Writer, Creative Brief Generator, and every other production skill that writes copy.

The goal is not to summarize reviews. The goal is to find the exact words, phrases, and emotional beats that make ad copy convert.

## Critical Rules

- ALWAYS read `./brand/brand-dna.md` before starting. The product context helps interpret reviews accurately.
- ALWAYS score every review for quality (1-5) before analyzing. Discard score-1 reviews entirely.
- ALWAYS pull quotes verbatim. Do not editorialize, paraphrase, or clean up customer language.
- ALWAYS organize findings into the 5 buckets: Pain Points, Trigger Moments, Objections, Transformations, Standout Language.
- ALWAYS write standout voice-of-customer phrases back to `./brand/icp-cards.md` after the audit.
- NEVER invent customer language. Every phrase in the output must come from an actual review.
- Save the output to `./research/review-audit-[YYYY-MM-DD].md`.

## Process

### Step 1: Foundation file check

Check for `./brand/brand-dna.md` (REQUIRED). This gives product context for interpreting reviews.

Also check for `./brand/icp-cards.md` — if it exists, the skill will append new voice-of-customer findings to it at the end.

For agency projects, check `./clients/[client-name]/brand/` instead.

If `brand-dna.md` is missing, tell the user to run Brand DNA Builder first.

### Step 2: Get the reviews

Ask the user where the reviews are:

> "How are you providing the reviews?
>
> 1. **CSV file in the project folder** — drop a CSV export from your review app (Judge.me, Yotpo, Stamped, Loox, Okendo) or from Amazon into the project folder and tell me the filename.
> 2. **Paste directly** — paste the reviews into the chat. Any format works — I'll parse them."

**For CSV files:** Read the CSV from the project folder. Common columns to look for: rating, title, text/body/review, reviewer/author, date, verified. Adapt to whatever column names the CSV uses — different review apps export differently.

**For pasted reviews:** Parse whatever format the user provides. Reviews might be copy-pasted from a website, a Google Doc, or raw text. Extract the review text and rating if available.

If multiple products are present in the review set, identify them before beginning. All output should be separated by product.

### Step 3: Score review quality (1-5)

Score every review before analyzing. This determines what gets deep analysis and what gets filtered.

Read `references/scoring-guide.md` for the full scoring rubric.

| Score | What it looks like |
|---|---|
| **1** | Garbage — gibberish, 2-3 meaningless words, zero signal ("great product", "love it", "👍") |
| **2** | Low signal — very short, vague, no specific detail or emotion |
| **3** | Moderate — mentions the product, some specificity, but no vivid detail or emotional depth |
| **4** | High quality — specific, describes a real experience, references a before/after or a feeling |
| **5** | Gold — long, emotional, vivid, paragraph-level detail; the customer was so moved they wrote an essay |

**Discard all score-1 reviews.** Do not include them in analysis.

Analyze scores 2-5, with emphasis on 4s and 5s. Low-scoring reviews (2-3) can contribute to pattern identification but should not be the source of pulled quotes.

### Step 4: Extract insights by bucket

Run this analysis separately for each product (if multiple). Within each bucket, group similar insights together, write a summary of the pattern, and flag the strongest quotes.

Read `references/bucket-guide.md` for the detailed extraction framework for each bucket.

**Bucket 1: Pain Points**
What problem were they experiencing before they found this product? Look for: descriptions of the problem, how long they'd had it, what they'd tried before, how it affected their life, the emotional weight.

**Bucket 2: Trigger Moments**
What finally made them buy? Look for: the specific moment, event, or realization that pushed them over the edge. Life events, recommendations, breaking points, running out of patience.

**Bucket 3: Objections Before Purchasing**
What almost stopped them from buying? Look for: skepticism, comparisons to other products, price hesitation, disbelief. In positive reviews, objections are almost always past tense — "I was skeptical but..." These are gold for objection-handling ad copy.

**Bucket 4: Transformations**
What changed for them after using the product? Look for: specific results, how their life is different, the emotional shift (confidence, relief, freedom, pride), and how they describe the transformation in their own words.

**Bucket 5: Standout Language & Ad-Ready Phrases**
Exact language worth stealing for ads. This is a curated collection of the most vivid, emotionally charged, specific, and scroll-stopping phrases from across all buckets. These are lines that could work as a hook with zero editing.

### Step 5: Present findings to the user

Show the full audit organized by product and bucket. Use the output format in `references/output-format.md`.

For each bucket:
- Name each theme
- Write a 2-3 sentence summary of the pattern
- Note how many reviews contributed to this theme

Collect all verbatim quotes in Bucket 5 (Standout Language) — don't scatter quotes throughout buckets 1-4. Keep the theme summaries clean and let the swipe file be the dedicated place for raw language.

### Step 6: Write findings back to ICP cards

If `./brand/icp-cards.md` exists, append the new voice-of-customer findings:

- Add new phrases to the "Voice-of-customer phrases" section of the relevant persona
- Add any new pain points discovered to the "The Specific Pain" section
- Add any new objections to the "Objections and Hesitations" section
- Add any new buying triggers to the "Buying Triggers" section

Tell the user what was added:

> "I've updated your ICP cards with [X] new voice-of-customer phrases, [X] new pain points, and [X] new objections from the review audit. Every production skill that reads `icp-cards.md` will now have access to this real customer language."

If `icp-cards.md` doesn't exist, suggest running ICP Deep Dive.

### Step 7: Save the audit file

Save to:

`./research/review-audit-[YYYY-MM-DD].md`

For agency projects: `./clients/[client-name]/research/review-audit-[YYYY-MM-DD].md`

Create the `research/` folder if it doesn't exist.

### Step 8: Confirm and suggest next steps

```
✅ Review audit saved to ./research/review-audit-[YYYY-MM-DD].md

Audit summary:
- Reviews analyzed: [X]
- Reviews discarded (score 1): [X]
- Score distribution: [X] fives, [X] fours, [X] threes, [X] twos
- Pain point themes found: [X]
- Trigger moment themes found: [X]
- Objection themes found: [X]
- Transformation themes found: [X]
- Ad-ready phrases collected: [X]
- ICP cards updated: [yes/no]

Next steps in the SCALE AI system:
- Run Hook Writer — use the standout language as hook inspiration
- Run Creative Brief Generator — pain points and objections inform the brief's hypothesis
- Run Ad Script Writer — transformation language feeds directly into before/after scripts
- Run this skill again with competitor reviews for positioning insights
```

## Required Input

- `./brand/brand-dna.md` must exist
- Customer reviews in any format: CSV in the project folder, or pasted directly
- Optional: `./brand/icp-cards.md` (will be updated with new findings)

## Output

A single file: `./research/review-audit-[YYYY-MM-DD].md`

Contains:
- Review quality score distribution
- 5 insight buckets with themed findings and pattern summaries
- Curated swipe file of ad-ready verbatim phrases
- Source attribution (which reviews contributed to which themes)

Also updates `./brand/icp-cards.md` with new voice-of-customer data if the file exists.

## Examples

### Example 1: CSV from Judge.me export

User says: "I exported my Judge.me reviews as a CSV. It's in the project folder as reviews.csv. Run a review audit."

Actions:
1. Read brand-dna.md for product context
2. Read reviews.csv from the project folder
3. Parse the CSV (adapt to Judge.me's column names)
4. Score all reviews 1-5
5. Discard score-1 reviews
6. Extract insights across 5 buckets
7. Present findings
8. Update icp-cards.md with new VOC phrases
9. Save to `./research/review-audit-2026-04-29.md`

### Example 2: Pasted Amazon reviews

User pastes 20 Amazon reviews directly into the chat.

Actions:
1. Read brand-dna.md
2. Parse the pasted reviews (extract text and rating)
3. Same scoring and analysis flow
4. Save audit file

### Example 3: Multiple products in one CSV

User exports reviews for a brand with 5 products in one CSV.

Actions:
1. Read brand-dna.md
2. Read CSV
3. Group reviews by product
4. Run the full 5-bucket analysis separately for each product
5. Present findings organized by product
6. Save one audit file with per-product sections

## Troubleshooting

**No brand-dna.md:**
- Stop. Tell the user to run Brand DNA Builder first.

**CSV columns don't match expected names:**
- Adapt. Look for any column that contains review text (might be called "body", "text", "review", "comment", "content"). Look for rating columns ("rating", "stars", "score"). Don't fail because of column naming — parse intelligently.

**Too few reviews (under 10):**
- Flag it: "With only [X] reviews, patterns may not be statistically meaningful, but the language is still usable." Proceed with the analysis.

**All reviews are 5 stars and generic:**
- Tell the user: "These reviews are mostly generic positive feedback with low signal. The best review data for ad copy comes from 3-4 star reviews (mixed feelings reveal more about objections and pain points) and detailed 5-star reviews. Can you provide a broader set?"

**Reviews are in a language other than English:**
- Flag it and ask if the user wants the analysis in English or the original language. Proceed in whatever language they prefer.

**User wants to audit competitor reviews:**
- The skill works the same way. The user just provides competitor reviews instead of their own. Note in the output that these are competitor reviews and the language may not match the brand's voice — but the pain points and objections are still valid research inputs.
