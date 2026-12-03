/* NthView — film validator — schemaVersion 1
 * Usage (Node): node validate.js data.json
 * Browser: defines window.NthView.validate
 */
(function (root, factory) {
  var api = factory();
  root.NthView = root.NthView || {};
  root.NthView.validate = api.validate;
  root.NthView.SUPPORTED_VERSIONS = api.SUPPORTED_VERSIONS;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var SUPPORTED_VERSIONS = [1];
  var COLORS = ["green", "amber", "cyan", "blue", "violet", "pink", "teal", "orange", "white", "grey", "red"];
  var LAYOUTS = ["lanes", "stack", "columns", "ring", "cloud", "text"];
  var SHAPES = ["box", "store", "loop", "pool", "bars"];
  var MOODS = ["night", "forest", "ember", "ocean", "violet", "slate"];
  var CUES = ["bell", "boom", "chord", "none"];
  var ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
  var SET_KEYS = ["busy", "load", "alert", "dim"];

  function validate(data) {
    var errors = [];
    var warnings = [];
    function error(path, message) { errors.push({ path: path, message: message }); }
    function warn(path, message) { warnings.push({ path: path, message: message }); }

    if (data === null || typeof data !== "object" || Array.isArray(data)) {
      error("$", "expected an object, got " + describe(data));
      return result();
    }
    if (SUPPORTED_VERSIONS.indexOf(data.schemaVersion) === -1) {
      error("schemaVersion", "expected " + SUPPORTED_VERSIONS.join(" or ") +
        ", got " + describe(data.schemaVersion) +
        " (this validator understands version " + SUPPORTED_VERSIONS.join(", ") + ")");
      return result();
    }

    checkRoot(data, error, warn);
    return result();

    function result() {
      return { valid: errors.length === 0, errors: errors, warnings: warnings };
    }
  }

  // ---- view-specific rules: mirror references/schema.md exactly ----------
  function checkRoot(data, error, warn) {
    requireString(data, "title", "$", 1, 120, error);
    optionalString(data, "subtitle", "$", 1, 160, error);
    if (data.lang !== undefined && (typeof data.lang !== "string" || !/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(data.lang))) error("lang", "must be a language tag such as \"en\" or \"en-GB\", got " + describe(data.lang));
    if (data.narrator !== undefined) {
      if (!isObject(data.narrator)) error("narrator", "must be an object, got " + describe(data.narrator));
      else optionalEnum(data.narrator, "voice", "narrator", ["female", "male"], error);
    }

    /* components */
    var comps = {}, compUsed = {};
    if (requireArray(data, "components", "$", 1, 16, error)) data.components.forEach(function (c, i) {
      var p = "components[" + i + "]";
      if (!isObject(c)) return error(p, "must be an object, got " + describe(c));
      if (requireId(c, "id", p, error)) { if (comps[c.id]) error(p + ".id", "id " + describe(c.id) + " is used more than once"); comps[c.id] = c; }
      requireString(c, "label", p, 1, 40, error);
      requireEnum(c, "color", p, COLORS, error);
    });

    /* breadcrumb */
    var crumbs = {};
    if (data.breadcrumb !== undefined && requireArray(data, "breadcrumb", "$", 2, 9, error)) data.breadcrumb.forEach(function (id, i) {
      var p = "breadcrumb[" + i + "]";
      if (typeof id !== "string" || !comps[id]) return error(p, "component id " + describe(id) + " is not defined in components");
      if (crumbs[id]) error(p, "component " + describe(id) + " is listed more than once");
      crumbs[id] = true; compUsed[id] = true;
    });
    if (data.breadcrumb === undefined) warn("breadcrumb", "no breadcrumb: the viewer cannot see which layer the film is in");

    /* scenes */
    var scenes = {}, sceneUsed = {};
    if (requireArray(data, "scenes", "$", 1, 24, error)) data.scenes.forEach(function (s, i) {
      var p = "scenes[" + i + "]";
      if (!isObject(s)) return error(p, "must be an object, got " + describe(s));
      var okId = requireId(s, "id", p, error);
      if (okId) { if (scenes[s.id]) error(p + ".id", "id " + describe(s.id) + " is used more than once"); }
      var info = { parts: {}, layout: s.layout, i: i };
      if (okId && !scenes[s.id]) scenes[s.id] = info;
      if (!requireEnum(s, "layout", p, LAYOUTS, error)) return;
      var bare = s.layout === "cloud" || s.layout === "text";
      if (s.layout === "text") requireString(s, "text", p, 1, 28, error);
      else if (s.text !== undefined) error(p + ".text", "only a scene with layout \"text\" has text");
      if (bare) {
        if (s.caption !== undefined) error(p + ".caption", "a scene with layout " + describe(s.layout) + " has no caption");
        if (s.parts !== undefined) error(p + ".parts", "a scene with layout " + describe(s.layout) + " has no parts");
        if (s.links !== undefined) error(p + ".links", "a scene with layout " + describe(s.layout) + " has no links");
        return;
      }
      optionalString(s, "caption", p, 1, 80, error);
      if (!requireArray(s, "parts", p, 1, 16, error)) return;
      s.parts.forEach(function (pt, k) {
        var q = p + ".parts[" + k + "]";
        if (!isObject(pt)) return error(q, "must be an object, got " + describe(pt));
        if (requireId(pt, "id", q, error)) { if (info.parts[pt.id]) error(q + ".id", "id " + describe(pt.id) + " is used more than once in this scene"); else info.parts[pt.id] = pt; }
        if (typeof pt.component !== "string" || !comps[pt.component]) error(q + ".component", "component id " + describe(pt.component) + " is not defined in components");
        else compUsed[pt.component] = true;
        optionalString(pt, "label", q, 0, 48, error);
        optionalEnum(pt, "shape", q, SHAPES, error);
        optionalEnum(pt, "flow", q, ["right", "down"], error);
        optionalString(pt, "column", q, 1, 24, error);
        if (pt.column !== undefined && s.layout !== "columns") error(q + ".column", "only a scene with layout \"columns\" uses column");
        if (pt.column !== undefined && pt["in"] !== undefined) error(q + ".column", "a part inside another part takes its parent's column; remove column");
        var shape = pt.shape || "box";
        if (shape === "pool") {
          if (requireInt(pt, "count", q, 2, 60, error) && pt.busy !== undefined && requireInt(pt, "busy", q, 0, 60, error) && pt.busy > pt.count)
            error(q + ".busy", "busy " + pt.busy + " is more than count " + pt.count);
        } else {
          if (pt.count !== undefined) error(q + ".count", "only a part with shape \"pool\" has count");
          if (pt.busy !== undefined) error(q + ".busy", "only a part with shape \"pool\" has busy");
        }
        if (pt.load !== undefined) { if (shape !== "loop") error(q + ".load", "only a part with shape \"loop\" has load"); else requireInt(pt, "load", q, 0, 3, error); }
        optionalBool(pt, "alert", q, error);
      });
      /* containment */
      s.parts.forEach(function (pt, k) {
        if (!isObject(pt) || pt["in"] === undefined) return;
        var q = p + ".parts[" + k + "].in";
        var parent = typeof pt["in"] === "string" ? info.parts[pt["in"]] : null;
        if (!parent) return error(q, "part id " + describe(pt["in"]) + " is not defined in this scene");
        if ((parent.shape || "box") !== "box") return error(q, "part " + describe(pt["in"]) + " has shape " + describe(parent.shape) + "; only a box can hold other parts");
        var seen = {}, cur = pt;
        while (cur && cur["in"] !== undefined) {
          if (seen[cur.id]) { error(q, "part " + describe(pt.id) + " ends up inside itself"); break; }
          seen[cur.id] = true; cur = info.parts[cur["in"]];
        }
      });
      if (s.layout === "columns") s.parts.forEach(function (pt, k) {
        if (isObject(pt) && pt["in"] === undefined && pt.column === undefined) error(p + ".parts[" + k + "].column", "a top-level part in a \"columns\" scene needs a column");
      });
      if (s.links !== undefined && requireArray(s, "links", p, 0, 24, error)) s.links.forEach(function (ln, k) {
        var q = p + ".links[" + k + "]";
        if (!isObject(ln)) return error(q, "must be an object, got " + describe(ln));
        ["from", "to"].forEach(function (key) {
          if (typeof ln[key] !== "string" || !info.parts[ln[key]]) error(q + "." + key, "part id " + describe(ln[key]) + " is not defined in this scene");
        });
        if (typeof ln.from === "string" && ln.from === ln.to) error(q + ".to", "a link cannot join a part to itself");
      });
      if (s.parts.length > 12) warn(p + ".parts", s.parts.length + " parts in one scene; labels get small, consider two scenes");
    });

    /* panels */
    var panels = {}, panelUsed = {};
    if (data.panels !== undefined && requireArray(data, "panels", "$", 0, 12, error)) data.panels.forEach(function (pn, i) {
      var p = "panels[" + i + "]";
      if (!isObject(pn)) return error(p, "must be an object, got " + describe(pn));
      if (requireId(pn, "id", p, error)) { if (panels[pn.id]) error(p + ".id", "id " + describe(pn.id) + " is used more than once"); else panels[pn.id] = pn; }
      requireString(pn, "title", p, 1, 48, error);
      optionalBool(pn, "simplified", p, error);
      optionalBool(pn, "wide", p, error);
      var max = pn.wide === true ? 110 : 72;
      if (requireArray(pn, "lines", p, 1, 16, error)) {
        pn.lines.forEach(function (l, k) {
          if (typeof l !== "string") error(p + ".lines[" + k + "]", "must be a string, got " + describe(l));
          else if (l.length > max) error(p + ".lines[" + k + "]", "must be at most " + max + " characters, got " + l.length);
        });
        if (pn.lines.length > 14) warn(p + ".lines", pn.lines.length + " lines; a panel reads best with 6 to 14");
      }
    });

    /* chapters, shots, lines */
    var chapIds = {}, nLines = 0;
    if (requireArray(data, "chapters", "$", 1, 12, error)) data.chapters.forEach(function (ch, ci) {
      var p = "chapters[" + ci + "]";
      if (!isObject(ch)) return error(p, "must be an object, got " + describe(ch));
      if (requireId(ch, "id", p, error)) { if (chapIds[ch.id]) error(p + ".id", "id " + describe(ch.id) + " is used more than once"); chapIds[ch.id] = true; }
      requireString(ch, "title", p, 1, 48, error);
      if (!requireArray(ch, "shots", p, 1, 12, error)) return;
      ch.shots.forEach(function (sh, si) {
        var q = p + ".shots[" + si + "]";
        if (!isObject(sh)) return error(q, "must be an object, got " + describe(sh));
        var sc = typeof sh.scene === "string" ? scenes[sh.scene] : null;
        if (!sc) error(q + ".scene", "scene id " + describe(sh.scene) + " is not defined in scenes");
        else sceneUsed[sh.scene] = true;
        var parts = sc ? sc.parts : {};
        if (sh.focus !== undefined && sc && !parts[sh.focus]) error(q + ".focus", "part id " + describe(sh.focus) + " is not defined in scene " + describe(sh.scene));
        var panel = null;
        if (sh.panel !== undefined) {
          panel = typeof sh.panel === "string" ? panels[sh.panel] : null;
          if (!panel) error(q + ".panel", "panel id " + describe(sh.panel) + " is not defined in panels");
          else panelUsed[sh.panel] = true;
        }
        optionalEnum(sh, "mood", q, MOODS, error);
        optionalEnum(sh, "cue", q, CUES, error);
        if (sh.set !== undefined) {
          if (!isObject(sh.set)) error(q + ".set", "must be an object, got " + describe(sh.set));
          else Object.keys(sh.set).forEach(function (id) {
            var r = q + ".set." + id, v = sh.set[id], pt = parts[id];
            if (sc && !pt) return error(r, "part id " + describe(id) + " is not defined in scene " + describe(sh.scene));
            if (!isObject(v)) return error(r, "must be an object, got " + describe(v));
            Object.keys(v).forEach(function (k) { if (SET_KEYS.indexOf(k) === -1) error(r + "." + k, "unknown field; a shot can set " + SET_KEYS.join(", ")); });
            var shape = pt ? (pt.shape || "box") : null;
            if (v.busy !== undefined) {
              if (shape && shape !== "pool") error(r + ".busy", "only a part with shape \"pool\" has busy");
              else if (requireInt(v, "busy", r, 0, 60, error) && pt && typeof pt.count === "number" && v.busy > pt.count) error(r + ".busy", "busy " + v.busy + " is more than count " + pt.count);
            }
            if (v.load !== undefined) { if (shape && shape !== "loop") error(r + ".load", "only a part with shape \"loop\" has load"); else requireInt(v, "load", r, 0, 3, error); }
            optionalBool(v, "alert", r, error);
            optionalBool(v, "dim", r, error);
          });
        }
        if (!requireArray(sh, "lines", q, 1, 12, error)) return;
        if (sh.lines.length > 8) warn(q + ".lines", sh.lines.length + " lines in one shot; one idea per shot reads better");
        sh.lines.forEach(function (ln, li) {
          var r = q + ".lines[" + li + "]";
          if (!isObject(ln)) return error(r, "must be an object, got " + describe(ln));
          nLines++;
          if (requireString(ln, "text", r, 1, 140, error) && ln.text.length > 100) warn(r + ".text", ln.text.length + " characters; a subtitle reads best under 100");
          optionalString(ln, "say", r, 1, 300, error);
          if (ln.seconds !== undefined && (typeof ln.seconds !== "number" || !isFinite(ln.seconds) || ln.seconds < 1.5 || ln.seconds > 20)) error(r + ".seconds", "must be a number from 1.5 to 20, got " + describe(ln.seconds));
          if (ln.light !== undefined && requireArray(ln, "light", r, 1, 4, error)) ln.light.forEach(function (id, k) {
            if (sc && (typeof id !== "string" || !parts[id])) error(r + ".light[" + k + "]", "part id " + describe(id) + " is not defined in scene " + describe(sh.scene));
          });
          if (ln.code !== undefined) {
            if (sh.panel === undefined) error(r + ".code", "the shot has no panel to highlight lines in");
            else if (requireArray(ln, "code", r, 1, 16, error)) ln.code.forEach(function (n, k) {
              if (typeof n !== "number" || n % 1 !== 0 || n < 1) error(r + ".code[" + k + "]", "must be a line number starting at 1, got " + describe(n));
              else if (panel && Array.isArray(panel.lines) && n > panel.lines.length) error(r + ".code[" + k + "]", "line " + n + " is out of range (panel " + describe(sh.panel) + " has " + panel.lines.length + " lines)");
            });
          }
          if (ln.crumb !== undefined && (typeof ln.crumb !== "string" || !crumbs[ln.crumb])) error(r + ".crumb", "component id " + describe(ln.crumb) + " is not listed in breadcrumb");
          if (ln.packet !== undefined) {
            if (!isObject(ln.packet)) error(r + ".packet", "must be an object, got " + describe(ln.packet));
            else {
              if (requireArray(ln.packet, "via", r + ".packet", 2, 8, error)) ln.packet.via.forEach(function (id, k) {
                if (sc && (typeof id !== "string" || !parts[id])) error(r + ".packet.via[" + k + "]", "part id " + describe(id) + " is not defined in scene " + describe(sh.scene));
              });
              optionalEnum(ln.packet, "kind", r + ".packet", ["good", "bad"], error);
            }
          }
        });
      });
    });

    /* closing */
    if (data.closing !== undefined) {
      if (!isObject(data.closing)) error("closing", "must be an object, got " + describe(data.closing));
      else {
        if (requireArray(data.closing, "lines", "closing", 1, 3, error)) data.closing.lines.forEach(function (l, k) {
          if (typeof l !== "string" || !l.trim()) error("closing.lines[" + k + "]", "must be a non-empty string");
          else if (l.length > 90) error("closing.lines[" + k + "]", "must be at most 90 characters, got " + l.length);
        });
        optionalString(data.closing, "note", "closing", 1, 120, error);
      }
    }

    /* warnings that need the whole document */
    Object.keys(comps).forEach(function (id) { if (!compUsed[id]) warn("components", "component " + describe(id) + " is never used by a part or the breadcrumb"); });
    Object.keys(scenes).forEach(function (id) { if (!sceneUsed[id]) warn("scenes[" + scenes[id].i + "]", "scene " + describe(id) + " is never shown by a shot"); });
    Object.keys(panels).forEach(function (id) { if (!panelUsed[id]) warn("panels", "panel " + describe(id) + " is never shown by a shot"); });
    if (errors_none(data)) {
      var T = timeline(data);
      if (T.dur < 60) warn("chapters", "the film runs " + Math.round(T.dur) + " s; under a minute is a clip, not a film");
      if (T.dur > 480) warn("chapters", "the film runs " + Math.round(T.dur / 60) + " min; 3 to 5 minutes holds attention best");
    }
    function errors_none(d) {   /* the timeline needs well-formed chapters */
      return Array.isArray(d.chapters) && d.chapters.every(function (c) {
        return isObject(c) && Array.isArray(c.shots) && c.shots.every(function (s) {
          return isObject(s) && Array.isArray(s.lines) && s.lines.every(function (l) { return isObject(l) && typeof l.text === "string"; });
        });
      });
    }
  }

  // ---- pure helpers shared with the renderer (AGENTS.md §5.2) -----------
  function countWords(s) { s = String(s).trim(); return s ? s.split(/\s+/).length : 0; }
  /* how long a narration line stays: as written, else from its spoken words */
  function lineSeconds(line) {
    if (typeof line.seconds === "number" && isFinite(line.seconds)) return line.seconds;
    return Math.max(2.4, Math.min(10, .8 + countWords(typeof line.say === "string" ? line.say : line.text) * .28));
  }
  /* every time in the film, derived from the narration: nothing in the data is an absolute timestamp */
  /* clipSeconds(i), when given, is the measured length of line i's voice clip: the line then lasts exactly as long as it is spoken */
  function timeline(data, clipSeconds) {
    var T = { intro: 5, chapters: [], shots: [], lines: [] }, t = T.intro, prev = null;
    data.chapters.forEach(function (ch, ci) {
      var c = { i: ci, id: ch.id, title: ch.title, t0: t, shot0: T.shots.length, line0: T.lines.length };
      ch.shots.forEach(function (sh, k) {
        var key = sh.scene + "|" + (sh.set ? JSON.stringify(sh.set) : ""), same = key === prev, sameScene = prev !== null && prev.split("|")[0] === sh.scene;
        var s = { i: T.shots.length, ci: ci, t0: t, scene: sh.scene, set: sh.set || null, key: key, focus: sh.focus || null, panel: sh.panel || null,
          mood: sh.mood || null, cue: sh.cue || (k === 0 ? "boom" : same ? "none" : "bell"), same: same, sameScene: sameScene, line0: T.lines.length };
        t += same ? .6 : sameScene ? 1.3 : 2;
        sh.lines.forEach(function (ln) {
          var spoken = clipSeconds ? clipSeconds(T.lines.length) : undefined;
          var d = typeof spoken === "number" ? Math.max(spoken + .25, typeof ln.seconds === "number" ? ln.seconds : 0) : lineSeconds(ln);
          T.lines.push({ i: T.lines.length, si: s.i, ci: ci, t0: t, t1: t + d, text: ln.text, say: typeof ln.say === "string" ? ln.say : ln.text,
            light: ln.light || null, code: ln.code || null, crumb: ln.crumb || null, packet: ln.packet || null });
          t += d + .45;
        });
        t += .3; s.t1 = t; s.line1 = T.lines.length;
        T.shots.push(s); prev = key;
      });
      c.t1 = t; c.shot1 = T.shots.length; c.line1 = T.lines.length;
      T.chapters.push(c);
    });
    T.close0 = t;
    T.dur = t + (data.closing ? 8 : 3);
    return T;
  }
  /* the words a voice speaks, in order, one string per narration line (AGENTS.md §6.1) */
  function narration(data) { return timeline(data).lines.map(function (l) { return l.say; }); }
  validate.narration = narration;
  validate.timeline = timeline;
  validate.lineSeconds = lineSeconds;
  validate.COLORS = COLORS;
  validate.MOODS = MOODS;

  // ---- shared helpers (identical in every view) --------------------------
  function describe(v) {
    if (v === null) return "null";
    if (v === undefined) return "undefined (missing)";
    if (Array.isArray(v)) return "array";
    if (typeof v === "string") return JSON.stringify(v);
    if (typeof v === "object") return "object";
    return String(v);
  }
  function join(parent, key) {
    return parent === "$" ? key : parent + "." + key;
  }
  function requireString(obj, key, parent, min, max, error) {
    var path = join(parent, key), v = obj[key];
    if (typeof v !== "string") { error(path, "must be a string, got " + describe(v)); return false; }
    if (v.trim().length < min) { error(path, "must be a non-empty string"); return false; }
    if (v.length > max) { error(path, "must be at most " + max + " characters, got " + v.length); return false; }
    return true;
  }
  function requireArray(obj, key, parent, min, max, error) {
    var path = join(parent, key), v = obj[key];
    if (!Array.isArray(v)) { error(path, "must be an array, got " + describe(v)); return false; }
    if (v.length < min) { error(path, "must have at least " + min + " item(s), got " + v.length); return false; }
    if (max !== null && v.length > max) { error(path, "must have at most " + max + " item(s), got " + v.length); return false; }
    return true;
  }
  // ---- helpers this view adds -------------------------------------------
  function isObject(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }
  function optionalString(obj, key, parent, min, max, error) {
    return obj[key] === undefined ? true : requireString(obj, key, parent, min, max, error);
  }
  function requireId(obj, key, parent, error) {
    var path = join(parent, key), v = obj[key];
    if (typeof v !== "string" || !ID_RE.test(v) || v.length > 40) { error(path, "must be a lowercase kebab-case id of at most 40 characters, got " + describe(v)); return false; }
    return true;
  }
  function requireEnum(obj, key, parent, allowed, error) {
    var path = join(parent, key), v = obj[key];
    if (allowed.indexOf(v) === -1) { error(path, "must be one of " + allowed.join(", ") + "; got " + describe(v)); return false; }
    return true;
  }
  function optionalEnum(obj, key, parent, allowed, error) {
    return obj[key] === undefined ? true : requireEnum(obj, key, parent, allowed, error);
  }
  function optionalBool(obj, key, parent, error) {
    if (obj[key] === undefined || typeof obj[key] === "boolean") return true;
    error(join(parent, key), "must be true or false, got " + describe(obj[key])); return false;
  }
  function requireInt(obj, key, parent, min, max, error) {
    var path = join(parent, key), v = obj[key];
    if (typeof v !== "number" || v % 1 !== 0 || v < min || v > max) { error(path, "must be a whole number from " + min + " to " + max + ", got " + describe(v)); return false; }
    return true;
  }

  return { validate: validate, SUPPORTED_VERSIONS: SUPPORTED_VERSIONS };
});

/* ---- Node CLI (skipped in the browser) ---------------------------------- */
if (typeof require !== "undefined" && typeof module !== "undefined" && require.main === module) {
  var fs = require("fs");
  var file = process.argv[2];
  if (!file) {
    console.error("usage: node validate.js <data.json>");
    process.exit(2);
  }
  var parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    console.error("$: could not read or parse JSON (" + e.message + ")");
    process.exit(1);
  }
  var r = module.exports.validate(parsed);
  r.errors.forEach(function (e) { console.error("error    " + e.path + ": " + e.message); });
  r.warnings.forEach(function (w) { console.error("warning  " + w.path + ": " + w.message); });
  console.log(r.valid ? "valid" : "invalid: " + r.errors.length + " error(s)");
  process.exit(r.valid ? 0 : 1);
}
