---
name: nthview-splainer
description: Produces a calm, document-style explainer page the learner reads top to bottom, where every hard idea gets the right visual: flow, sequence, layer, dependency-matrix, neighbourhood-graph, zoomable-tree, timeline and code diagrams laid out from plain specs, stories that walk a diagram step by step, bar, line and donut charts, stat tiles, comparison tables, and copy blocks, alternatives, a glossary and quoted sources, with a contents rail and reading progress. Use when the user asks for an explainer, a "splainer", a visual explanation, an illustrated write-up or deep dive, "explain it with diagrams", "show me how X works on one page", or a document with many kinds of visuals; not for practice or testing (no questions), a model to play with (use nthview-explorable), or a single specialised picture such as one protocol exchange, one timeline, one comparison or one code walkthrough, which have their own views.
---

# NthView — Splainer

## Overview
The learner gets one page to read from top to bottom: a title, the ten-second point ("In short"), then numbered sections of short prose with visuals set into it. Diagrams answer hover and keyboard focus by lighting a part and its links, stories step through a diagram with Next or the arrow keys, charts show values on hover, and a contents rail shows which sections are read. It helps because each idea is shown in the form that fits it, and the reader sets the pace.

## When to use
- A topic that needs several different pictures: how the parts connect, what happens in order, where the time or the bulk goes, how two things differ.
- An explanation the learner reads, not a task the learner does: a mechanism, an architecture, a design, a change and its reasons.
- Content with real structure to draw: parts and links, messages, layers, a hierarchy, a listing of code, durations, a few numbers.
- A second angle on a lesson chapter that another view teaches by play or by questions.

Do not use when:
- The learner must practise or be tested → `nthview-scenario-quiz`, `nthview-game`, `nthview-detective`. This view has no questions.
- The topic has a model to play with (sliders, "what happens if") → `nthview-explorable`; rules that change quantities tick by tick → `nthview-mechanism`.
- It is one exchange or protocol with payloads, message by message → `nthview-dataflow`.
- It is a dated story where order and cause matter, with questions → `nthview-timeline`.
- It is two to four things to tell apart, with practice → `nthview-compare`.
- It is one function or snippet to read line by line, with tracing and questions → `nthview-code-walkthrough`.
- It is a whole codebase or system to explore top down, to its files → `nthview-zoom-map`; a web of concepts to rebuild from memory → `nthview-concept-map`.
- It is a preview of a lesson, one idea for each card → `nthview-highlights`.
- The content is plain text with nothing to draw: write prose.

## Procedure

### 1. Understand the content
Find the ten-second point first: one or two sentences that a reader can keep. Then list the questions a reader will ask, in order; each one becomes a section. For each question, name the shape of its answer, because the shape picks the block:

| Shape of the content | Block |
| :- | :- |
| Steps in order, with decisions; parts of a system and their links | `diagram` `flow` (lanes for each owner or system) |
| Messages between actors over time | `diagram` `sequence` |
| Layers, and which layer uses which | `diagram` `layers` |
| Is it layered, where are the cycles (many parts) | `diagram` `matrix` |
| What clusters with what, no up or down | `diagram` `graph` |
| Where the bulk of a hierarchy is | `diagram` `tree` |
| Where the time goes, what overlaps | `diagram` `timeline` |
| What a change adds, removes, changes | `diagram` `flow` with `change` on nodes |
| A flow of 5 or more boxes the reader must follow in order | `story` (any diagram plus `steps` or `levels`) |
| How a function works, line by line | `story` `code` with `lines` |
| Amounts compared across categories | `chart` `bar` (`stacked` for parts of each total) |
| A value over an ordered range | `chart` `line` (`area` for one series) |
| Parts of one whole, 2 to 6 | `chart` `donut` |
| A few headline numbers | `stats` |
| Several items on the same criteria | `table` |
| Many small facts on one topic | `grid` |
| Two states of one thing | `beforeAfter` |
| A command, a config file, a URL | `copy` |
| Two ways to do one thing | `alts` |
| Detail only some readers need | `details` |

Collect the passages the explanation depends on, word for word, with their URLs, and the terms a reader may not know.

### 2. Prepare the JSON
Follow `references/schema.md` exactly. Set `"schemaVersion": 1`.
Open `references/complete-example.md` only when a table leaves the shape of
something unclear; it is long. Never open `assets/view.js` or
`scripts/validate.js`: the tools run and copy them, and everything the JSON
needs is in this file and `references/schema.md`.

- Give meaning, never coordinates. A diagram is its parts (`nodes`), its links (`edges`) and a `title`; the renderer places every box and routes every line.
- Ids are lowercase kebab-case and unique in their diagram. Links and steps name parts by id.
- Tones carry one meaning each on the whole page: `info` is where the reader is or what to act on, `ok` is safe or cheap, `warn` needs attention, `bad` is a blocker or a failure, `gone` is removed. Most parts have no tone. Name each tone you use in the diagram's `legend`.
- A number needs a home: give a chart or `stats` block a `source`, or set `"illustrative": true`. Put "illustrative" in the `title` of a timeline or tree whose numbers are made up.
- End a visual with a `takeaway`: one sentence that says what the reader must see in it.
- The page loads its two fonts (IBM Plex Sans, IBM Plex Mono) from Google Fonts, so the file needs internet access for them; without it the page falls back to system fonts and nothing else changes. No other library is used.

### 3. Validate
Write the JSON to a file and run:

    node ${CLAUDE_SKILL_DIR}/scripts/validate.js <path-to-json>

