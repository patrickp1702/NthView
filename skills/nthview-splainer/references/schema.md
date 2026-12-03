# Splainer data schema — schemaVersion 1

## Overview
The data describes one explainer page: a title, the ten-second point, and ordered sections, each a list of typed blocks (prose, diagrams, stories, charts and supporting blocks). The author gives meaning only (parts, links, steps, numbers); the renderer computes every position, size and colour.

## Root object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `schemaVersion` | integer | yes | must be `1` | Format version |
| `title` | string | yes | 1–120 chars | Shown as the page heading: what the page explains |
| `subtitle` | string | no | 1–200 chars | One small line under the title: the kind of page, the source, its status |
| `inShort` | string | yes | 1–400 chars, inline mark-up | The ten-second point, one or two sentences |
| `sections` | array of Section | yes | 1–30 items | The page, in reading order |

## Section object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `id` | string | yes | kebab-case id, unique on the page | Target of `#id` links and key of the reading progress |
| `title` | string | yes | 1–80 chars | Heading. No number: the page numbers sections 01, 02, … |
| `lede` | string | no | 1–240 chars, inline mark-up | One line: why this section is here |
| `blocks` | array of Block | yes | 1–20 items | The content, in order |

## Block object

Every block has `type`; the other fields depend on it.

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `type` | string | yes | `prose`, `diagram`, `story`, `chart`, `stats`, `table`, `grid`, `beforeAfter`, `copy`, `alts`, `details`, `takeaway`, `glossary`, `sources` | Which block this is |

| `type` | Fields | Shows |
| :- | :- | :- |
| `prose` | `text` (block mark-up, 1–4000 chars, required) | Paragraphs, lists, quotes, small headings, code |
| `takeaway` | `text` (inline mark-up, 1–400 chars, required) | One sentence to keep, set apart |
| `diagram` | Diagram fields, below | A diagram laid out from its parts |
| `story` | Diagram fields plus Story fields, below | A diagram the reader walks step by step |
| `chart` | Chart fields, below | A bar, line or donut chart |
| `stats` | Stats fields, below | A row of number tiles |
| `table` | Table fields, below | A comparison table |
| `grid` | Grid fields, below | Lettered cells, one fact each |
| `beforeAfter` | BeforeAfter fields, below | Two panels side by side |
| `copy` | `text` (1–4000 chars, required), `label` (1–60 chars, optional) | A block of machine text with a Copy button |
| `alts` | `items` (2–4 Alt, required), `cols` (boolean, optional: side by side) | Alternatives, one card each |
| `details` | `summary` (1–100 chars, required), `hint` (1–60 chars, optional), `text` (block mark-up, 1–3000 chars, required) | Detail that stays closed until opened |
| `glossary` | `terms` (1–30 Term, required) | Terms the page uses |
| `sources` | `items` (1–12 Source, required) | Passages quoted from the sources |

## Mark-up in text fields

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| inline mark-up | string | n/a | `` `code` ``, `**bold**`, `*emphasis*`, `[text](href)` | `href` is `https:`, `http:`, `mailto:` or `#section-id`. Anything else in the text shows as written; HTML is never interpreted |
| block mark-up | string | n/a | inline mark-up plus: a blank line between paragraphs, `- ` lists, `1. ` lists, `> ` quotes, `### ` small headings, fenced code (three backticks and a language) | Used by `prose`, `details`, `alts`, a step's `body`, a graph group's `info` |

