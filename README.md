# NthView  -  A kaleidoscope for learning.

NthView is a collection of agent skills for learning any concept in the
format you prefer. Every concept can be seen in many dimensions — as a
quiz, a game, a short video, code graph etc — and you pick the
one that works for you.

## How it works

1. You ask to learn a concept and choose a view.
2. The agent loads that view's skill and prepares the content as data.
3. It creates a single HTML file with that view.
4. Open the HTML file and start learning.

## Views

One concept, many dimensions, one view at a time.

- **Game** (`skills/nthview-game`) — a 3D learning game on one data format,
  played in the world you choose: walk across islands, run through temple ruins
  with chasers behind, or sneak past guards seen from above. Every level is a
  short lesson the game waits on, then one of 31 activity types as a card or a
  task in the world; learning or quiz mode, a finale and a report.
  Demos: `skills/nthview-game/examples/example.html` (islands),
  `example-runner.html`, `example-stealth.html`.

- **Scenario Quiz** (`skills/nthview-scenario-quiz`) — a story-based decision
  quiz: you are given a role in a scenario, face a sequence of choices, and
  every option explains why it is right, wrong or tempting; ends with a full
  review. Demo: `skills/nthview-scenario-quiz/examples/example.html`.

- **Explorable Lab** (`skills/nthview-explorable`) — learn by tinkering: a
  guided sequence of live, slider-driven models with predict-then-observe
  prompts and eleven visualisation kinds. Demo: `skills/nthview-explorable/examples/example.html`.
- **Detective Case** (`skills/nthview-detective`) — learn by deduction: the
  concept's facts are clues, misconceptions are suspects, and you crack the
  case on an evidence board. Demo: `skills/nthview-detective/examples/example.html`.
- **Concept Map** (`skills/nthview-concept-map`) — learn by structure: tour a
  living map of the idea, then rebuild it from memory with hints and
  explanations for every slip. Demo: `skills/nthview-concept-map/examples/example.html`.

- **Zoom Map** (`skills/nthview-zoom-map`) — understand a big system or
  codebase top down: a zoomable map of pillars, concepts, mechanisms and
  files, linked to a ladder document with collapsed detail. Demo: `skills/nthview-zoom-map/examples/example.html`.

- **Courier** (`skills/nthview-courier`) — a cosy mail-carrier game on a
  tiny planet: districts are the concept's parts, residents personify its
  ideas, and every delivery is a learning errand with explained choices.
  Demo: `skills/nthview-courier/examples/example.html`.

- **Highlights** (`skills/nthview-highlights`) — a swipeable stack of
  text-only cards, in the feel of a social-media carousel, that previews
  everything a lesson or document covers, one idea per card, with a recap
  and a call to action. Every lesson opens with one. Demo:
  `skills/nthview-highlights/examples/example.html`.
- **Dataflow** (`skills/nthview-dataflow`) — an interactive explainer in the
  style of a protocol site for any flow of data or work: a hero definition,
  topics and numbered steps, a network and a sequence diagram, a message flow
  the learner plays with the exact payload annotated field by field, what
  every party holds after each message, and an optional version time machine.
  A single exchange (one handshake, one login) skips the hero and folds long
  flows into inner sequences and groups. Demos:
  `skills/nthview-dataflow/examples/example.html` and
  `skills/nthview-dataflow/examples/example-oauth-pkce.html`.
- **Mechanism** (`skills/nthview-mechanism`) — a scroll-driven story that runs a
  mechanism on one shared clock: a live 3D stage shows every counter as a pillar
  and every rule as an arc that pulses when it calculates, step cards and pinned
  chapters move the clock as you scroll, and scenarios, parameters and a "what is
  calculated now" view show how it behaves over time.
  Demo: `skills/nthview-mechanism/examples/example.html`.
- **Timeline** (`skills/nthview-timeline`) — a dated story on one vertical
  line: events, eras, lanes such as attacker and defender, cause and effect
  links and the time between events, with six kinds of question mixed in,
  each explained. Demo: `skills/nthview-timeline/examples/example.html`.
