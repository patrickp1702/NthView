---
name: nthview
description: Entry point for NthView. Turns any concept, paper, article or document into one learning view (a single HTML document) or a multi-chapter lesson that mixes views, recommending the view that suits each use case and handing the work to the nthview-<view> skills. Use when the user wants to learn, understand or teach something with NthView, asks for a lesson, course, series or chapters, or has not said which view they want.
---

# NthView — the parent skill

## Overview
NthView has several views, each a separate skill that turns content into one
standalone HTML file. This skill is the front door: it works out whether the
user wants one document or a lesson of several chapters, recommends the view
that fits each piece of content, asks at most two questions, and then follows
the chosen view skills to build the files. The detailed instructions for each
view live in that view's own `SKILL.md`; this file only carries the knowledge
needed to choose well and to assemble a lesson.

## When to use
- The user asks to learn, understand, explain or teach a topic, paper or
  document and has not named a view
- The user asks for a lesson, course, series, chapters or "a full treatment"
- The user names a view but the content plainly suits another, so a
  recommendation is worth one sentence before proceeding

Do not use when:
- The user names a view and just wants that one document: load that view's
  skill directly

## Procedure

### 1. Understand the content
Read what the user wants to learn. Note its size (one idea or many), its
shape (facts, a process, a system of causes, judgement calls, numbers that
compare), and the audience (child, layperson, practitioner).

### 2. Prepare the JSON
First settle the format, then the view. Ask only what the user has not said.
- **Document or lesson?** One idea, or the user said "a doc" or "a page": one
  document. Several ideas that build on each other, or the user said lesson,
  course, chapters: a lesson of 3–10 chapters.
- **Which view?** Recommend from the table below and say why in one line.
  For a lesson, also ask: the same view for every chapter, or the best view
  per chapter (recommended). Offer the recommended plan as a list of chapter
  titles with a view each, and let the user adjust.
- Then follow the chosen view's `SKILL.md` for each document or chapter:
  it defines the JSON format, validation and content guidance. One chapter
  is exactly one view; a second angle on the same idea is another chapter.

### 3. Validate
Each view's validator checks its own JSON:

    node ${CLAUDE_SKILL_DIR}/../<view>/scripts/validate.js <path-to-json>

For a lesson, also keep `lesson.json` valid (see `references/lesson-format.md`).

Without `node`, try `bun` or `deno run -A`. With no JavaScript runtime at
all, each view's `SKILL.md` says how to check the JSON by hand against its
`references/schema.md`; the lesson manifest is checked against the table in
`references/lesson-format.md`.

### 4. Build the HTML file
- **Document:** build with the view's tool, JSON next to HTML:

      node ${CLAUDE_SKILL_DIR}/../../scripts/build-html.js ${CLAUDE_SKILL_DIR}/../<view> <out-dir>/<slug>.json <out-dir>/<slug>.html

  `<out-dir>` is `docs/` inside the NthView repository. Anywhere else it is
  the current folder or where the user asks; never a `docs/` folder created
  for the purpose, since the project may keep its own documentation there.

- **Lesson:** create `lessons/<lesson-slug>/lesson.json` (inside the NthView
  repository; elsewhere `<lesson-slug>/lesson.json` in the current folder) and one
  `chapters/NN-<slug>.json` per chapter, then build everything, including the
  contents page, the previous/next bar on every chapter, and the one-file
  lesson `<lesson-slug>-lesson.html` that holds every chapter in one page:

      node ${CLAUDE_SKILL_DIR}/../../scripts/build-lesson.js <path-to-lesson-folder>

Inside this repository both also register the result in the gallery
(`index.html`). Used as an installed plugin from another project, the files
are simply written where you point them; there is no gallery to update and
the lesson tool skips that step on its own.
`${CLAUDE_SKILL_DIR}` is the folder of the skill being followed; Claude Code
fills it in, other agents replace it with that path.

With no JavaScript runtime, build a document by hand as its view's
`SKILL.md` step 4 describes. For a lesson, read `scripts/build-lesson.js`
and reproduce exactly what it writes: each chapter page assembled as
`build-html.js` does, the lesson bar block from `lessonBar()` appended
verbatim with that chapter's links filled in, and the contents page. Tell
the user it was built by hand; a script run is faster and surer.

