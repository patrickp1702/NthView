/* NthView — splainer validator — schemaVersion 1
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

  var TONES = ["info", "ok", "warn", "bad"];
  var DTONES = ["info", "ok", "warn", "bad", "gone"];
  var KINDS = ["step", "module", "store", "actor", "external", "decision", "gate", "file", "queue", "note"];
  var STYLES = ["solid", "dashed", "dotted"];
  var CHANGES = ["added", "removed", "changed"];
  var BLOCKS = ["prose", "diagram", "story", "chart", "stats", "table", "grid", "beforeAfter", "copy", "alts", "details", "takeaway", "glossary", "sources"];
  var DIAGRAMS = ["flow", "sequence", "layers", "matrix", "graph", "tree", "code", "timeline"];
  var CHARTS = ["bar", "line", "donut"];
  var LEVELS = ["simple", "medium", "detailed"];
  var STEPPERS = ["caption", "list"];
  var LANGS = ["js", "ts", "py", "java", "go", "sh", "sql", "yaml", "conf", "xml", "text"];
  var ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
  var INLINE_RE = /`([^`]+)`|\*\*(.+?)\*\*|\*(\S(?:.*?\S)?)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  var HREF_RE = /^(https?:\/\/[^\s]+|mailto:[^\s]+|#[a-z0-9-]+)$/;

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

  // ---- pure helpers the renderer shares (validate.inline, validate.mdBlocks, validate.lineSet) ----

  /* Inline mark-up -> tokens: {t: "text" | "code" | "b" | "em" | "a", s, href}. */
  function inline(text) {
    var s = String(text), out = [], last = 0, m;
    INLINE_RE.lastIndex = 0;
    while ((m = INLINE_RE.exec(s))) {
      if (m.index > last) out.push({ t: "text", s: s.slice(last, m.index) });
      if (m[1] != null) out.push({ t: "code", s: m[1] });
      else if (m[2] != null) out.push({ t: "b", s: m[2] });
      else if (m[3] != null) out.push({ t: "em", s: m[3] });
      else out.push({ t: "a", s: m[4], href: m[5] });
      last = m.index + m[0].length;
    }
    if (last < s.length) out.push({ t: "text", s: s.slice(last) });
    return out;
  }

  /* Block mark-up -> blocks: {t: "p" | "h" | "quote", s} | {t: "ul" | "ol", items} | {t: "pre", lang, s}. */
  function mdBlocks(text) {
    var lines = String(text).replace(/\r\n?/g, "\n").split("\n"), out = [], para = [], list = null, quote = [], m;
    function flush() {
      if (para.length) { out.push({ t: "p", s: para.join(" ") }); para = []; }
      if (list) { out.push(list); list = null; }
      if (quote.length) { out.push({ t: "quote", s: quote.join(" ") }); quote = []; }
    }
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if ((m = line.match(/^```\s*([a-z]*)\s*$/))) {
        flush();
        var body = [];
        for (i++; i < lines.length && !/^```\s*$/.test(lines[i]); i++) body.push(lines[i]);
        out.push({ t: "pre", lang: m[1] || "text", s: body.join("\n") });
      } else if (!line.trim()) flush();
      else if ((m = line.match(/^###\s+(.*)$/))) { flush(); out.push({ t: "h", s: m[1] }); }
      else if ((m = line.match(/^-\s+(.*)$/))) {
        if (!list || list.t !== "ul") { flush(); list = { t: "ul", items: [] }; }
        list.items.push(m[1]);
      } else if ((m = line.match(/^\d+\.\s+(.*)$/))) {
        if (!list || list.t !== "ol") { flush(); list = { t: "ol", items: [] }; }
        list.items.push(m[1]);
      } else if ((m = line.match(/^>\s?(.*)$/))) {
        if (para.length || list) flush();
        quote.push(m[1]);
      } else if (list) list.items[list.items.length - 1] += " " + line.trim();
      else { if (quote.length) flush(); para.push(line.trim()); }
    }
    flush();
    return out;
  }

  /* "3-5,8" -> [3, 4, 5, 8]; null when it is not a list of line numbers. */
  function lineSet(v) {
    if (typeof v !== "string" || !v.trim()) return null;
    var out = [], parts = v.split(","), m;
    for (var i = 0; i < parts.length; i++) {
      m = parts[i].trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if (!m) return null;
      var a = +m[1], b = m[2] != null ? +m[2] : a;
      if (b < a || b - a > 500) return null;
      for (var n = a; n <= b; n++) if (out.indexOf(n) === -1) out.push(n);
    }
    return out;
  }

  /* The lines of a code listing, as the renderer numbers them. */
  function codeLines(text) { return String(text).replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n"); }

  validate.inline = inline;
  validate.mdBlocks = mdBlocks;
  validate.lineSet = lineSet;
  validate.codeLines = codeLines;

  // ---- view-specific rules: mirror references/schema.md exactly ----------
  function checkRoot(data, error, warn) {
    var ctx = { error: error, warn: warn, sectionIds: {}, links: [], visuals: 0 };
    requireString(data, "title", "$", 1, 120, error);
    optString(data, "subtitle", "$", 200, error);
    if (requireString(data, "inShort", "$", 1, 400, error)) {
      text(ctx, data.inShort, "inShort");
      if (data.inShort.length > 280) warn("inShort", "is " + data.inShort.length + " characters; the ten-second point reads best under 280");
    }
    if (!requireArray(data, "sections", "$", 1, 30, error)) return;
    data.sections.forEach(function (s, i) {
      var p = "sections[" + i + "]";
      if (!isObject(s)) { error(p, "must be an object, got " + describe(s)); return; }
      if (requireId(s, "id", p, error)) {
        if (ctx.sectionIds[s.id]) error(p + ".id", "duplicate section id " + describe(s.id));
        ctx.sectionIds[s.id] = true;
      }
    });
    data.sections.forEach(function (s, i) {
      var p = "sections[" + i + "]";
      if (!isObject(s)) return;
      requireString(s, "title", p, 1, 80, error);
      if (optString(s, "lede", p, 240, error)) text(ctx, s.lede, p + ".lede");
      if (!requireArray(s, "blocks", p, 1, 20, error)) return;
      s.blocks.forEach(function (b, j) { checkBlock(ctx, b, p + ".blocks[" + j + "]"); });
    });
    ctx.links.forEach(function (l) {
      if (l.href.charAt(0) === "#" && !ctx.sectionIds[l.href.slice(1)]) error(l.path, "link " + describe(l.href) + " does not match a section id");
    });
    if (data.sections.length < 2) warn("sections", "only 1 section; an explainer page usually has 3 or more");
    if (!ctx.visuals) warn("sections", "no diagram, story or chart on the page; this view is for explanations that need visuals");
    if (ctx.visuals > 60) warn("sections", ctx.visuals + " diagrams, stories and charts; split the page");
  }

  /* inline mark-up in a field: every link needs a safe href; "#id" links are checked against the section ids at the end */
  function text(ctx, s, path) {
    var stripped = String(s).replace(/```[\s\S]*?```/g, ""), toks = inline(stripped);
    for (var i = 0; i < toks.length; i++) {
      if (toks[i].t !== "a") continue;
      if (!HREF_RE.test(toks[i].href)) ctx.error(path, "link " + describe(toks[i].s) + " has href " + describe(toks[i].href) + "; use https:, http:, mailto: or #section-id");
      else ctx.links.push({ path: path, href: toks[i].href });
    }
  }
  function optText(ctx, obj, key, parent, max) {
    if (optString(obj, key, parent, max, ctx.error)) text(ctx, obj[key], join(parent, key));
  }
  function reqText(ctx, obj, key, parent, max) {
    if (requireString(obj, key, parent, 1, max, ctx.error)) { text(ctx, obj[key], join(parent, key)); return true; }
    return false;
  }

  function checkBlock(ctx, b, p) {
    var error = ctx.error;
    if (!isObject(b)) { error(p, "must be an object, got " + describe(b)); return; }
    if (!requireEnum(b, "type", p, BLOCKS, error)) return;
    switch (b.type) {
      case "prose": reqText(ctx, b, "text", p, 4000); break;
      case "takeaway": reqText(ctx, b, "text", p, 400); break;
      case "diagram": ctx.visuals++; checkDiagram(ctx, b, p, false); break;
      case "story": ctx.visuals++; checkDiagram(ctx, b, p, true); break;
      case "chart": ctx.visuals++; checkChart(ctx, b, p); break;
      case "stats":
        optString(b, "title", p, 120, error); provenance(ctx, b, p);
        if (requireArray(b, "items", p, 2, 6, error)) b.items.forEach(function (it, i) {
          var q = p + ".items[" + i + "]";
          if (!isObject(it)) { error(q, "must be an object, got " + describe(it)); return; }
          requireString(it, "label", q, 1, 40, error); requireString(it, "value", q, 1, 16, error);
          optString(it, "delta", q, 24, error); optText(ctx, it, "note", q, 80); optEnum(it, "tone", q, TONES, error);
        });
        break;
      case "table":
        optString(b, "title", p, 120, error); optBool(b, "wide", p, error);
        var cols = requireArray(b, "columns", p, 2, 6, error);
        if (cols) b.columns.forEach(function (c, i) { if (typeof c !== "string" || !c.trim() || c.length > 40) error(p + ".columns[" + i + "]", "must be a non-empty string of at most 40 characters, got " + describe(c)); });
        if (requireArray(b, "rows", p, 1, 20, error)) b.rows.forEach(function (r, i) {
          var q = p + ".rows[" + i + "]";
          if (!isObject(r)) { error(q, "must be an object, got " + describe(r)); return; }
          requireString(r, "label", q, 1, 60, error);
          if (!requireArray(r, "cells", q, 1, 5, error)) return;
          if (cols && r.cells.length !== b.columns.length - 1) error(q + ".cells", "has " + r.cells.length + " cell(s); expected " + (b.columns.length - 1) + " (one per column after the first)");
          r.cells.forEach(function (c, k) {
            var cp = q + ".cells[" + k + "]";
            if (typeof c === "string") { if (c.length > 200) error(cp, "must be at most 200 characters, got " + c.length); else text(ctx, c, cp); }
            else if (isObject(c)) { reqText(ctx, c, "text", cp, 200); optEnum(c, "tone", cp, TONES, error); }
            else error(cp, "must be a string or an object {text, tone}, got " + describe(c));
          });
        });
        break;
      case "grid":
        optString(b, "title", p, 120, error); optBool(b, "wide", p, error);
        if (requireArray(b, "cells", p, 2, 12, error)) b.cells.forEach(function (c, i) {
          var q = p + ".cells[" + i + "]";
          if (!isObject(c)) { error(q, "must be an object, got " + describe(c)); return; }
          requireString(c, "title", q, 1, 50, error); reqText(ctx, c, "text", q, 240);
          optString(c, "tag", q, 16, error); optEnum(c, "tone", q, TONES, error);
        });
        break;
      case "beforeAfter":
        optString(b, "title", p, 120, error);
        ["before", "after"].forEach(function (side) {
          var q = p + "." + side, o = b[side];
          if (!isObject(o)) { error(q, "must be an object, got " + describe(o)); return; }
          requireString(o, "title", q, 1, 60, error);
          if (requireArray(o, "points", q, 1, 8, error)) o.points.forEach(function (pt, i) {
            if (typeof pt !== "string" || !pt.trim() || pt.length > 200) error(q + ".points[" + i + "]", "must be a non-empty string of at most 200 characters, got " + describe(pt));
            else text(ctx, pt, q + ".points[" + i + "]");
          });
        });
        break;
      case "copy": checkCopy(ctx, b, p); break;
      case "alts":
        optBool(b, "cols", p, error);
        if (requireArray(b, "items", p, 2, 4, error)) b.items.forEach(function (it, i) {
          var q = p + ".items[" + i + "]";
          if (!isObject(it)) { error(q, "must be an object, got " + describe(it)); return; }
          requireString(it, "title", q, 1, 60, error); reqText(ctx, it, "text", q, 800);
          if (it.copy !== undefined) { if (isObject(it.copy)) checkCopy(ctx, it.copy, q + ".copy"); else error(q + ".copy", "must be an object {text, label}, got " + describe(it.copy)); }
        });
        break;
      case "details":
        requireString(b, "summary", p, 1, 100, error); optString(b, "hint", p, 60, error); reqText(ctx, b, "text", p, 3000);
        break;
      case "glossary":
        if (requireArray(b, "terms", p, 1, 30, error)) b.terms.forEach(function (t, i) {
          var q = p + ".terms[" + i + "]";
          if (!isObject(t)) { error(q, "must be an object, got " + describe(t)); return; }
          requireString(t, "term", q, 1, 40, error); reqText(ctx, t, "definition", q, 300); optString(t, "source", q, 100, error);
        });
        break;
      case "sources":
        if (requireArray(b, "items", p, 1, 12, error)) b.items.forEach(function (it, i) {
          var q = p + ".items[" + i + "]";
          if (!isObject(it)) { error(q, "must be an object, got " + describe(it)); return; }
          requireString(it, "quote", q, 1, 600, error); requireString(it, "title", q, 1, 120, error); optText(ctx, it, "note", q, 240);
          if (it.href !== undefined && (typeof it.href !== "string" || !/^https?:\/\/[^\s]+$/.test(it.href))) error(q + ".href", "must be an http: or https: URL, got " + describe(it.href));
        });
        break;
    }
  }

  function checkCopy(ctx, c, p) {
    requireString(c, "text", p, 1, 4000, ctx.error);
    optString(c, "label", p, 60, ctx.error);
  }

  /* numbers need a home: a source, or the word illustrative */
  function provenance(ctx, b, p) {
    optBool(b, "illustrative", p, ctx.error);
    optString(b, "source", p, 160, ctx.error);
    if (b.illustrative !== true && !b.source) ctx.warn(p, "numbers with no `source` and no `illustrative: true`; say where they come from");
  }

  function checkChart(ctx, b, p) {
    var error = ctx.error;
    requireString(b, "title", p, 1, 120, error);
    optString(b, "unit", p, 12, error); optBool(b, "wide", p, error); optText(ctx, b, "takeaway", p, 300);
    provenance(ctx, b, p);
    if (!requireEnum(b, "chart", p, CHARTS, error)) return;
    function labels(key, min, max) {
      if (!requireArray(b, key, p, min, max, error)) return 0;
      b[key].forEach(function (c, i) { if (typeof c !== "string" || !c.trim() || c.length > 30) error(p + "." + key + "[" + i + "]", "must be a non-empty string of at most 30 characters, got " + describe(c)); });
      return b[key].length;
    }
    /* line x: all strings (evenly spaced points) or all finite numbers in increasing order (a linear scale) */
    function xAxis() {
      if (!requireArray(b, "x", p, 2, 24, error)) return 0;
      var numeric = typeof b.x[0] === "number", prev = null;
      b.x.forEach(function (v, i) {
        var q = p + ".x[" + i + "]", isNum = typeof v === "number" && isFinite(v), isStr = typeof v === "string" && v.trim().length > 0 && v.length <= 30;
        if (!isNum && !isStr) { error(q, "must be a non-empty string of at most 30 characters or a finite number, got " + describe(v)); return; }
        if (isNum !== numeric) { error(q, "must be a " + (numeric ? "number" : "string") + " like the first x value, got " + describe(v) + "; give all strings or all numbers"); return; }
        if (isNum) { if (prev !== null && v <= prev) error(q, "must be greater than the x value before it (" + prev + "), got " + v); prev = v; }
      });
      return b.x.length;
    }
    function series(n, nonNegative) {
      if (!requireArray(b, "series", p, 1, 6, error)) return;
      b.series.forEach(function (s, i) {
        var q = p + ".series[" + i + "]";
        if (!isObject(s)) { error(q, "must be an object, got " + describe(s)); return; }
        requireString(s, "label", q, 1, 40, error);
        if (!requireArray(s, "values", q, 1, 24, error)) return;
        if (n && s.values.length !== n) error(q + ".values", "has " + s.values.length + " value(s); expected " + n + " (one per label)");
        s.values.forEach(function (v, k) {
          if (typeof v !== "number" || !isFinite(v)) error(q + ".values[" + k + "]", "must be a number, got " + describe(v));
          else if (nonNegative && v < 0) error(q + ".values[" + k + "]", "must be 0 or more in a bar chart, got " + v);
        });
      });
    }
    if (b.chart === "bar") { series(labels("categories", 1, 12), true); optBool(b, "stacked", p, error); }
    else if (b.chart === "line") { series(xAxis(), false); optBool(b, "area", p, error); }
    else {
      optString(b, "total", p, 20, error);
      if (requireArray(b, "slices", p, 2, 6, error)) b.slices.forEach(function (s, i) {
        var q = p + ".slices[" + i + "]";
        if (!isObject(s)) { error(q, "must be an object, got " + describe(s)); return; }
        requireString(s, "label", q, 1, 40, error);
        if (typeof s.value !== "number" || !isFinite(s.value) || s.value <= 0) error(q + ".value", "must be a number above 0, got " + describe(s.value));
      });
    }
  }

  function look(o, p, error, tones) {
    optEnum(o, "kind", p, KINDS, error); optEnum(o, "tone", p, tones || DTONES, error); optEnum(o, "style", p, STYLES, error);
  }

  /* objects with unique kebab-case ids; returns the id set, and adds every id to `taken` */
  function idList(list, p, what, taken, error) {
    var ids = {};
    list.forEach(function (x, i) {
      var q = p + "[" + i + "]";
      if (!isObject(x)) { error(q, "must be an object, got " + describe(x)); return; }
      if (!requireId(x, "id", q, error)) return;
      if (taken[x.id]) error(q + ".id", "duplicate id " + describe(x.id) + " in this diagram");
      taken[x.id] = what; ids[x.id] = true;
    });
    return ids;
  }

  function checkEdges(b, p, key, prefix, ends, endWhat, taken, error, each) {
    if (b[key] === undefined) return;
    if (!requireArray(b, key, p, 0, 400, error)) return;
    b[key].forEach(function (e, i) {
      var q = p + "." + key + "[" + i + "]";
      if (!isObject(e)) { error(q, "must be an object, got " + describe(e)); return; }
      ["from", "to"].forEach(function (end) {
        if (typeof e[end] !== "string") error(q + "." + end, "must be a string, got " + describe(e[end]));
        else if (!ends[e[end]]) error(q + "." + end, endWhat + " id " + describe(e[end]) + " is not defined in " + (endWhat === "lane" ? "lanes" : "nodes"));
      });
      look(e, q, error);
      var id = e.id;
      if (id !== undefined) {
        if (requireId(e, "id", q, error)) { if (taken[id]) error(q + ".id", "duplicate id " + describe(id) + " in this diagram"); taken[id] = "link"; }
      } else {
        id = prefix + (i + 1);
        if (taken[id] && taken[id] !== "link") error(q, "its default id " + describe(id) + " is taken; give it an `id`");
        taken[id] = "link";
      }
      if (each) each(e, q);
    });
  }

  function checkDiagram(ctx, b, p, story) {
    var error = ctx.error, warn = ctx.warn, taken = {};
    requireString(b, "title", p, 1, 120, error);
    optBool(b, "wide", p, error); optText(ctx, b, "takeaway", p, 300);
    if (b.legend !== undefined && requireArray(b, "legend", p, 1, 8, error)) b.legend.forEach(function (it, i) {
      var q = p + ".legend[" + i + "]";
      if (!isObject(it)) { error(q, "must be an object, got " + describe(it)); return; }
      requireString(it, "label", q, 1, 40, error); look(it, q, error);
    });
    if (!requireEnum(b, "diagram", p, DIAGRAMS, error)) return;
    var kind = b.diagram, lineNums = null;

    if (kind === "flow") {
      optEnum(b, "direction", p, ["right", "down"], error);
      var lanes = null;
      if (b.lanes !== undefined && requireArray(b, "lanes", p, 1, 6, error)) {
        lanes = idList(b.lanes, p + ".lanes", "lane", taken, error);
        b.lanes.forEach(function (l, i) { if (isObject(l)) requireString(l, "label", p + ".lanes[" + i + "]", 1, 40, error); });
      }
      if (requireArray(b, "nodes", p, 1, 30, error)) {
        var nodes = idList(b.nodes, p + ".nodes", "node", taken, error);
        b.nodes.forEach(function (n, i) {
          var q = p + ".nodes[" + i + "]";
          if (!isObject(n)) return;
          requireString(n, "label", q, 1, 60, error); optString(n, "sub", q, 40, error); optString(n, "note", q, 240, error);
          look(n, q, error); optEnum(n, "change", q, CHANGES, error);
          if (n.rank !== undefined && (typeof n.rank !== "number" || n.rank % 1 !== 0 || n.rank < 0 || n.rank > 30)) error(q + ".rank", "must be an integer from 0 to 30, got " + describe(n.rank));
          if (lanes && n.lane === undefined) error(q + ".lane", "is missing; this diagram has lanes, so every node names one");
          else if (n.lane !== undefined && !(lanes && lanes[n.lane])) error(q + ".lane", "lane id " + describe(n.lane) + " is not defined in lanes");
          if (typeof n.label === "string" && n.label.length > 36) warn(q + ".label", "is " + n.label.length + " characters; keep box text to about 1-6 words and move detail to `note`");
        });
        checkEdges(b, p, "edges", "e", nodes, "node", taken, error, function (e, q) {
          optString(e, "label", q, 40, error); optEnum(e, "change", q, CHANGES, error);
        });
        if (b.nodes.length > 20) warn(p + ".nodes", b.nodes.length + " boxes; one diagram answers one question, so split it or make it a story with levels");
      }
    } else if (kind === "sequence") {
      if (requireArray(b, "lanes", p, 2, 8, error)) {
        var parties = idList(b.lanes, p + ".lanes", "lane", taken, error);
        b.lanes.forEach(function (l, i) {
          var q = p + ".lanes[" + i + "]";
          if (!isObject(l)) return;
          requireString(l, "label", q, 1, 40, error); optString(l, "note", q, 240, error); optEnum(l, "tone", q, DTONES, error);
        });
        if (requireArray(b, "messages", p, 1, 24, error)) {
          checkEdges(b, p, "messages", "m", parties, "lane", taken, error, function (m, q) {
            requireString(m, "label", q, 1, 60, error); optString(m, "note", q, 80, error);
          });
          if (b.messages.length > 16) warn(p + ".messages", b.messages.length + " messages; split the sequence or make it a story with levels");
        }
      }
    } else if (kind === "layers") {
      var layers = null;
      if (requireArray(b, "layers", p, 1, 5, error)) {
        layers = idList(b.layers, p + ".layers", "layer", taken, error);
        b.layers.forEach(function (l, i) { if (isObject(l)) requireString(l, "label", p + ".layers[" + i + "]", 1, 40, error); });
      }
      if (requireArray(b, "nodes", p, 1, 20, error)) {
        var boxes = idList(b.nodes, p + ".nodes", "node", taken, error);
        b.nodes.forEach(function (n, i) {
          var q = p + ".nodes[" + i + "]";
          if (!isObject(n)) return;
          requireString(n, "label", q, 1, 30, error); optString(n, "sub", q, 30, error); optString(n, "note", q, 240, error);
          optEnum(n, "tone", q, DTONES, error); optBool(n, "dashed", q, error);
          if (typeof n.layer !== "string" || !(layers && layers[n.layer])) error(q + ".layer", "layer id " + describe(n.layer) + " is not defined in layers");
          if (n.size !== undefined && (typeof n.size !== "number" || !(n.size > 0))) error(q + ".size", "must be a number above 0, got " + describe(n.size));
          if (typeof n.label === "string" && n.label.length > 22) warn(q + ".label", "is long for a layer box; keep it under about 22 characters");
        });
        checkEdges(b, p, "edges", "e", boxes, "node", taken, error, function (e, q) {
          if (e.weight !== undefined && (typeof e.weight !== "number" || !(e.weight > 0))) error(q + ".weight", "must be a number above 0, got " + describe(e.weight));
        });
      }
    } else if (kind === "matrix" || kind === "graph") {
      if (kind === "matrix") optEnum(b, "order", p, ["auto", "group", "input"], error); else optBool(b, "live", p, error);
      if (requireArray(b, "nodes", p, 2, kind === "matrix" ? 60 : 40, error)) {
        var parts = idList(b.nodes, p + ".nodes", "node", taken, error), groupsUsed = {};
        b.nodes.forEach(function (n, i) {
          var q = p + ".nodes[" + i + "]";
          if (!isObject(n)) return;
          requireString(n, "label", q, 1, 40, error); optString(n, "sub", q, 40, error); optString(n, "note", q, 240, error);
          optEnum(n, "tone", q, DTONES, error);
          if (n.group !== undefined) { if (requireId(n, "group", q, error)) groupsUsed[n.group] = true; }
          if (n.size !== undefined && (typeof n.size !== "number" || !(n.size > 0))) error(q + ".size", "must be a number above 0, got " + describe(n.size));
        });
        if (requireArray(b, "edges", p, 1, kind === "matrix" ? 400 : 120, error)) checkEdges(b, p, "edges", "e", parts, "node", taken, error, function (e, q) { optString(e, "label", q, 40, error); });
        if (b.groups !== undefined && requireArray(b, "groups", p, 1, 12, error)) {
          var seen = {};
          b.groups.forEach(function (g, i) {
            var q = p + ".groups[" + i + "]";
            if (!isObject(g)) { error(q, "must be an object, got " + describe(g)); return; }
            if (requireId(g, "id", q, error)) {
              if (seen[g.id]) error(q + ".id", "duplicate group id " + describe(g.id));
              seen[g.id] = true;
              if (!groupsUsed[g.id]) error(q + ".id", "group id " + describe(g.id) + " is not used by any node");
            }
            requireString(g, "label", q, 1, 40, error); optText(ctx, g, "info", q, 400);
          });
        }
      }
    } else if (kind === "tree") {
      var count = 0;
      optString(b, "unit", p, 12, error);
      var walk = function (n, q, depth) {
        if (!isObject(n)) { error(q, "must be an object, got " + describe(n)); return; }
        count++;
        requireString(n, "label", q, 1, 40, error); optString(n, "sub", q, 40, error); optString(n, "note", q, 240, error);
        optEnum(n, "tone", q, DTONES, error);
        if (n.id !== undefined && requireId(n, "id", q, error)) { if (taken[n.id]) error(q + ".id", "duplicate id " + describe(n.id) + " in this diagram"); taken[n.id] = "node"; }
        if (n.size !== undefined && (typeof n.size !== "number" || !(n.size >= 0))) error(q + ".size", "must be a number, 0 or more, got " + describe(n.size));
        if (n.children !== undefined && requireArray(n, "children", q, 1, 40, error)) {
          if (depth >= 6) error(q + ".children", "is nested deeper than 6 levels below the root");
          else n.children.forEach(function (c, i) { walk(c, q + ".children[" + i + "]", depth + 1); });
        }
      };
      walk(b.root, p + ".root", 0);
      if (count > 300) error(p + ".root", "has " + count + " nodes; a tree holds at most 300");
    } else if (kind === "code") {
      if (!isObject(b.code)) error(p + ".code", "must be an object, got " + describe(b.code));
      else {
        var c = b.code, q = p + ".code", start = 1;
        optEnum(c, "lang", q, LANGS, error); optString(c, "file", q, 80, error);
        if (c.start !== undefined) { if (typeof c.start !== "number" || c.start % 1 !== 0 || c.start < 1) error(q + ".start", "must be an integer of 1 or more, got " + describe(c.start)); else start = c.start; }
        if (requireString(c, "text", q, 1, 6000, error)) {
          var n = codeLines(c.text).length;
          if (n > 80) error(q + ".text", "has " + n + " lines; walk through one function of at most 80 lines, not a file");
          lineNums = { from: start, to: start + n - 1 };
          if (c.highlight !== undefined) checkLines(c.highlight, q + ".highlight", lineNums, error);
        }
      }
    } else {
      optString(b, "unit", p, 12, error);
      if (requireArray(b, "spans", p, 1, 40, error)) {
        var spans = idList(b.spans, p + ".spans", "span", taken, error), parentOf = {};
        b.spans.forEach(function (s, i) {
          var q = p + ".spans[" + i + "]";
          if (!isObject(s)) return;
          requireString(s, "label", q, 1, 40, error); optString(s, "sub", q, 40, error); optString(s, "note", q, 240, error);
          optEnum(s, "tone", q, DTONES, error);
          var okStart = typeof s.start === "number" && isFinite(s.start);
          if (!okStart) error(q + ".start", "must be a number, got " + describe(s.start));
          if ((s.end === undefined) === (s.duration === undefined)) error(q, "give exactly one of `end` and `duration`");
          else if (s.end !== undefined) {
            if (typeof s.end !== "number" || !isFinite(s.end)) error(q + ".end", "must be a number, got " + describe(s.end));
            else if (okStart && s.end < s.start) error(q + ".end", "span ends (" + s.end + ") before it starts (" + s.start + ")");
          } else if (typeof s.duration !== "number" || !(s.duration >= 0) || !isFinite(s.duration)) error(q + ".duration", "must be a number, 0 or more, got " + describe(s.duration));
          if (s.parent !== undefined) {
            if (typeof s.parent !== "string" || !spans[s.parent]) error(q + ".parent", "span id " + describe(s.parent) + " is not defined in spans");
            else if (typeof s.id === "string") parentOf[s.id] = s.parent;
          }
        });
        b.spans.forEach(function (s, i) {
          if (!isObject(s) || typeof s.id !== "string") return;
          var at = s.id, hops = 0;
          while (parentOf[at] && hops <= b.spans.length) { at = parentOf[at]; hops++; }
          if (hops > b.spans.length) error(p + ".spans[" + i + "].parent", "the parents of span " + describe(s.id) + " form a loop");
        });
      }
      if (b.marks !== undefined && requireArray(b, "marks", p, 1, 8, error)) b.marks.forEach(function (m, i) {
        var q = p + ".marks[" + i + "]";
        if (!isObject(m)) { error(q, "must be an object, got " + describe(m)); return; }
        if (typeof m.at !== "number" || !isFinite(m.at)) error(q + ".at", "must be a number, got " + describe(m.at));
        requireString(m, "label", q, 1, 40, error);
      });
    }

    // ---- story: steps or levels walk the diagram
    var hasSteps = b.steps !== undefined, hasLevels = b.levels !== undefined;
    if (!story) {
      if (hasSteps || hasLevels || b.stepper !== undefined) error(p, "`steps`, `levels` and `stepper` belong to a block of type \"story\"");
      return;
    }
    optEnum(b, "stepper", p, STEPPERS, error);
    if (hasSteps === hasLevels) { error(p, "a story needs exactly one of `steps` and `levels`"); return; }
    var checkSteps = function (list, q) {
      list.forEach(function (s, i) {
        var sp = q + "[" + i + "]";
        if (!isObject(s)) { error(sp, "must be an object, got " + describe(s)); return; }
        requireString(s, "title", sp, 1, 80, error);
        optText(ctx, s, "what", sp, 300); optText(ctx, s, "why", sp, 300); optText(ctx, s, "body", sp, 1200);
        if (s.code !== undefined) {
          if (!isObject(s.code)) error(sp + ".code", "must be an object {text, lang}, got " + describe(s.code));
          else { requireString(s.code, "text", sp + ".code", 1, 2000, error); optEnum(s.code, "lang", sp + ".code", LANGS, error); }
        }
        if (kind === "code") {
          if (s.focus !== undefined) error(sp + ".focus", "a code story lights lines; use `lines`, for example \"12-14\"");
          if (s.lines !== undefined && lineNums) checkLines(s.lines, sp + ".lines", lineNums, error);
        } else {
          if (s.lines !== undefined) error(sp + ".lines", "only a code story has `lines`; use `focus` with ids");
          if (s.focus !== undefined && requireArray(s, "focus", sp, 1, 30, error)) s.focus.forEach(function (id, k) {
            if (typeof id !== "string" || !taken[id]) error(sp + ".focus[" + k + "]", "id " + describe(id) + " is not defined in this diagram");
          });
        }
      });
    };
    if (hasSteps) { if (requireArray(b, "steps", p, 1, 20, error)) checkSteps(b.steps, p + ".steps"); }
    else if (!isObject(b.levels)) error(p + ".levels", "must be an object, got " + describe(b.levels));
    else {
      var keys = Object.keys(b.levels);
      if (!keys.length) error(p + ".levels", "must have at least one of " + LEVELS.join(", "));
      keys.forEach(function (k) {
        if (LEVELS.indexOf(k) === -1) error(p + ".levels." + k, "unknown level; use one of " + LEVELS.join(", "));
        else if (requireArray(b.levels, k, p + ".levels", 1, 20, error)) checkSteps(b.levels[k], p + ".levels." + k);
      });
    }
  }

  function checkLines(v, path, range, error) {
    var set = lineSet(v);
    if (!set) { error(path, "must be line numbers such as \"12-14\" or \"3-5,8\", got " + describe(v)); return; }
    for (var i = 0; i < set.length; i++) if (set[i] < range.from || set[i] > range.to) {
      error(path, "line " + set[i] + " is not in the listing (lines " + range.from + "–" + range.to + ")");
      return;
    }
  }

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

  // ---- extra helpers this view needs --------------------------------------
  function isObject(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }
  function optString(obj, key, parent, max, error) {
    if (obj[key] === undefined) return false;
    return requireString(obj, key, parent, 1, max, error);
  }
  function optBool(obj, key, parent, error) {
    if (obj[key] !== undefined && typeof obj[key] !== "boolean") error(join(parent, key), "must be true or false, got " + describe(obj[key]));
  }
  function requireEnum(obj, key, parent, list, error) {
    if (list.indexOf(obj[key]) === -1) { error(join(parent, key), "must be one of " + list.join(", ") + "; got " + describe(obj[key])); return false; }
    return true;
  }
  function optEnum(obj, key, parent, list, error) {
    if (obj[key] === undefined) return true;
    return requireEnum(obj, key, parent, list, error);
  }
  function requireId(obj, key, parent, error) {
    var v = obj[key];
    if (typeof v !== "string" || !ID_RE.test(v) || v.length > 40) { error(join(parent, key), "must be a lowercase kebab-case id of at most 40 characters, got " + describe(v)); return false; }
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
