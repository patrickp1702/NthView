---
name: nthview-film
description: Turns a real system or flow (how a request, job, deploy or message travels through code and infrastructure) into a short narrated documentary that plays in the browser like a video, with glowing line diagrams of the actual components, code panels with highlighted lines, a layer breadcrumb, subtitles, a generated score, read-aloud narration, chapters, a scrubber and MP4 export. Use when the user asks for a film, a documentary, a narrated walkthrough, an explainer video of a system, "how does X work in this repo", "follow a request through the stack", or an architecture tour to watch; not for metaphor or characters (use nthview-story), a message-by-message table to step through (use nthview-dataflow), or practice and testing.
---

# NthView — Film

## Overview
The learner presses Play and watches a three to five minute film: thin
glowing diagrams of the system's real parts drawn by one cloud of particles
that re-forms from shot to shot, a calm voice, one subtitle at a time, real
code on the left with the lines under discussion lit, and a breadcrumb that
always answers "where are we now?". It follows one concrete thing through
the system from start to end, so the parts are met in the order they act.

## When to use
- Explaining how a system, pipeline or request path works in a specific
  codebase or infrastructure, to someone who will watch rather than click
- Onboarding: the tour of an architecture, a deploy, a job's life, an
  incident's path
- Comparing two systems by sending the same thing through both
- Content with real names, real config and a clear order of events

Do not use when:
- The idea needs a metaphor, characters or a plot: use `nthview-story`
- The learner should step through exact messages and payloads at their own
  pace: use `nthview-dataflow`
- The content is a list of facts with no path through it: use
  `nthview-highlights` or `nthview-concept-map`
- The goal is practice or testing: a film asks no questions

## Procedure

### 1. Understand the content
Research first, then write. Read the real code and configuration before
writing a word of narration: every claim on screen must trace to a file you
opened. Keep a list as you go, `claim -> file:line`, and hand it over at the
end. Use the real names from the source (classes, services, config keys,
ports). If something is unclear, ask or leave it out; never guess. When the
source is a topic rather than a repository, the same holds for the documents
you were given.

Find the one concrete thing to follow (a request, a job, a deploy, a
message) and the layers it crosses, in order. Those layers become the
`components` and the `breadcrumb`. Name the audience and the length, three
to five minutes.

Then write the chapter outline and the full narration script, and show both
to the user for approval before building anything. One idea per shot; each
chapter answers "where are we now?".

### 2. Prepare the JSON
Follow `references/schema.md` exactly. Set `"schemaVersion": 1`.
Open `references/complete-example.md` only when a table leaves the shape of
something unclear; it is long. Never open `assets/view.js` or
`scripts/validate.js`: the tools run and copy them, and everything the JSON
needs is in this file and `references/schema.md`.

You write meaning, never coordinates or timestamps:
- `components`: one per layer or part, each with one colour it keeps in
  every scene. `red` is for failure only.
- `scenes`: the diagrams. Pick the `layout` that matches the idea: `lanes`
  for a path left to right, `stack` for layers top to bottom, `columns` for
  side-by-side groups (and the closing "where each thing sits" shot),
  `ring` for one thing with several around it, `text` to spell the thing
  being followed, `cloud` behind a wide table. Put parts inside others with
  `in`; give a part a `shape` when it is a loop, a pool, a store or filters.
- `panels`: real snippets, 6 to 14 lines, at most 72 characters a line,
  copied from the file. Mark a shortened one `simplified`.
- `chapters` and `shots`: a shot shows one scene, and optionally one panel;
  its `lines` are the narration. A line may `light` up to four parts,
  highlight `code` lines of the panel, move a `packet` along parts and set
  the `crumb`. Do all of these on the line that speaks about them, so the
  code and the diagram light at the same moment.
- To show the same diagram in another state (under load, blocked), add a
  shot with `set` rather than a second scene.
- `say` only where the voice would misread the text (`nginx` -> "engine X",
  `kubectl`, acronyms). Leave `seconds` out unless a line must hold.
- End with `closing`: one or two lines that sum the film up.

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
  every `<` in the serialised JSON replaced by `\u003c`,
- the full contents of `scripts/validate.js`, then `assets/view.js`, inlined,
- the bootstrap script that calls `NthView.build(document.getElementById("app"), data)`.
Name the file `<concept-slug>-film.html`.

    node ${CLAUDE_SKILL_DIR}/../../scripts/build-html.js ${CLAUDE_SKILL_DIR} <path-to-json> <concept-slug>-film.html --voice