## Diagram fields (blocks of type `diagram` and `story`)

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `diagram` | string | yes | `flow`, `sequence`, `layers`, `matrix`, `graph`, `tree`, `code`, `timeline` | The kind of diagram |
| `title` | string | yes | 1–120 chars | What the diagram shows; also its accessible name |
| `wide` | boolean | no | | Let the card grow wider than the text column |
| `takeaway` | string | no | 1–300 chars, inline mark-up | One sentence under the diagram |
| `legend` | array of Legend | no | 1–8 items | One entry for each colour, line style or glyph used |
| `direction` | string | no | flow only: `right` or `down` | Left out: `right`, or `down` when that fits the room better |
| `lanes` | array of Lane | flow: no; sequence: yes | flow 1–6, sequence 2–8 | Bands in a flow; the participants of a sequence |
| `nodes` | array of Node | flow, layers, matrix, graph: yes | flow 1–30, layers 1–20, matrix 2–60, graph 2–40 | The parts |
| `edges` | array of Edge | matrix, graph: yes; flow, layers: no | matrix 1–400, graph 1–120, flow and layers 0–400 | Links between nodes. In a matrix, `from` uses `to` |
| `messages` | array of Message | sequence: yes | 1–24 items | Messages between lanes, in time order |
| `layers` | array of Lane | layers: yes | 1–5 items | The plates, top plate first |
| `order` | string | no | matrix only: `auto`, `group`, `input` | Row order: by dependency (default), by group, or as written |
| `groups` | array of Group | no | matrix and graph, 1–12 items | Names and notes for the values used in `nodes[].group` |
| `live` | boolean | no | graph only, default `true` | `false` draws a still picture |
| `root` | TreeNode | tree: yes | at most 300 nodes, 6 levels below the root | The hierarchy |
| `unit` | string | no | tree and timeline, 1–12 chars | Unit of `size`, or of time (`ms`, `s`) |
| `code` | Code | code: yes | | The listing |
| `spans` | array of Span | timeline: yes | 1–40 items | Things that take time |
| `marks` | array of Mark | no | timeline only, 1–8 items | Moments, drawn as lines across the rows |

## Lane object (flow `lanes`, sequence `lanes`, layers `layers`)

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `id` | string | yes | kebab-case id, unique in the diagram | Used by `nodes[].lane`, `nodes[].layer`, `messages[].from`/`to`, `focus` |
| `label` | string | yes | 1–40 chars | Shown name |
| `tone` | string | no | sequence only: `info`, `ok`, `warn`, `bad`, `gone` | Colour with a meaning |
| `note` | string | no | sequence only, 1–240 chars | Shown when the lane is hovered or focused |

## Node object (flow, layers, matrix, graph)

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `id` | string | yes | kebab-case id, unique in the diagram | Used by edges and `focus` |
| `label` | string | yes | flow 1–60 chars, layers 1–30, matrix and graph 1–40 | 1 to 6 words |
| `sub` | string | no | 1–40 chars (layers 1–30) | One mono line under the label: a path, a command, a count |
| `note` | string | no | 1–240 chars | One line of detail, shown on hover or focus |
| `tone` | string | no | `info`, `ok`, `warn`, `bad`, `gone` | Colour with a meaning; most nodes have none |
| `kind` | string | no | flow only: `step` (default), `module`, `store`, `actor`, `external`, `decision`, `gate`, `file`, `queue`, `note` | The glyph in the box; `note` is a plain text box |
| `lane` | string | flow with `lanes`: yes | a lane id | The band the box sits in. Leave out when the flow has no lanes |
| `change` | string | no | flow only: `added`, `removed`, `changed` | Marks a before-and-after diagram |
| `rank` | integer | no | flow only, 0–30 | The earliest column (or row) the box may take |
| `layer` | string | layers: yes | a layer id | The plate the box stands on |
| `size` | number | no | layers and graph, above 0 | Layers: box height. Graph: circle size |
| `dashed` | boolean | no | layers only | Dashed outline: optional or derived |
| `group` | string | no | matrix and graph, kebab-case id | Neighbourhood (graph) or band (matrix) |

