# Film data schema — schemaVersion 1

## Overview
The data describes a short narrated film about how a system works: the
components and their colours, the diagrams ("scenes") built from them, the
code panels, and the narration, grouped into chapters and shots. It holds no
coordinates and no timestamps: the renderer places every part, and every time
in the film is derived from the narration lines, so editing a line never
breaks the sync of picture, highlights, camera, music and voice. The voice
itself is not in the data: it is spoken from `say` (else `text`) when the
file is built with `--voice`, or by the viewer's device when it is not.

## Root object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `schemaVersion` | integer | yes | must be `1` | Format version |
| `title` | string | yes | 1–120 chars | Page heading, opening title card and start screen |
| `subtitle` | string | no | 1–160 chars | One line under the title |
| `lang` | string | no | language tag such as `en` or `en-GB`; default `en` | Language of the narration; picks the device voice. The natural voice speaks English only |
| `narrator` | object | no | see Narrator | Which kind of voice narrates |
| `components` | array of Component | yes | 1–16 items | The things the film talks about; each has one colour, used for it in every scene |
| `breadcrumb` | array of string | no | 2–9 items, each a `components[].id`, no repeats | The layers in order, shown top left with the current one lit |
| `scenes` | array of Scene | yes | 1–24 items | The diagrams the particles form |
| `panels` | array of Panel | no | 0–12 items | Code or config panels |
| `chapters` | array of Chapter | yes | 1–12 items | The film, in order |
| `closing` | object | no | see Closing | The last card, after the final line |

## Narrator object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `voice` | string | no | `female` or `male`; default `female` | The kind of voice to prefer when the viewer's device speaks. A file built with a voice (`--voice`) always uses that voice |

## Component object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `id` | string | yes | lowercase kebab-case, at most 40 chars, unique | Referenced by parts, the breadcrumb and `crumb` |
| `label` | string | yes | 1–40 chars | Its name in the breadcrumb, and the default label of its parts |
| `color` | string | yes | one of `green`, `amber`, `cyan`, `blue`, `violet`, `pink`, `teal`, `orange`, `white`, `grey`, `red` | Its colour in every scene. Keep `red` for things that go wrong |

## Scene object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `id` | string | yes | lowercase kebab-case, at most 40 chars, unique | Referenced by `shots[].scene` |
| `layout` | string | yes | one of `lanes`, `stack`, `columns`, `ring`, `cloud`, `text` | How the renderer places the top-level parts: `lanes` left to right, `stack` top to bottom, `columns` in named columns side by side, `ring` the first part in the middle and the rest around it, `cloud` no diagram (drifting dust, for a wide panel or a pause), `text` the particles spell `text` |
| `text` | string | only when `layout` is `text` | 1–28 chars | The words the particles form, for example the request being followed |
| `parts` | array of Part | unless `layout` is `cloud` or `text` | 1–16 items | The boxes of the diagram |
| `links` | array of Link | no | 0–24 items; not with `cloud` or `text` | Arrows between parts |
| `caption` | string | no | 1–80 chars; not with `cloud` or `text` | A small note under the diagram, for example "simplified: there are eleven phases" |

## Part object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `id` | string | yes | lowercase kebab-case, at most 40 chars, unique in its scene | Referenced by `in`, links, `focus`, `set`, `light` and `packet.via` |
| `component` | string | yes | a `components[].id` | Gives the part its colour and default label |
| `label` | string | no | 0–48 chars; default the component's label | The text pinned to the part. `""` on a part that holds others makes it an invisible group that only arranges them |
| `shape` | string | no | one of `box`, `store`, `loop`, `pool`, `bars`; default `box` | `box` a plain box, `store` a box with a lid (disk, database, queue), `loop` a ring with connections around it (an event loop), `pool` a grid of slots some of which are busy (threads, workers, connections), `bars` three upright bars (filters, middleware) |
| `in` | string | no | the `id` of a `box` part in the same scene; no cycles | Draws this part inside that one |
| `flow` | string | no | `right` or `down`; default `right` | How a part that holds others arranges them |
| `column` | string | top-level parts of a `columns` scene | 1–24 chars; only in a `columns` scene, never with `in` | The heading of the column the part stands in; parts with the same heading stack under it |
| `count` | integer | when `shape` is `pool` | 2–60; only with `pool` | How many slots the pool shows |
| `busy` | integer | no | 0–`count`; only with `pool`; default 0 | How many slots are filled |
| `load` | integer | no | 0–3; only with `loop`; default 0 | How crowded the ring of connections is |
| `alert` | boolean | no | default `false` | Draws the part in red: something is wrong here |

## Link object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `from` | string | yes | a part id in the same scene | Where the arrow starts |
| `to` | string | yes | a part id in the same scene, not `from` | Where the arrow points |

## Panel object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `id` | string | yes | lowercase kebab-case, at most 40 chars, unique | Referenced by `shots[].panel` |
| `title` | string | yes | 1–48 chars | Usually the file name |
| `lines` | array of string | yes | 1–16 items, each at most 72 chars (110 when `wide`) | The snippet, one string per line, copied from the real file. A `#` or `//` comment at the end of a line is shown as a note |
| `simplified` | boolean | no | default `false` | Marks a shortened snippet "simplified" on screen |
| `wide` | boolean | no | default `false` | A plain table across the whole picture instead of code on the left; use it with a `cloud` scene |

