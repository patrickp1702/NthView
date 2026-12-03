#!/usr/bin/env node
/* NthView — standalone HTML assembler
 *
 * Builds the one-file output exactly as AGENTS.md §6 prescribes: the view's
 * CDN library tags (from NthView.libs), the JSON with "<" escaped as <,
 * validate.js and view.js inlined verbatim, then, in a view with engines
 * (AGENTS.md §5.6), the one assets/engine-<name>.js its data names, and the
 * bootstrap call. With --voice, the narration voice block follows the data
 * block (AGENTS.md §6.1, scripts/build-voice.js). An
 * optional extra block (the lesson bar, see scripts/build-lesson.js) may be
 * appended after the bootstrap script.
 *
 * Usage:
 *   node scripts/build-html.js <view-dir> <data.json> <out.html>
 *   node scripts/build-html.js <view-dir> --example <out.html>   # data from references/complete-example.md
 *   add --voice to either form to embed a spoken narration track (scripts/build-voice.js, AGENTS.md §6.1)
 *
 * As a module: require("./build-html.js").assemble(viewDir, data, { extraBody })
 * returns { html, errors, warnings, libs, engine }.
 *
 * The data is validated first; the file is not written when it is invalid.
 * Exit codes: 0 ok, 1 invalid data or missing file, 2 usage error.
 */
"use strict";
var fs = require("fs");
var path = require("path");

function loadView(viewDir) {
  viewDir = path.resolve(viewDir);
  var files = {
    validate: path.join(viewDir, "scripts", "validate.js"),
    view: path.join(viewDir, "assets", "view.js"),
    schema: path.join(viewDir, "references", "schema.md")
  };
  [files.validate, files.view].forEach(function (f) {
    if (!fs.existsSync(f)) throw new Error("missing " + path.relative(process.cwd(), f));
  });
  var assets = path.join(viewDir, "assets");
  var engines = fs.readdirSync(assets).map(function (f) { var m = f.match(/^engine-([a-z0-9]+)\.js$/); return m ? m[1] : null; }).filter(Boolean).sort();
  return { dir: viewDir, name: path.basename(viewDir), files: files, engines: engines };
}

/* The complete example lives in references/complete-example.md (AGENTS.md §5.1). */
function exampleJson(view) {
  var file = path.join(view.dir, "references", "complete-example.md");
  if (!fs.existsSync(file)) throw new Error("missing " + path.relative(process.cwd(), file));
  var m = fs.readFileSync(file, "utf8").match(/```json\r?\n([\s\S]*?)\r?\n```/);
  if (!m) throw new Error("no ```json block in " + path.relative(process.cwd(), file));
  return m[1];
}