## Edge object (flow, layers, matrix, graph)

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `from` | string | yes | a node id | Start |
| `to` | string | yes | a node id | End |
| `label` | string | no | flow, matrix, graph: 1–40 chars; `` `backticks` `` set mono | A few words |
| `style` | string | no | `solid` (default), `dashed`, `dotted` | Say what each means in the legend |
| `tone` | string | no | `info`, `ok`, `warn`, `bad`, `gone` | Colour with a meaning |
| `id` | string | no | kebab-case id, unique in the diagram | Lets a story step name the link. Default `e1`, `e2`, … |
| `change` | string | no | flow only: `added`, `removed`, `changed` | A link to an added or removed box takes that change by itself |
| `weight` | number | no | layers only, above 0 | Line weight |

## Message object (sequence)

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `from` | string | yes | a lane id | Sender |
| `to` | string | yes | a lane id | Receiver; the same lane as `from` draws a self call |
| `label` | string | yes | 1–60 chars; `` `backticks` `` set mono | What is sent |
| `note` | string | no | 1–80 chars | A small line under the label |
| `style` | string | no | `solid` (default), `dashed`, `dotted` | For example dashed for responses |
| `tone` | string | no | `info`, `ok`, `warn`, `bad`, `gone` | Colour with a meaning |
| `id` | string | no | kebab-case id, unique in the diagram | Default `m1`, `m2`, … |

## Group object (matrix, graph)

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `id` | string | yes | kebab-case id, unique, used by a node's `group` | The group |
| `label` | string | yes | 1–40 chars | Shown name |
| `info` | string | no | 1–400 chars, block mark-up | Note shown in the live graph's side panel |

## TreeNode object (tree)

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `label` | string | yes | 1–40 chars | Name |
| `id` | string | no | kebab-case id, unique in the diagram | Needed only when a story step names the node |
| `size` | number | no | 0 or more; leaves only, default 1 | A parent's size is the sum of its children |
| `sub` | string | no | 1–40 chars | Shown under the label in place of the size |
| `note` | string | no | 1–240 chars | Shown on hover or focus |
| `tone` | string | no | `info`, `ok`, `warn`, `bad`, `gone` | Colour with a meaning |
| `children` | array of TreeNode | no | 1–40 items | The level below |

## Code object (code)

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `text` | string | yes | 1–6000 chars, at most 80 lines | The listing |
| `lang` | string | no | `js`, `ts`, `py`, `java`, `go`, `sh`, `sql`, `yaml`, `conf`, `xml`, `text` | Shown in the caption; sets keywords and comments |
| `file` | string | no | 1–80 chars | File name in the caption |
| `start` | integer | no | 1 or more, default 1 | Number of the first line |
| `highlight` | string | no | line numbers: `"12-14"` or `"3-5,8"`, inside the listing | Lines marked at rest |

## Span object and Mark object (timeline)

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `spans[].id` | string | yes | kebab-case id, unique in the diagram | Used by `parent` and `focus` |
| `spans[].label` | string | yes | 1–40 chars | Row name |
| `spans[].start` | number | yes | | Start, in `unit` |
| `spans[].end` | number | one of `end`, `duration` | not before `start` | End |
| `spans[].duration` | number | one of `end`, `duration` | 0 or more | Length |
| `spans[].parent` | string | no | a span id; no loops | The span this one is part of; drawn under it, indented |
| `spans[].tone` | string | no | `info`, `ok`, `warn`, `bad`, `gone` | Colour with a meaning |
| `spans[].sub`, `spans[].note` | string | no | 1–40, 1–240 chars | Detail on hover or focus |
| `marks[].at` | number | yes | | The moment |
| `marks[].label` | string | yes | 1–40 chars | Its name |

## Legend object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `label` | string | yes | 1–40 chars | What the swatch means |
| `tone` | string | no | `info`, `ok`, `warn`, `bad`, `gone` | A box swatch in that tone |
| `style` | string | no | `solid`, `dashed`, `dotted` | A line swatch (with `tone`: a coloured line) |
| `kind` | string | no | a node `kind` | A glyph swatch |