`--voice` speaks every line once, now, with Kokoro (voice `af_heart`) and
puts the clips inside the file (AGENTS.md §6.1). Build with it whenever you
can: the film then has one voice for every viewer, offline, each line lasts
exactly as long as it is spoken, speed changes keep the pitch, and the MP4
carries the narration. It needs `ffmpeg` and, the first time, a download of
kokoro-js and its 90 MB model into `~/.cache/nthview-voice`; a 5 minute
film takes about 3 minutes to speak and adds about 2 MB. Lines already
spoken are cached, so a rebuild after an edit speaks only the changed
lines. Without `--voice` the film still plays, with the device's own
voice; say so when you hand it over.

The file loads three.js r128 from cdnjs.cloudflare.com and three fonts from
Google Fonts, so it needs internet access when it opens. Two more libraries
load only if the learner asks: mp4-muxer (jsdelivr) for the MP4 download,
and, only in a file built without `--voice`, kokoro-js (jsdelivr) with its
voice model from huggingface.co, about 98 MB once, for a natural voice in
the browser.

Where the files go: inside the NthView repository, `docs/` for a document
(JSON next to HTML) and `lessons/<lesson>/chapters/` for a lesson chapter built
by `scripts/build-lesson.js`. Anywhere else, such as a project using NthView
as a plugin, write to the current folder or where the user asks; do not create
or reuse a `docs/` folder there, it may hold the project's own documentation.
Never write inside `skills/`.

Build by hand only when no JavaScript runtime is available: it means
writing out the whole renderer (about 130 KB, roughly 40,000 tokens) and is
easy to get wrong, so tell the user the cost first. The tool does nothing
beyond that template, so the result is identical.

### 5. Deliver
Check before handing over, when a browser can be driven: open the file with
`?freeze=1&t=<seconds>` added to its address to get one exact still frame,
and look at one frame per chapter. Fix a diagram too crowded to read, a
label over the panel or the subtitle, a snippet that overflows its panel.
Chapter start times, for the stills and for the hand-over:

    node -e "const v=require(process.argv[1]);v.validate.timeline(require(require('path').resolve(process.argv[2]))).chapters.forEach(c=>console.log(Math.round(c.t0)+' s  '+c.title))" ${CLAUDE_SKILL_DIR}/scripts/validate.js <path-to-json>

Hand the user the single file, with: the chapter list with timestamps, the
`claim -> file:line` list, and the things you were unsure about. Say plainly
what you did not check; you cannot hear the voice or the music (the build
line reports the track's loudness and peak, which you can quote). Build no
other view unless asked.

## Content guidance
- **Tone.** A quiet technical documentary: calm, clear, not flashy. Dry,
  plain narration; at most one or two light jokes in the whole film.
- **Narration.** One sentence per line, under about 100 characters, spoken
  in four to five seconds. 35 to 60 lines make three to five minutes.
- **One idea per shot**, two to six lines. A new idea is a new shot.
- **Follow one thing** from start to end; do not tour the parts in
  alphabetical or file order.
- **Colour is identity.** One colour per component, the same in every
  scene; components that belong together may share one.
- **Diagrams stay small.** Four to ten parts a scene; split a bigger one.
  Labels are the real names, short enough to read at a glance.
- **Code is real.** Six to fourteen lines from the actual file, the lines
  discussed highlighted while they are discussed. Never invent a snippet.
- **Close the loop.** The last chapter lines every layer up side by side
  (`columns`), then ends on the thing that was followed, arriving.
- **Chapters.** Five to nine, each two to five words, so the top-right
  corner and the scrubber marks read as a table of contents.

## Common mistakes
- Narration written from memory of how such systems usually work → open the files; keep the `claim -> file:line` list; drop what you cannot trace
- Building visuals before the script is approved → show the outline and the narration first
- A line that mentions a part without lighting it → add `light` (and `code` when a panel is up) on that same line
- A new scene for every state of one diagram → one scene, several shots with `set`
- Panels wider than 72 characters or longer than 14 lines → trim to the lines discussed and set `simplified`
- A different colour for the same component in another scene → colours come from `components`, so reuse the component
- Chapters that list parts instead of following the request → reorder along the path the thing travels
- Timing forced with `seconds` everywhere → leave it out; the length follows the words
- `say` that changes the meaning → it only fixes pronunciation; the subtitle still shows `text`
- Editing a line after building with `--voice` and not rebuilding → the file notices its voice no longer matches and falls back to the device voice; rebuild with `--voice`

## Files
- `references/schema.md` — the JSON format (single source of truth)
- `references/complete-example.md` — a complete valid example; open only when needed
- `scripts/validate.js` — `NthView.validate(data)`, Node CLI and browser; run it, never read it
- `assets/view.js` — `NthView.build(container, data)`; the build tool copies it, never read it
- `examples/example.html` — a working standalone sample