### 5. Deliver
Hand over the file (or the lesson's `index.html`) and say which views were
used. For a lesson, also name `<lesson-slug>-lesson.html`: the same lesson as
one file to share or open on its own. Build only what was asked for.

## Content guidance

### Which view for which use case
Minimal guidance only; each view's `SKILL.md` has the detail.

| Use case | Prefer | Also works |
| :- | :- | :- |
| A system of causes and effects, "how it all fits together" | Concept Map | Explorable Lab |
| Something with numbers or a model worth playing with | Explorable Lab | Game |
| Judgement calls, rules, ethics, "what would you do" | Scenario Quiz | Detective Case |
| A puzzle with misconceptions to rule out, a story with a reveal | Detective Case | Scenario Quiz |
| A paper or article with 5–7 separable findings | Game | Concept Map |
| Practise as a game: walk the islands (the default; beginners, children), run (fast recall, phones) or sneak past guards (a mission); ask which only if the user said "game" without one | Game | Detective Case |
| Consolidating several ideas at the end of a lesson | Game | Scenario Quiz |
| An overview before diving in, or a recap after | Concept Map | Explorable Lab |
| A big system or codebase to understand top down, down to its files | Zoom Map | Concept Map |
| Roles and parts that can be personified; relaxed, exploratory learning | Courier | Game |
| A preview of what a lesson or document covers, one idea per card | Highlights | Concept Map |
| A protocol, handshake, workflow or any exchange between parties, step by step | Dataflow (a single exchange) | Concept Map |
| A whole protocol, API or process explained topic by topic with real payloads, diagrams and version history | Dataflow | Zoom Map |
| Rules that change quantities over time (rate limits, lockouts, decay, queues, budgets), watched tick by tick across scenarios | Mechanism | Explorable Lab |
| A dated story (an incident, a history, a discovery) where order, timing and cause and effect matter | Timeline | Detective Case |
| Two to four similar things to tell apart, "X vs Y", "which should I use when" | Compare | Concept Map |
| A function, snippet, bug or fix to read line by line, with tracing and code questions | Code Walkthrough | Zoom Map |
| Watch it explained like a short animated video, with parts personified as cartoon characters; no questions | Story | Courier |
| Watch how a real system or flow works (a request, job or deploy followed through actual code and infrastructure) as a narrated documentary with literal diagrams and code panels; no questions | Film | Dataflow |
| A topic that needs several kinds of picture on one page read top to bottom (diagrams, step-by-step stories, charts, tables); no questions | Splainer | Zoom Map |
| A system that changes shape step by step under pressure (scaling, defences, a ward or supply chain), with live numbers for every change and its cost; components and metrics, not message payloads (Dataflow) or tick-by-tick rules (Mechanism) | System Evolution | Dataflow |

Skill names: `nthview-concept-map`, `nthview-explorable`,
`nthview-scenario-quiz`, `nthview-detective`, `nthview-game`,
`nthview-zoom-map`, `nthview-courier`, `nthview-highlights`,
`nthview-dataflow`,
`nthview-mechanism`, `nthview-timeline`, `nthview-compare`,
`nthview-code-walkthrough`, `nthview-story`, `nthview-system-evolution`,
`nthview-film`, `nthview-splainer`.

Views that have a `strictMode` (Game) keep it off by default; turn it
on only when the user says quiz, test, exam, evaluate or grade.

### Shaping a lesson
- Chapter `00-highlights` first, always: a `nthview-highlights` deck that
  previews every chapter in one card each, with a hook, a recap and a cta.
- Then 5–7 chapters, each with one objective, one view and a `role` (see the
  role table and the four templates in `references/lesson-format.md`):
  structure, demonstrate, apply, confront, consolidate or assess.
- Fill the metadata: `level`, `domain`, 3–6 `tags` (reuse existing ones),
  `objectives` with verbs, `prerequisites`, a 5–15 term `glossary`, `created`
  and `updated` dates, `minutes` per chapter.
- Reuse the same cast, setting or example across chapters when the views
  allow it; the lesson reads as one story.
- Where one idea benefits from a second view, give the chapter `angles`
  pointing to it ("Prefer to see how the parts connect?"). A second angle
  not every learner needs becomes an `extra` chapter off the main path,
  placed right after the chapter that points to it.
- Chapter files are numbered `00-`, `01-`, `02-`, … so the order is visible on disk.

## Common mistakes
- Asking more than two questions → decide the rest yourself and state it.
- Two views in one chapter → split into two chapters.
- A lesson without `00-highlights`, tags, dates or objectives → the builder
  rejects it; fill the metadata, it is what makes the lesson findable.
- Building a lesson when the user asked for a doc, or the reverse.
- Writing chapter JSON without reading that view's `SKILL.md` → the
  validator will reject it; read the skill first.
- Forgetting to run the build tool → the gallery and the lesson bar come
  from it, not from hand-written HTML.

## Files
- `references/lesson-format.md` — the `lesson.json` format, folder layout and build commands
- `../nthview-concept-map/SKILL.md`, `../nthview-explorable/SKILL.md`, `../nthview-scenario-quiz/SKILL.md`, `../nthview-detective/SKILL.md`, `../nthview-game/SKILL.md`, `../nthview-zoom-map/SKILL.md`, `../nthview-courier/SKILL.md`, `../nthview-highlights/SKILL.md`, `../nthview-dataflow/SKILL.md`, `../nthview-mechanism/SKILL.md`, `../nthview-timeline/SKILL.md`, `../nthview-compare/SKILL.md`, `../nthview-code-walkthrough/SKILL.md`, `../nthview-story/SKILL.md`, `../nthview-system-evolution/SKILL.md`, `../nthview-film/SKILL.md`, `../nthview-splainer/SKILL.md` — the view skills this one hands off to