## Story fields (blocks of type `story`)

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `steps` | array of Step | one of `steps`, `levels` | 1–20 items | One walk through the diagram |
| `levels` | object | one of `steps`, `levels` | keys from `simple`, `medium`, `detailed`; each an array of 1–20 Step | The same walk at several levels of detail, with a switch |
| `stepper` | string | no | `caption` (default), `list` | `caption`: the step under the diagram. `list`: all step titles beside it |

## Step object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `title` | string | yes | 1–80 chars | The point of the step in plain words |
| `what` | string | no | 1–300 chars, inline mark-up | What happens |
| `why` | string | no | 1–300 chars, inline mark-up | Why it matters |
| `body` | string | no | 1–1200 chars, block mark-up | More, when two sentences are not enough |
| `code` | object | no | `text` (1–2000 chars, required), `lang` (as Code `lang`) | A small listing shown with the step |
| `focus` | array of string | no | 1–30 ids of this diagram (nodes, lanes, links, messages, spans, tree nodes with an `id`); not in a code story | The parts this step lights; the first one is its main part |
| `lines` | string | no | code story only: line numbers inside the listing | The lines this step lights |

## Chart fields (blocks of type `chart`)

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `chart` | string | yes | `bar`, `line`, `donut` | The form |
| `title` | string | yes | 1–120 chars | What the chart shows |
| `unit` | string | no | 1–12 chars | Shown with every value (`ms`, `%`) |
| `illustrative` | boolean | no | | `true` labels the numbers as chosen to show a shape, not measured |
| `source` | string | no | 1–160 chars | Where the numbers come from |
| `wide` | boolean | no | | Let the card grow wider than the text column |
| `takeaway` | string | no | 1–300 chars, inline mark-up | One sentence under the chart |
| `categories` | array of string | bar: yes | 1–12 items, each 1–30 chars | One group of bars each |
| `x` | array of string, or array of number | line: yes | 2–24 items; all strings (each 1–30 chars) or all finite numbers in increasing order | The points along the x axis, in order. Strings are labels, spaced evenly. Numbers are positions on a linear scale, so the gaps between points are true to the values |
| `series` | array of Series | bar, line: yes | 1–6 items | One colour each, in the order given |
| `stacked` | boolean | no | bar only | Stack the series into one bar for each category |
| `area` | boolean | no | line only | Fill under the line |
| `slices` | array of Slice | donut: yes | 2–6 items | The parts of the whole |
| `total` | string | no | donut only, 1–20 chars | Words under the total in the middle |

## Series object and Slice object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `series[].label` | string | yes | 1–40 chars | Name in the legend |
| `series[].values` | array of number | yes | 1–24 numbers | One for each category or x point; 0 or more in a bar chart |
| `slices[].label` | string | yes | 1–40 chars | Name in the legend |
| `slices[].value` | number | yes | above 0 | Its amount |

## Stats fields (blocks of type `stats`)

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `title` | string | no | 1–120 chars | Heading of the card |
| `items` | array | yes | 2–6 items | The tiles |
| `items[].label` | string | yes | 1–40 chars | What the number is |
| `items[].value` | string | yes | 1–16 chars | The number, formatted (`8,192`, `12.9K`) |
| `items[].delta` | string | no | 1–24 chars | A short remark or change (`+12% this year`) |
| `items[].note` | string | no | 1–80 chars, inline mark-up | A small line under it |
| `items[].tone` | string | no | `info`, `ok`, `warn`, `bad` | Colour with a meaning |
| `illustrative`, `source` | boolean, string | no | as in Chart fields | Where the numbers come from |

## Table fields (blocks of type `table`)

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `title` | string | no | 1–120 chars | Caption |
| `wide` | boolean | no | | Let the card grow wider than the text column |
| `columns` | array of string | yes | 2–6 items, each 1–40 chars | Column headings; the first heads the row labels |
| `rows` | array | yes | 1–20 items | The rows |
| `rows[].label` | string | yes | 1–60 chars | Row heading: the criterion |
| `rows[].cells` | array | yes | a string (inline mark-up, at most 200 chars) or `{text, tone}` each | One for each column after the first; `tone` is `info`, `ok`, `warn` or `bad` |