Fix every error and re-run until it prints `valid`. Address warnings where
reasonable.

A JavaScript runtime is expected: with one, checking and building the file
cost no tokens. If `node` is not installed, try `bun` or `deno run -A` with
the same script; both run it unchanged. If no JavaScript runtime exists, tell
the user that installing Node makes this much cheaper, then do the
validator's job yourself: check the JSON against every table, cross-field
rule and warning in `references/schema.md`, which is exactly what
`scripts/validate.js` implements, and fix what you find. Say that the check
was done by hand; the file also validates itself when opened and shows an
error panel if anything was missed.

### 4. Build the HTML file
Produce one standalone file using the template in AGENTS.md §6:
- the JSON in `<script type="application/json" id="nthview-data">`, with
  every `<` in the serialised JSON replaced by `<`,
- the full contents of `scripts/validate.js`, then `assets/view.js`, inlined,
- the bootstrap script that calls `NthView.build(document.getElementById("app"), data)`.
Name the file `<concept-slug>-splainer.html`.

The repo tool does all of this:

    node ${CLAUDE_SKILL_DIR}/../../scripts/build-html.js ${CLAUDE_SKILL_DIR} <path-to-json> <concept-slug>-splainer.html

Where the files go: inside the NthView repository, `docs/` for a document
(JSON next to HTML) and `lessons/<lesson>/chapters/` for a lesson chapter built
by `scripts/build-lesson.js`. Anywhere else, such as a project using NthView
as a plugin, write to the current folder or where the user asks; do not create
or reuse a `docs/` folder there, it may hold the project's own documentation.
Never write inside `skills/`.

Build by hand only when no JavaScript runtime is available: it means
writing out the whole renderer (about 165 KB, up to about 45,000 tokens) and is
easy to get wrong, so tell the user the cost first. The tool does nothing
beyond that template, so the result is identical.

### 5. Deliver
Hand the user the single file. Build no other view unless asked.

## Content guidance
**The page.** 3 to 8 sections; a short topic has few. Only the title and "In short" are fixed; every other block must earn its place. No closing summary: "In short" is the summary. Put the core visual early: how the parts connect, the steps in order, or before and after. End with a `glossary` for terms a reader may not know and `sources` for the passages the page depends on, quoted word for word with a link and one note on why each matters. Do not coin a definition the source does not hold.

**Diagrams.** One diagram, one question; two questions are two diagrams. Label every box in 1 to 6 words and put detail in `note`, a step or the takeaway. Use at most 3 or 4 tones, and never colour alone: the label, the glyph (`kind`) or the line style says it too. More than 20 boxes or 16 messages is too many: split it, or make it a story with levels. Set `wide` on a diagram with many boxes in a row.

**Stories.** Use a story when the reader must follow 5 or more boxes in order. A step has a `title` (its point in plain words), `what` (what happens) and `why` (why it matters). List each step's main part first in `focus`, so a level switch keeps the place. `simple` is 3 to 5 steps that each light a group; `detailed` is one step for each box. `stepper: "list"` suits a tall, narrow diagram; the default `caption` suits a wide one.

**Charts and numbers.** Give a line chart's `x` as numbers when the points are amounts or times (`[50, 100, 200, 400]`), so the gaps are true to scale; use strings only for names. Pick the form from the job: bars compare amounts, a line shows change along an order, a donut shows parts of one whole, tiles show a few headline numbers. One measure for each chart; two measures are two charts. At most 6 series or slices; fold the rest into "Other". Keep series in a stable order, since the order sets the colours. Never invent numbers and present them as measured.

**Writing.** Write for a reader whose first language may not be English:
- Explanations: at most 25 words in a sentence; instructions: at most 20. At most 6 sentences in a paragraph, one topic each.
- Main point first. Conditions first: "If the pool is empty, the thread waits."
- Active voice and simple tenses. No "-ing" forms outside technical names, no perfect tenses, no phrasal verb where one verb exists.
- One word for one thing on the whole page; no synonyms for variety. Define a technical term the first time.
- Simple words: "use", "start", "stop", "about", "before", "make sure".
- Mono (backticks) for machine text only: paths, ids, commands, values.

Generalise or anonymise names of real people, employers and internal systems before they enter the page; use `example.com` hosts in samples.

## Common mistakes
- Coordinates, sizes or colours in the data → give parts, links and tones; the renderer lays everything out.
- A visual for decoration → every diagram or chart answers one question a reader has; cut the rest.
- A wall of prose between visuals → short paragraphs and lists; move optional depth into `details`.
- Long sentences in boxes → 1 to 6 words in `label`, the rest in `note` or a step.
- A story whose steps have no `focus` (or `lines`) → the diagram does not move; name the parts each step lights.
- `steps` on a block of type `diagram` → the validator refuses it; the block type is `story`.
- Numbers with no `source` and no `illustrative: true` → the validator warns; say where they come from.
- Tones used as decoration, or one tone with two meanings → one hue, one meaning, named in the legend.
- A `#link` to a section id that does not exist, or a link that is not `https:`, `http:` or `mailto:` → the validator refuses it.
- Questions, scores or tasks for the learner → this view has none; choose a practice view.
- Two views in one file → one view at a time; offer the other view as a separate file.

## Files
- `references/schema.md` — the JSON format (single source of truth)
- `references/complete-example.md` — a complete valid example; open only when needed
- `scripts/validate.js` — `NthView.validate(data)`, Node CLI and browser; run it, never read it
- `assets/view.js` — `NthView.build(container, data)`; the build tool copies it, never read it
- `examples/example.html` — a working standalone sample