- **Compare** (`skills/nthview-compare`) — compare and contrast two to four
  similar things: a matrix that turns into cards on phones, a predict-then-reveal
  grid, "when to choose which", a recap of shared and distinctive traits, and
  five kinds of question that make you tell them apart.
  Demo: `skills/nthview-compare/examples/example.html`.
- **Code Walkthrough** (`skills/nthview-code-walkthrough`) — read real code
  line by line: focused lines, notes, subgoals and a value trace, with
  tap-the-line, predict, fill-the-blank, ordering and choice questions; the
  demo walks through Heartbleed and its fix. Demo:
  `skills/nthview-code-walkthrough/examples/example.html`.
- **Story** (`skills/nthview-story`) — a 3D animated story that plays like a
  video: cartoon characters personify the parts, props stand for the things, and
  short captioned beats, a cast card, think pauses and recaps teach the idea; no
  questions. It can be read aloud by a cast of voices (an opt-in neural voice
  runs on the device) and downloaded as an MP4. Demo:
  `skills/nthview-story/examples/example.html`.
- **Film** (`skills/nthview-film`) — a narrated technical documentary that plays
  like a video: glowing line diagrams of a real system drawn by one particle
  cloud, code panels with the discussed lines lit, a layer breadcrumb, subtitles,
  a generated score, chapters and a scrubber; every time derives from the
  narration. Built with `--voice`, the file carries its own Kokoro narration
  and plays it offline; MP4 download; the demo follows one request through
  nginx and Tomcat. Demo:
  `skills/nthview-film/examples/example.html`.
- **System Evolution** (`skills/nthview-system-evolution`) — an isometric system
  that changes shape step by step under pressure, with packets on the links, a
  live metric strip, problem, technique and trade-off steps and a recap that adds
  up; the demo defends a login against credential stuffing. Demo:
  `skills/nthview-system-evolution/examples/example.html`.
- **Splainer** (`skills/nthview-splainer`) — a calm explainer page read top to
  bottom, where every hard idea gets the right visual: flow, sequence, layer,
  matrix, graph, tree, timeline and code diagrams laid out from plain specs,
  stories that walk a diagram step by step, charts, tiles and tables; no
  questions. Demo: `skills/nthview-splainer/examples/example.html`.

Open `index.html` for the gallery of all views, or visit the hosted copy at
https://patrickp1702.github.io/NthView/ (served by GitHub Pages straight from
the `main` branch; every demo, doc and lesson there is the same file that is
in the repository).

## Install as a Claude Code plugin

```
/plugin marketplace add patrickp1702/NthView
/plugin install nthview@nthview-marketplace
```

Then ask Claude to explain or teach anything: the `nthview` skill picks the
view (or asks), or call a view directly, for example `/nthview:nthview-game`.
To try a local checkout without publishing: `claude --plugin-dir /path/to/NthView`.
Node (or Bun or Deno) is recommended: the skills use it to validate data and
assemble files. Without any of them the skills do that work by hand, which is
slower and may slip, but the output still checks itself when opened.

## Using with other agents

The `skills/` folders follow the open Agent Skills format, so any agent that
reads `SKILL.md` skills (Codex CLI, Cursor, GitHub Copilot, Gemini CLI and
others) can use them. The `.claude-plugin/` manifests are for Claude Code only
and are ignored elsewhere.

1. Clone this repository and keep it whole: the skills call the build tools
   in the root `scripts/` folder as `${CLAUDE_SKILL_DIR}/../../scripts/`.
2. Symlink (or copy) the folders under `skills/` into your agent's skills
   directory, for example `~/.codex/skills/`, `.cursor/skills/`,
   `.github/skills/` or `.agents/skills/`. Symlinks keep the path to
   `scripts/` intact; a copied view folder still works but loses the
   assembler and the lesson builder, and the agent builds by hand instead.
3. `${CLAUDE_SKILL_DIR}` in the commands means "the folder holding this
   SKILL.md". Claude Code fills it in; other agents replace it with that path,
   which every skill says in its own text.