## Chapter object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `id` | string | yes | lowercase kebab-case, at most 40 chars, unique | Identifies the chapter |
| `title` | string | yes | 1–48 chars | Shown top right, on the scrubber and in the chapter list |
| `shots` | array of Shot | yes | 1–12 items | The shots, in order |

## Shot object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `scene` | string | yes | a `scenes[].id` | The diagram on screen. Consecutive shots of one scene keep it in place |
| `lines` | array of Line | yes | 1–12 items | The narration spoken over this shot |
| `focus` | string | no | a part id in the shot's scene | The camera moves in on this part |
| `panel` | string | no | a `panels[].id` | Shows the panel; the diagram moves to the right half |
| `set` | object | no | keys are part ids in the shot's scene, values are Part state objects | Changes the state of parts for this shot: the same diagram under load, blocked, failing |
| `mood` | string | no | one of `night`, `forest`, `ember`, `ocean`, `violet`, `slate`; default follows the chapter | The colour of the haze behind the diagram |
| `cue` | string | no | one of `bell`, `boom`, `chord`, `none`; default `boom` on a chapter's first shot, `bell` on a new diagram, `none` otherwise | The sound that marks the start of the shot |

## Part state object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `busy` | integer | no | 0–`count` of that part; only for a `pool` | Filled slots during this shot |
| `load` | integer | no | 0–3; only for a `loop` | Crowding during this shot |
| `alert` | boolean | no | | Red during this shot |
| `dim` | boolean | no | | Faded during this shot |

## Line object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `text` | string | yes | 1–140 chars | One sentence of narration, shown as the subtitle |
| `say` | string | no | 1–300 chars; default `text` | What the voice says when the spelling would be misread, for example "engine X" for nginx |
| `seconds` | number | no | 1.5–20; default 0.8 + 0.28 per spoken word, between 2.4 and 10 | How long the line stays; write it only to hold a line longer or shorter. In a file built with a voice (`--voice`) a line lasts as long as its spoken clip plus a short pause, and `seconds` can only lengthen it |
| `light` | array of string | no | 1–4 part ids in the shot's scene | Lights these parts and their labels and dims the rest while the line is spoken |
| `code` | array of integer | no | 1–16 line numbers from 1, within the shot's panel; needs `shot.panel` | Highlights these panel lines while the line is spoken |
| `crumb` | string | no | a component id listed in `breadcrumb` | Lights this breadcrumb entry from here on. Without it, the component of the first lit part is used when the breadcrumb lists it, else the entry stays as it was |
| `packet` | object | no | see Packet | A glowing dot that travels while the line is spoken |

## Packet object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `via` | array of string | yes | 2–8 part ids in the shot's scene | The parts it visits, in order, over the length of the line |
| `kind` | string | no | `good` or `bad`; default `good` | `bad` is red: a request that is stuck or refused |

## Closing object

| Field | Type | Required | Constraints | Description |
| :- | :- | :- | :- | :- |
| `lines` | array of string | yes | 1–3 items, each 1–90 chars | The last words, shown in the middle of the screen |
| `note` | string | no | 1–120 chars | A small line under them |

## Cross-field rules
- Ids are unique within their list: `components`, `scenes`, `panels`, `chapters`; part ids are unique within their scene.
- Every `breadcrumb` entry, `parts[].component` and `lines[].crumb` must match a `components[].id`; a `crumb` must also be listed in `breadcrumb`.
- Every `shots[].scene` must match a `scenes[].id` and every `shots[].panel` a `panels[].id`.
- `parts[].in`, `links[].from`, `links[].to`, `shots[].focus`, the keys of `shots[].set`, `lines[].light[]` and `lines[].packet.via[]` must match a part id of the scene concerned.
- `in` must name a part with shape `box`, and a part can never end up inside itself.
- A link cannot join a part to itself.
- A `text` scene needs `text`; a `cloud` or `text` scene has no `parts`, `links` or `caption`; only a `text` scene has `text`.
- In a `columns` scene every top-level part needs `column`; `column` is not allowed elsewhere or together with `in`.
- `count` and `busy` belong to `pool` parts only and `busy` cannot exceed `count`; `load` belongs to `loop` parts only. The same holds for `busy` and `load` in `set`, which accepts only `busy`, `load`, `alert` and `dim`.
- `lines[].code` needs the shot to have a `panel`, and each number must be a line of that panel.

## Warnings (non-blocking)
- No `breadcrumb`.
- A subtitle (`text`) longer than 100 characters.
- More than 8 lines in one shot, or more than 12 parts in one scene.
- A panel with more than 14 lines.
- A component, scene or panel that nothing uses.
- A film shorter than one minute or longer than eight.

## Complete example
In `references/complete-example.md`. Read it only when a table above leaves
the shape of something unclear.