/* Load the view's scripts in Node, validate, and read NthView.libs. */
function assemble(viewDir, data, opts) {
  opts = opts || {};
  var view = typeof viewDir === "string" ? loadView(viewDir) : viewDir;
  var validateApi = require(view.files.validate);
  var result = validateApi.validate(data);
  if (!result.valid) return { html: null, errors: result.errors, warnings: result.warnings, libs: [], engine: null };

  global.window = global;
  delete require.cache[require.resolve(view.files.view)];
  global.NthView = { validate: validateApi.validate };
  require(view.files.view);
  var libs = (global.NthView && global.NthView.libs) || [];
  /* AGENTS.md §5.6: a view with engines inlines the one its data names, after view.js */
  var field = global.NthView && global.NthView.ENGINE_FIELD, engine = null, engineSrc = null;
  if (field) {
    engine = data[field];
    var engineFile = path.join(view.dir, "assets", "engine-" + engine + ".js");
    if (typeof engine !== "string" || !/^[a-z0-9]+$/.test(engine) || !fs.existsSync(engineFile)) {
      return { html: null, errors: [{ path: field, message: "no engine file assets/engine-" + engine + ".js in " + view.name + " (engines: " + view.engines.join(", ") + ")" }], warnings: result.warnings, libs: [], engine: null };
    }
    engineSrc = fs.readFileSync(engineFile, "utf8").replace(/\s+$/, "");
  }
  var libTags = libs.filter(function (l) { return !l.lazy && l.kind !== "module"; }).map(function (l) {   /* on-demand entries get no tag (AGENTS.md §5.4) */
    if (l.kind === "style") return '  <link rel="stylesheet" href="' + l.href + '">';
    return '  <script src="' + l.src + '"></script>';
  }).join("\n");

  var json = JSON.stringify(data, null, 2).replace(/</g, "\\u003c");
  var validateSrc = fs.readFileSync(view.files.validate, "utf8").replace(/\s+$/, "");
  var viewSrc = fs.readFileSync(view.files.view, "utf8").replace(/\s+$/, "");
  var title = String(data.title || view.name).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  var html = [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    '  <meta name="color-scheme" content="light dark">',
    "  <title>" + title + " — NthView</title>",
    "</head>",
    "<body>",
    '  <div id="app"></div>',
    "",
    libTags || null,
    libTags ? "" : null,
    '  <script type="application/json" id="nthview-data">',
    json,
    "  </script>",
    opts.voiceBlock || null,
    "",
    "  <script>",
    validateSrc,
    "  </script>",
    "  <script>",
    viewSrc,
    "  </script>",
    engineSrc === null ? null : "  <script>",
    engineSrc,
    engineSrc === null ? null : "  </script>",
    "  <script>",
    "    (function () {",
    '      var data = JSON.parse(document.getElementById("nthview-data").textContent);',
    '      NthView.build(document.getElementById("app"), data);',
    "    })();",
    "  </script>",
    opts.extraBody || null,
    "</body>",
    "</html>",
    ""
  ].filter(function (line) { return line !== null; }).join("\n");

  return { html: html, errors: [], warnings: result.warnings, libs: libs, engine: engine };
}

module.exports = { assemble: assemble, loadView: loadView, exampleJson: exampleJson };

if (require.main === module) {
  var argv = process.argv.slice(2).filter(function (a) { return a !== "--voice"; }), withVoice = argv.length !== process.argv.length - 2;
  var viewArg = argv[0], dataArg = argv[1], outPath = argv[2];
  if (!viewArg || !dataArg || !outPath) {
    console.error("usage: node scripts/build-html.js <view-dir> <data.json|--example> <out.html> [--voice]");
    process.exit(2);
  }
  var view;
  try { view = loadView(viewArg); } catch (e) { console.error(e.message); process.exit(1); }
  var rawJson;
  try { rawJson = dataArg === "--example" ? exampleJson(view) : fs.readFileSync(path.resolve(dataArg), "utf8"); }
  catch (e) { console.error(e.message); process.exit(1); }
  var data;
  try { data = JSON.parse(rawJson); }
  catch (e) { console.error("$: could not parse JSON (" + e.message + ")"); process.exit(1); }

  var finish = function (voice) {
    var out = assemble(view, data, voice ? { voiceBlock: voice.block } : {});
    out.errors.forEach(function (e) { console.error("error    " + e.path + ": " + e.message); });
    out.warnings.forEach(function (w) { console.error("warning  " + w.path + ": " + w.message); });
    if (!out.html) { console.error("invalid: " + out.errors.length + " error(s); HTML not written"); process.exit(1); }
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(path.resolve(outPath), out.html);
    console.log("wrote " + path.relative(process.cwd(), path.resolve(outPath)) + " (" + out.html.length + " bytes, " + out.libs.length + " CDN librar" + (out.libs.length === 1 ? "y" : "ies") + (out.engine ? ", engine " + out.engine : "") +
      (voice ? ", voice " + voice.clips + " clip" + (voice.clips === 1 ? "" : "s") + " (" + voice.fresh + " new) " + Math.round(voice.seconds) + " s " + voice.lufs.toFixed(1) + " LUFS peak " + voice.peak.toFixed(1) + " dBTP" : "") + ")");
  };
  if (!withVoice) finish(null);
  else {
    /* AGENTS.md §6.1: the view says which strings are spoken; this tool knows no view */
    var api = require(view.files.validate), check = api.validate(data);
    if (!check.valid) finish(null);
    else if (typeof api.validate.narration !== "function") { console.error(view.name + " has no narration to voice (its validate.js defines no validate.narration)"); process.exit(1); }
    else require("./build-voice.js").voiceBlock(api.validate.narration(data)).then(finish, function (e) { console.error("voice: " + e.message); process.exit(1); });
  }
}
