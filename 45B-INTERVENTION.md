# 45B intervention: working notes

Temporary file. It records what the 45B Design Centre has added on the `45B-design-centre` branch, and what needs a decision from 10C Research. Delete it before merging.

Last updated: 2026-12-29

## What we are trying

The site is organised by its own structure (framework, chain diagnostics). We are testing a front door organised by the visitor instead: who you are, which ecosystem, what you want to know. It works like a conversation, but it is not a chatbot. There is no AI, no server and no API key, and every answer comes from the existing dataset.

## Try it

Run `npx serve .` in the repo root and open `http://localhost:3000/ask`. Opening the file directly does not work, because browsers block the data files over `file://`.

To see one answer straight away: `/ask?t=cardano.power-quorum`.

## How it works

1. The visitor picks one of the 5 roles in `navigator.json`, then one of the 6 ecosystems, then a question.
2. The answer opens with illustrations. The original finding is collapsed underneath, word for word. The evidence code, source and snapshot date stay visible.
3. "What next?" offers the role's other questions, each with a reason to ask it. The visitor can also ask the same question about another ecosystem, or switch role, without losing the conversation.
4. The conversation is stored in the URL, so it can be shared and the Back button undoes a step. It can also be copied as notes with sources.

It covers all 20 questions in all 6 ecosystems: 120 answers.

## Files

All new. No existing file was changed, and nothing on the site links to `/ask` yet. The page is marked `noindex`.

| File | What it holds |
|---|---|
| `ask.html`, `ask.css`, `ask.js` | The page. It reuses the colours and dark mode from `styles.css` |
| `data/ask-conversation.json` | Roles, question wording and follow-ups |
| `data/ask-figures.json` | The illustrations for each answer |

Findings are read from `data/navigator.json` and are not edited.

## When the data changes

Each entry in `ask-figures.json` carries a copy of the finding it was drawn from. If the finding in `navigator.json` changes by even one character, the page drops the illustrations for that answer and shows the plain text, until the entry is updated. This stops an old chart from sitting beside new text. After a data sync, expect some answers to go back to text.

Numbers we calculated, such as "the rest" of a ring, are declared in the entry's `derived` field and shown under the full finding.

## How well the findings became charts

Our own judgement of the 120 answers:

| Rating | Answers |
|---|---|
| Good: charts carry the finding | 64 |
| Partly: a chart shows some of it, lists do the rest | 17 |
| No chart: lists, key figures or missing evidence instead | 39 |

Voting power, approval timelines and treasuries work best. Evidence gaps, rules to check and pay in mixed units do not suit charts, so they became lists. Missing evidence always appears in a dashed box.

## For 10C Research to review

**The wording.** All questions, follow-ups, chart titles, captions and lists in the two `ask-*.json` files are our plain-language draft. Please correct anything that changes your meaning.

**Numbers in the findings that we could not reconcile:**

1. **Cardano, spending limit.** One builder answer (`cardano.builder-treasury`) shows 42.6M ADA left under the 500M limit. The dataset says the limit covers epochs 613–713, so the 457.40M ADA enacted in 2026 may not all count against it. Please check this one first, because the chart may mislead.
2. **Uniswap, proposal length.** The finding says 16–23 days. The stages listed add up to 23–25.
3. **Uniswap, fee revenue.** $15.81M in 30 days is about $190M a year. The finding says $60M–$90M a year.
4. **Aave, cost coverage.** $110.7M of revenue over $77.62M of running costs is about 1.43x, not 1.53x.
5. **Aave, quorum.** The methodology finding gives 4.25%. The Level 1 quorum of 320,000 AAVE is 2% of the 16M supply.
6. **Aave, growth grants.** We assume only the $5M App M1 milestone has been paid out of $17.5M.
7. **Optimism, uncommitted OP.** The three named funds add up to about 1.43B of the 1.677B OP. What is the rest?
8. **Optimism, "SC quorum failures".** We read SC as Security Council.
9. **Source counts.** The findings say 20 sources for Arbitrum, 26 for Optimism, 31 for Polkadot and 19 for Cardano. `protocols.json` lists 25, 30, 32 and 24.

## Still to decide

- Whether role or ecosystem comes first.
- Where `/ask` belongs: as the front page, or in place of "Find What You Need by Role".
- Whether all five roles need their own treasury question. The answers overlap.
- Whether "Where can I get the data?" should be a plain link instead of a question.
- How changes on this branch get back into the 10C working source, since this repo is an export.
