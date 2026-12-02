# Review Audit Output Format

Use this exact structure when saving the audit file.

---

```markdown
# Review Audit — [Brand Name]

*Generated: [YYYY-MM-DD]*
*Product: [Product Name]*
*Reviews analyzed: [X] | Discarded (score 1): [X]*
*Score distribution: [X] fives, [X] fours, [X] threes, [X] twos*

---

## Bucket 1: Pain Points

### [Theme Name]
**Reviews contributing:** [X]
**Summary:** [2-3 sentences on the pattern across reviews — what the pain is, how widespread it seems, and the emotional undertone]

### [Theme Name]
**Reviews contributing:** [X]
**Summary:** [2-3 sentences]

---

## Bucket 2: Trigger Moments

### [Theme Name]
**Reviews contributing:** [X]
**Summary:** [2-3 sentences on what pushed them to buy]

### [Theme Name]
**Reviews contributing:** [X]
**Summary:** [2-3 sentences]

---

## Bucket 3: Objections Before Purchasing

### [Theme Name]
**Reviews contributing:** [X]
**Summary:** [2-3 sentences on what almost stopped them and how they resolved it]

### [Theme Name]
**Reviews contributing:** [X]
**Summary:** [2-3 sentences]

---

## Bucket 4: Transformations

### [Theme Name]
**Reviews contributing:** [X]
**Summary:** [2-3 sentences on what changed and how they describe the shift]

### [Theme Name]
**Reviews contributing:** [X]
**Summary:** [2-3 sentences]

---

## Bucket 5: Standout Language & Ad-Ready Phrases

"[Exact quote]" — [rating]-star, [product]
"[Exact quote]" — [rating]-star, [product]
"[Exact quote]" — [rating]-star, [product]
"[Exact quote]" — [rating]-star, [product]
"[Exact quote]" — [rating]-star, [product]
[etc.]

---

## Cross-Bucket Connections

[Note any connections between buckets — pain points that lead to specific triggers, objections that are resolved by specific transformations, etc. These become the emotional arc for ad scripts.]

---

## ICP Card Updates

The following were added to `./brand/icp-cards.md`:

**New voice-of-customer phrases:**
- "[phrase]"
- "[phrase]"

**New pain points:**
- [pain point]

**New objections:**
- [objection]

**New buying triggers:**
- [trigger]
```

---

## Format Rules

1. **Keep bucket summaries clean.** Do not embed verbatim quotes in buckets 1-4. Summaries describe the pattern; Bucket 5 is the dedicated swipe file for raw language.

2. **Name themes concretely.** Not "Price concerns" — instead "Five times the price of regular cereal feels excessive." Not "Health benefits" — instead "Blood sugar stays flat for the first time."

3. **Note review counts per theme.** This gives the user a sense of how widespread each pattern is vs. a one-off mention.

4. **Score distribution at the top.** This tells the user at a glance how rich the review data was.

5. **Separate by product if multiple products.** Repeat the entire structure for each product with its own header.

6. **Cross-bucket connections are required.** These are the most strategically valuable part of the audit — they map the customer's emotional journey from pain to purchase to transformation.

7. **ICP card updates are required.** Document exactly what was added so the user can verify.