## Grid fields (blocks of type `grid`)

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `title` | string | no | 1–120 chars | Heading |
| `wide` | boolean | no | | Let the grid grow wider than the text column |
| `cells` | array | yes | 2–12 items | Lettered A, B, C … in order |
| `cells[].title` | string | yes | 1–50 chars | The item |
| `cells[].text` | string | yes | 1–240 chars, inline mark-up | The fact about it |
| `cells[].tag` | string | no | 1–16 chars | A small label, for example the owner |
| `cells[].tone` | string | no | `info`, `ok`, `warn`, `bad` | Colour with a meaning |

## BeforeAfter fields (blocks of type `beforeAfter`)

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `title` | string | no | 1–120 chars | Heading |
| `before` | object | yes | `title` (1–60 chars), `points` (1–8 strings of 1–200 chars, inline mark-up) | The state before |
| `after` | object | yes | as `before` | The state after |

## Alt object, Term object, Source object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `alts.items[].title` | string | yes | 1–60 chars | Name of the alternative |
| `alts.items[].text` | string | yes | 1–800 chars, block mark-up | What it is and when to use it |
| `alts.items[].copy` | object | no | `text` (1–4000 chars, required), `label` (1–60 chars) | A copy block inside the card |
| `glossary.terms[].term` | string | yes | 1–40 chars | The term |
| `glossary.terms[].definition` | string | yes | 1–300 chars, inline mark-up | Its meaning on this page |
| `glossary.terms[].source` | string | no | 1–100 chars | Where it is defined |
| `sources.items[].quote` | string | yes | 1–600 chars | The passage, word for word |
| `sources.items[].title` | string | yes | 1–120 chars | Name of the source |
| `sources.items[].href` | string | no | an `http:` or `https:` URL | Link to it |
| `sources.items[].note` | string | no | 1–240 chars, inline mark-up | Why the passage matters |

## Cross-field rules
- Every `sections[i].id` is unique on the page.
- Every `[text](#id)` link in a text field must match a section id; every other link must start with `https:`, `http:` or `mailto:`.
- In one diagram, all ids are unique across lanes, layers, nodes, links, messages, spans and tree nodes. A link or message without an `id` takes `e<n>` or `m<n>` (its position, from 1); that default must not be taken by another part.
- Every `edges[i].from` and `edges[i].to` must match a `nodes[j].id`; every `messages[i].from` and `messages[i].to` must match a `lanes[j].id`.
- A flow with `lanes`: every node has a `lane` that matches a lane id. A flow without `lanes`: no node has a `lane`.
- Layers: every `nodes[i].layer` must match a `layers[j].id`.
- Every `groups[i].id` must be the `group` of at least one node.
- Timeline: every `spans[i].parent` must match a span id, the parents must not form a loop, and each span has exactly one of `end` and `duration`; `end` is not before `start`.
- Code: `highlight` and every step's `lines` must name lines inside the listing (`start` to `start` + lines − 1).
- `steps`, `levels` and `stepper` are allowed only in a block of type `story`, and a story has exactly one of `steps` and `levels`.
- Every id in a step's `focus` must be an id of that diagram. A code story uses `lines`, never `focus`; every other story uses `focus`, never `lines`.
- Chart: every `series[i].values` has one number for each entry of `categories` (bar) or `x` (line).
- Line chart: `x` holds only strings or only numbers, never both; numbers must increase from each one to the next.
- Table: every `rows[i].cells` has one cell for each column after the first.

## Warnings (non-blocking)
- Only one section.
- No diagram, story or chart on the page; more than 60 of them.
- `inShort` longer than 280 characters.
- A flow box label longer than 36 characters, or a layer box label longer than 22.
- A flow with more than 20 boxes; a sequence with more than 16 messages.
- A chart or stats block with neither `source` nor `illustrative: true`.

## Complete example
In `references/complete-example.md`. Read it only when a table above leaves
the shape of something unclear.
