/* NthView — splainer renderer — schemaVersion 1
 * Requires scripts/validate.js to be loaded first.
 *
 * An explainer page: header, "In short", numbered sections of prose and visuals. The page is
 * cheap to open and to scroll because every diagram, story and chart is laid out and drawn
 * only when it comes near the viewport (one IntersectionObserver), once, and the live graph
 * runs only while it is on screen in a visible tab. Authors give meaning; every coordinate
 * is computed here.
 */
(function (root) {
  "use strict";
  var NthView = root.NthView = root.NthView || {};
  var STYLE_ID = "nthview-style";
  var SVGNS = "http://www.w3.org/2000/svg";
  var LAZY = true;             /* draw a visual when it nears the viewport, not when the page opens */
  var LAZY_MARGIN = "700px 0px";

  /* One hue, one meaning: info is "where you are" or what to act on, ok is safe or cheap, warn
     needs attention, bad is a blocker or a failure. Chart series use their own fixed slots
     (--nv-s1..6). Each theme is a selected set of values, not a filter. */
  var LIGHT = "--nv-bg:#F6F7F9;--nv-fg:#2E3540;--nv-muted:#434C58;--nv-faint:#556070;--nv-accent:#1D5AAE;--nv-border:#E4E7EA;--nv-border-2:#EEF1F3;--nv-border-3:#858D99;--nv-error:#A3221A;" +
    "--nv-surface:#FFFFFF;--nv-surface-2:#FBFCFD;--nv-surface-3:#F1F3F5;--nv-info:#1D5AAE;--nv-info-wash:#EDF4FE;--nv-info-edge:#C6DCF3;--nv-info-fill:#2368C9;" +
    "--nv-ok:#1D6A32;--nv-ok-wash:#EDF7F0;--nv-ok-edge:#C6E3D0;--nv-warn:#7F500D;--nv-warn-wash:#FDF4E7;--nv-warn-edge:#EEDDBE;--nv-bad:#A3221A;--nv-bad-wash:#FCEDEB;--nv-bad-edge:#EBC6C2;" +
    "--nv-edge:#7A828E;--nv-node:#B9C0C8;--nv-barc:#D5DADF;--nv-on-fill:#FFFFFF;--nv-bar-bg:rgba(255,255,255,.94);--nv-shadow:0 1px 2px rgba(46,53,64,.05);--nv-shadow-2:0 4px 14px rgba(46,53,64,.12),0 1px 3px rgba(46,53,64,.06);" +
    "--nv-dim:.72;--nv-grid:#8A929E;--nv-axis:#6F7783;--nv-s1:#257de0;--nv-s2:#f47230;--nv-s3:#00b894;--nv-s4:#f2a600;--nv-s5:#ee7fac;--nv-s6:#008a17;color-scheme:light;";
  var DARK = "--nv-bg:#0E0E11;--nv-fg:#EDEDF0;--nv-muted:#A3A3AC;--nv-faint:#8B8B94;--nv-accent:#8B94E2;--nv-border:rgba(255,255,255,.10);--nv-border-2:rgba(255,255,255,.06);--nv-border-3:rgba(255,255,255,.18);--nv-error:#EF6B63;" +
    "--nv-surface:#16161A;--nv-surface-2:#1C1C21;--nv-surface-3:#232329;--nv-info:#8B94E2;--nv-info-wash:rgba(94,106,210,.13);--nv-info-edge:rgba(139,148,226,.35);--nv-info-fill:#5561C9;" +
    "--nv-ok:#3FB760;--nv-ok-wash:rgba(38,161,72,.11);--nv-ok-edge:rgba(63,183,96,.35);--nv-warn:#D4A72C;--nv-warn-wash:rgba(212,167,44,.11);--nv-warn-edge:rgba(212,167,44,.35);--nv-bad:#EF6B63;--nv-bad-wash:rgba(229,83,75,.11);--nv-bad-edge:rgba(239,107,99,.35);" +
    "--nv-edge:#80808B;--nv-node:#4B4B55;--nv-barc:#3A3A43;--nv-on-fill:#0E0E11;--nv-bar-bg:rgba(22,22,26,.94);--nv-shadow:none;--nv-shadow-2:0 6px 20px rgba(0,0,0,.45);" +
    "--nv-dim:.4;--nv-grid:#2A2A31;--nv-axis:#474750;--nv-s1:#338ced;--nv-s2:#e76624;--nv-s3:#00a888;--nv-s4:#d28e05;--nv-s5:#e24d8b;--nv-s6:#0aac23;color-scheme:dark;";
  var TONE_LIST = ["info", "ok", "warn", "bad"];
  /* r(".a,.b", "body"): every class gets the nthview- prefix and every selector the scope of a
     rendered page, so the error panel keeps the base look. */
  function r(sel, body) {
    return sel.split(",").map(function (s) { return ".nthview-splainer[data-theme] " + s.trim().replace(/\.(?=[a-z])/g, ".nthview-"); }).join(",") + "{" + body + "}";
  }
  function tones(fn, withGone) { return TONE_LIST.concat(withGone ? ["gone"] : []).map(function (t) { return fn(t, t === "gone" ? "bad" : t); }).join("\n"); }
  function slots(fn) { return [1, 2, 3, 4, 5, 6].map(fn).join("\n"); }
  var MONO11 = "font:500 12px var(--nv-mono);letter-spacing:.06em;";

  var CSS = [
    ".nthview{--nv-bg:#fff;--nv-fg:#111;--nv-muted:#555;--nv-accent:#2563eb;--nv-border:#ddd;--nv-error:#b91c1c;",
    "  color-scheme:light dark;background:var(--nv-bg);color:var(--nv-fg);",
    "  font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:60rem;margin:0 auto;padding:1rem;box-sizing:border-box}",
    "@media (prefers-color-scheme:dark){.nthview{--nv-bg:#111;--nv-fg:#eee;--nv-muted:#aaa;--nv-accent:#60a5fa;--nv-border:#333;--nv-error:#f87171}}",
    ".nthview *{box-sizing:border-box}",
    ".nthview :focus-visible{outline:3px solid var(--nv-accent);outline-offset:2px}",
    ".nthview-error-panel{border:2px solid var(--nv-error);border-radius:.5rem;padding:1rem}",
    ".nthview-error-panel h2{margin:0 0 .5rem;color:var(--nv-error)}",
    ".nthview-error-panel code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace}",
    /* ---- view-specific styles below, every class prefixed nthview- ---- */
    /* tokens: set only on a rendered page ([data-theme]), so the error panel keeps the base look */
    ".nthview-splainer[data-theme]{" + LIGHT + "--nv-sans:\"IBM Plex Sans\",ui-sans-serif,system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;--nv-mono:\"IBM Plex Mono\",ui-monospace,\"SF Mono\",Menlo,monospace;--nv-col:720px;" +
      "max-width:none;margin:0;padding:0;min-height:100vh;font:17px/1.62 var(--nv-sans);overflow-wrap:break-word}",
    "@media (prefers-color-scheme:dark){.nthview-splainer[data-theme=\"auto\"]{" + DARK + "}}",
    ".nthview-splainer[data-theme=\"dark\"]{" + DARK + "}",
    ".nthview-splainer[data-width=\"wide\"]{--nv-col:1040px}",
    ".nthview-splainer[data-width=\"full\"]{--nv-col:1640px}",
    r("a", "color:var(--nv-accent);text-underline-offset:2px"),
    r("code", "font-family:var(--nv-mono);font-size:max(12px,.88em);background:var(--nv-surface-3);border-radius:4px;padding:1px 5px"),
    r("pre code", "font:inherit;background:none;padding:0"),
    r("button", "font-family:inherit"),
    r(".sr", "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;margin:-1px;padding:0"),

    /* bar, rail, column */
    r(".bar", "position:sticky;top:0;z-index:30;background:var(--nv-bar-bg);border-bottom:1px solid var(--nv-border)"),
    r(".bar-in", "display:flex;align-items:center;gap:12px;padding:8px 16px;min-height:50px"),
    r(".bar-title", "flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600;font-size:14px"),
    r(".read-count", "font:500 12px var(--nv-mono);color:var(--nv-muted);white-space:nowrap"),
    r(".tools", "display:flex;gap:8px;align-items:center;margin-left:auto;flex:none"),
    r(".progress", "height:2px"),
    r(".progress i", "display:block;height:100%;background:var(--nv-accent);transform-origin:0 50%;transform:scaleX(0)"),
    r(".btn,.restart,.gx-btn", "font:500 13px var(--nv-sans);padding:5px 10px;border:1px solid var(--nv-border-3);border-radius:6px;background:var(--nv-surface);color:var(--nv-fg);cursor:pointer;white-space:nowrap"),
    r(".btn:hover,.restart:hover,.gx-btn:hover", "background:var(--nv-surface-3)"),
    r(".btn:disabled", "opacity:.45;cursor:default"),
    r(".btn-go,.btn-go:hover", "background:var(--nv-info-fill);border-color:var(--nv-info-fill);color:#fff"),
    r(".seg", "display:inline-flex;border:1px solid var(--nv-border-3);border-radius:6px;overflow:hidden;flex:none"),
    r(".seg button", "font:500 12.5px var(--nv-sans);padding:5px 10px;border:0;background:var(--nv-surface);color:var(--nv-muted);cursor:pointer"),
    r(".seg button + button", "border-left:1px solid var(--nv-border-3)"),
    r(".seg button[aria-pressed=\"true\"]", "background:var(--nv-info-wash);color:var(--nv-fg);box-shadow:inset 0 -2px 0 var(--nv-accent)"),
    r(".layout", "display:grid;grid-template-columns:minmax(0,1fr)"),
    r(".rail", "display:none;font-size:14px"),
    r(".rail-h", MONO11 + "text-transform:uppercase;color:var(--nv-faint);padding:0 8px 6px"),
    r(".rail ol", "list-style:none;margin:0;padding:0"),
    r(".rail a", "display:flex;gap:8px;align-items:baseline;padding:6px 8px;border-radius:6px;color:var(--nv-muted);text-decoration:none;line-height:1.35"),
    r(".rail a:hover", "background:var(--nv-surface-3);color:var(--nv-fg)"),
    r(".rail a[aria-current]", "background:var(--nv-info-wash);color:var(--nv-fg);font-weight:500"),
    r(".rail-n", "font:500 12px var(--nv-mono);color:var(--nv-faint)"),
    r(".rail-t", "flex:1;min-width:0"),
    r(".rail-tick", "color:var(--nv-ok);font-size:12px;width:1em;flex:none"),
    ".nthview-splainer[data-theme].nthview-rail-open .nthview-rail{display:block;position:fixed;top:56px;left:8px;width:min(340px,calc(100vw - 16px));max-height:70vh;overflow:auto;z-index:40;background:var(--nv-surface);border:1px solid var(--nv-border-3);border-radius:10px;box-shadow:var(--nv-shadow-2);padding:12px 8px}",
    "@media (min-width:1100px){" + r(".layout", "grid-template-columns:236px minmax(0,1fr)") + r(".contents-btn", "display:none") +
      ".nthview-splainer[data-theme] .nthview-rail,.nthview-splainer[data-theme].nthview-rail-open .nthview-rail{display:block;position:sticky;top:53px;left:auto;width:auto;align-self:start;max-height:calc(100vh - 53px);overflow:auto;padding:28px 8px 28px 16px;background:none;border:0;border-radius:0;box-shadow:none;z-index:auto}}",
    "@media (max-width:899px){" + r(".width-seg", "display:none") + "}",
    "@media (max-width:559px){" + r(".bar-title", "display:none") + "}",
    "@media (max-width:419px){" + r(".read-count", "display:none") + "}",
    r(".doc", "padding:28px 16px 96px;min-width:0"),
    r(".doc > *,.sec > *", "max-width:var(--nv-col);margin-left:auto;margin-right:auto"),
    r(".doc > .sec", "max-width:none"),
    r(".sec > .wide", "max-width:max(var(--nv-col),min(1150px,100%))"),
    r(".title", "font:600 clamp(26px,4.4vw,34px)/1.2 var(--nv-sans);letter-spacing:-.01em;margin-top:12px;margin-bottom:8px"),
    r(".subtitle", "font:400 13.5px/1.5 var(--nv-mono);color:var(--nv-muted);margin-top:0;margin-bottom:0"),
    r(".short", "margin-top:28px"),
    r(".short-k,.ba-k,.gx-k", MONO11 + "text-transform:uppercase;color:var(--nv-faint)"),
    r(".short p", "font-size:clamp(18px,2.6vw,21px);line-height:1.5;margin:6px 0 0"),
    r(".sec", "padding-top:52px;scroll-margin-top:66px"),
    r(".sec h2", "font:600 22px/1.3 var(--nv-sans);margin-top:0;margin-bottom:6px;display:flex;gap:12px;align-items:baseline;outline:none"),
    r(".num", "font:500 13px var(--nv-mono);color:var(--nv-faint);flex:none"),
    r(".lede", "color:var(--nv-muted);margin-top:0;margin-bottom:20px"),
    /* about 75 characters a line: the block keeps the column, its right padding trims the measure */
    r(".sec > .lede,.sec > .prose,.sec > .takeaway,.short p", "padding-right:max(0px,calc(var(--nv-col) - 60ch))"),
    r(".sec > * + *", "margin-top:16px"),
    r(".sec > .lede,.sec > h2 + *", "margin-top:0"),
    r(".sec-end", "height:1px;margin-top:0"),
    r(".end", "margin-top:64px;padding-top:20px;border-top:1px solid var(--nv-border);font-size:15.5px;color:var(--nv-muted)"),
    r(".end-text", "margin:0 0 8px"),
    r(".end-list", "list-style:none;margin:0 0 8px;padding:0;display:flex;flex-wrap:wrap;gap:6px 16px"),
    r(".end-link,.gx-link,.crumb", "background:none;border:0;padding:2px 0;color:var(--nv-accent);cursor:pointer;font:inherit;text-align:left;text-decoration:underline;text-underline-offset:2px"),
    r(".resume", "position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:50;background:var(--nv-fg);color:var(--nv-bg);padding:10px 16px;border-radius:999px;font:500 13.5px/1.3 var(--nv-sans);box-shadow:var(--nv-shadow-2);width:max-content;max-width:calc(100vw - 32px);text-align:center"),

    /* cards and text blocks */
    r(".card,.alt", "background:var(--nv-surface);border:1px solid var(--nv-border);border-radius:10px;padding:16px;box-shadow:var(--nv-shadow)"),
    r(".fig", "margin-bottom:0"),
    r(".fig-title,.card-title", "font:600 14px/1.4 var(--nv-sans);margin:0 0 10px"),
    r(".table caption", "caption-side:top;text-align:left;font:600 14px/1.4 var(--nv-sans);padding-bottom:8px"),
    r(".fig-body.pending", "min-height:220px;border-radius:6px;background:var(--nv-surface-2)"),
    r(".fig-body.pending-chart", "min-height:190px"),
    r(".scroll,.table-wrap", "overflow-x:auto;overscroll-behavior-x:contain"),
    r(".takeaway", "font-size:15.5px;margin:12px 0 0;padding-top:12px;border-top:1px solid var(--nv-border-2)"),
    r(".sec > .takeaway", "border-top:0;border-left:3px solid var(--nv-accent);padding:2px 0 2px 14px;font-size:16px;margin-left:auto;margin-right:auto"),
    r(".prov", "font-size:12px;color:var(--nv-muted);margin:10px 0 0"),
    r(".tag", "font:500 12px var(--nv-mono);letter-spacing:.04em;text-transform:uppercase;border:1px solid var(--nv-border-3);border-radius:4px;padding:1px 5px;color:var(--nv-muted);white-space:nowrap"),
    r(".prose p,.more-in p,.alt p", "margin:0 0 12px"),
    r(".prose > :last-child,.more-in > :last-child,.alt > :last-child", "margin-bottom:0"),
    r(".prose h4,.more-in h4,.alt h4,.step-body h4", "margin:16px 0 6px;font-size:15.5px"),
    r(".prose ul,.prose ol,.more-in ul,.more-in ol,.alt ul,.alt ol,.step-body ul,.step-body ol,.gx-panel ul,.gx-panel ol", "margin:0 0 12px;padding-left:22px"),
    r("blockquote", "margin:0 0 12px;padding-left:14px;border-left:3px solid var(--nv-border-3);color:var(--nv-muted)"),
    r(".codeblk", "border:1px solid var(--nv-border);border-radius:8px;background:var(--nv-surface-2);overflow:hidden;margin:0 0 12px"),
    r(".dg-code .codeblk", "margin:0"),
    r(".codeblk-cap", "display:flex;justify-content:space-between;gap:12px;font:500 12px var(--nv-mono);color:var(--nv-muted);padding:6px 12px;border-bottom:1px solid var(--nv-border-2)"),
    r(".codeblk pre", "margin:0;padding:10px 0;overflow:auto;max-height:460px;font:13px/1.6 var(--nv-mono);tab-size:2"),
    r(".cl", "display:block;padding:0 12px;white-space:pre;transition:opacity .15s"),
    r(".cl-t:empty::after", "content:\" \""),
    r(".cl-n", "display:inline-block;width:2.4em;margin-right:14px;text-align:right;color:var(--nv-faint);user-select:none"),
    r(".cl-hl", "background:var(--nv-warn-wash)"),
    r(".tk-c", "color:var(--nv-faint);font-style:italic"),
    r(".tk-s,.tk-n", "color:var(--nv-muted)"),
    r(".tk-k", "font-weight:600"),
    r(".is-story .cl:not(.f)", "opacity:var(--nv-dim)"),
    r(".cl.f", "background:var(--nv-info-wash);box-shadow:inset 3px 0 0 var(--nv-accent)"),
    r(".copyblock", "position:relative;border:1px solid var(--nv-border);border-radius:8px;background:var(--nv-surface-2);margin-top:12px"),
    r(".sec > .copyblock", "margin-top:16px"),
    r(".copy-label", "font:500 12px var(--nv-mono);color:var(--nv-muted);padding:6px 12px;border-bottom:1px solid var(--nv-border-2)"),
    r(".copyblock pre", "margin:0;padding:12px 84px 12px 12px;overflow-x:auto;font:13px/1.6 var(--nv-mono);white-space:pre"),
    r(".copy-btn", "position:absolute;right:5px;top:4px;padding:3px 9px;font-size:12px") + r(".copy-label + pre", "padding-right:12px") + r(".copy-label", "padding-right:76px"),
    r(".alts", "display:grid;gap:12px;grid-template-columns:minmax(0,1fr)"),
    r(".alts.cols", "grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr))"),
    r(".alt", "margin:0;min-width:0"),
    r(".alt-title", "margin:0 0 6px;font-size:15.5px"),
    r(".more", "border:1px solid var(--nv-border);border-radius:8px;background:var(--nv-surface)"),
    r(".more summary", "cursor:pointer;padding:10px 14px;font-weight:500"),
    r(".more summary small", "color:var(--nv-muted);font-weight:400;margin-left:8px"),
    r(".more-in", "padding:12px 14px;border-top:1px solid var(--nv-border-2)"),
    r(".glossary", "display:grid;grid-template-columns:minmax(110px,max-content) minmax(0,1fr);gap:8px 20px"),
    r(".glossary dt", "font-weight:600"),
    r(".glossary dd", "margin:0"),
    r(".gl-src", "display:block;color:var(--nv-faint);font:12px var(--nv-mono);margin-top:2px"),
    "@media (max-width:559px){" + r(".glossary", "grid-template-columns:minmax(0,1fr);gap:2px") + r(".glossary dd", "margin-bottom:10px") + "}",
    r(".sources", "display:grid;gap:14px"),
    r(".source", "margin:0;border-left:3px solid var(--nv-border-3);padding:2px 0 2px 14px"),
    r(".source blockquote", "margin:0;padding:0;border:0;color:var(--nv-fg);font-size:15px"),
    r(".source figcaption", "font-size:14px;color:var(--nv-muted);margin-top:6px"),
    r(".src-note", "display:block"),

    /* tables, tiles, grid, before and after */
    r(".table", "border-collapse:collapse;width:100%;font-size:15px"),
    r(".table th,.table td", "padding:8px 10px;border-bottom:1px solid var(--nv-border-2);text-align:left;vertical-align:top"),
    r(".table thead th", "font:500 12px var(--nv-mono);letter-spacing:.04em;text-transform:uppercase;color:var(--nv-faint);border-bottom:1px solid var(--nv-border-3)"),
    r(".table tbody th", "font-weight:600"),
    r(".table.compare", "min-width:480px"),
    r(".table td", "font-variant-numeric:tabular-nums"),
    r(".dot", "display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:7px;background:var(--nv-node)"),
    r(".stats", "display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:12px"),
    r(".stat", "border:1px solid var(--nv-border);border-left:3px solid var(--nv-node);border-radius:8px;padding:12px;background:var(--nv-surface-2);min-width:0"),
    r(".stat-l", "font-size:13.5px;color:var(--nv-muted)"),
    r(".stat-v", "font:600 26px/1.2 var(--nv-sans);margin-top:2px"),
    r(".stat-d", "font:500 12.5px/1.4 var(--nv-sans);margin-top:2px"),
    r(".stat-n", "font-size:12px;color:var(--nv-muted);margin-top:4px"),
    r(".grid", "display:grid;grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr));gap:12px"),
    r(".cell", "margin:0;background:var(--nv-surface);border:1px solid var(--nv-border);border-top:3px solid var(--nv-node);border-radius:10px;padding:14px;min-width:0"),
    r(".cell-head", "display:flex;gap:8px;align-items:center"),
    r(".letter", "font:600 12px var(--nv-mono);width:20px;height:20px;border-radius:5px;background:var(--nv-surface-3);color:var(--nv-muted);display:inline-flex;align-items:center;justify-content:center;flex:none"),
    r(".cell-title", "margin:0;font-size:14.5px;flex:1;min-width:0"),
    r(".cell-text", "margin:8px 0 0;font-size:15px;color:var(--nv-muted)"),
    tones(function (t) {
      return r(".tone-" + t + " > .dot", "background:var(--nv-" + t + ")") + r(".stat.tone-" + t, "border-left-color:var(--nv-" + t + ")") +
        r(".tone-" + t + " > .stat-d", "color:var(--nv-" + t + ")") + r(".cell.tone-" + t, "border-top-color:var(--nv-" + t + ")");
    }),
    r(".ba", "display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:12px"),
    r(".ba-side", "border:1px solid var(--nv-border);border-radius:8px;padding:12px;background:var(--nv-surface-2)"),
    r(".ba-after", "border-color:var(--nv-info-edge);background:var(--nv-info-wash)"),
    r(".ba-title", "margin:2px 0 6px;font-size:15px"),
    r(".ba ul", "margin:0;padding-left:18px;font-size:15px"),
    r(".ba-arrow", "align-self:center;color:var(--nv-faint);font-size:20px"),
    "@media (max-width:639px){" + r(".ba", "grid-template-columns:minmax(0,1fr)") + r(".ba-arrow", "justify-self:center;transform:rotate(90deg)") + "}",

    /* diagrams */
    r(".dg-svg", "display:block;width:100%;height:auto;margin:0 auto"),
    r(".dg-svg text", "font-family:var(--nv-sans);font-size:13px;fill:var(--nv-fg)"),
    r(".dg-svg .lab", "font-weight:500"),
    r(".dg-svg .sub,.dg-svg .m", "font-family:var(--nv-mono);font-size:12.5px;fill:var(--nv-muted)"),
    r(".dg-info", "font-size:13.5px;line-height:1.5;color:var(--nv-muted);margin:8px 0 0;min-height:1.5em"),
    r(".legend", "display:flex;flex-wrap:wrap;gap:6px 16px;font-size:13.5px;color:var(--nv-muted);margin:8px 0"),
    r(".legend span", "display:inline-flex;align-items:center;gap:6px"),
    r(".sw", "width:22px;height:12px;overflow:visible;flex:none"),
    r(".lane", "fill:var(--nv-surface-2);stroke:var(--nv-border)"),
    r(".lane.alt", "fill:var(--nv-surface-3)"),
    r(".dg-svg .lane-l", MONO11 + "fill:var(--nv-faint)"),
    /* the isometric drawing is about 1040 wide and is shown a little smaller, so its text starts larger to land at 12px or more */
    r(".dg-layers .dg-svg .lane-l,.dg-layers .dg-svg .sub", "font-size:13px") + r(".dg-layers .dg-svg .lab", "font-size:13.5px"),
    r(".n,.e", "transition:opacity .15s"),
    r(".n", "outline-offset:3px"),
    r(".n > .b", "fill:var(--nv-surface);stroke:var(--nv-node);stroke-width:1"),
    r(".nbar", "fill:var(--nv-barc)"),
    r(".gl", "fill:none;stroke:var(--nv-muted);stroke-width:1.2;stroke-linecap:round;stroke-linejoin:round"),
    r(".k-external > .b", "stroke-dasharray:4 3"),
    r(".k-note > .b", "fill:var(--nv-surface-2);stroke:var(--nv-border)"),
    r(".e > .ln", "fill:none;stroke:var(--nv-edge);stroke-width:1.4"),
    r(".e > .hit", "fill:none;stroke:transparent;stroke-width:14;pointer-events:stroke"),
    r(".s-dashed > .ln", "stroke-dasharray:6 4"),
    r(".s-dotted > .ln", "stroke-dasharray:1.5 4;stroke-linecap:round"),
    r(".dg-svg .el,.dg-svg .el2", "font-size:12px;fill:var(--nv-muted);paint-order:stroke;stroke:var(--nv-surface);stroke-width:4px;stroke-linejoin:round"),
    r(".dg-svg .el2", "font-size:12px;fill:var(--nv-faint)"),
    r(".ah", "fill:var(--nv-edge)"),
    tones(function (t, v) {
      return r(".t-" + t + " > .b", "fill:var(--nv-" + v + "-wash);stroke:var(--nv-" + v + "-edge)" + (t === "gone" ? ";stroke-dasharray:4 3" : "")) + r(".t-" + t + " > .nbar", "fill:var(--nv-" + v + ")") +
        r(".e.t-" + t + " > .ln", "stroke:var(--nv-" + v + ")") + r(".ah.t-" + t, "fill:var(--nv-" + v + ")") +
        r(".t-" + t + " .face", "stroke:var(--nv-" + v + "-edge)") + r(".t-" + t + " .face.top", "fill:var(--nv-" + v + "-wash)") + r(".span.t-" + t + " > .b", "fill:var(--nv-" + v + ");stroke:none");
    }, true),
    r(".t-gone > .lab", "fill:var(--nv-muted)"),
    r(".dg.is-hover .n:not(.h),.dg.is-hover .e:not(.h)", "opacity:.3"),
    r(".dg.is-story .n:not(.f),.dg.is-story .e:not(.f)", "opacity:.36"),
    r(".dg.is-story.is-hover .n.h,.dg.is-story.is-hover .e.h", "opacity:1"),
    r(".n.h > .b", "stroke:var(--nv-fg);stroke-width:1.5"),
    r(".e.h > .ln", "stroke:var(--nv-fg)"),
    r(".n.f > .b", "stroke:var(--nv-accent);stroke-width:2"),
    r(".e.f > .ln,.x-on > .ln", "stroke:var(--nv-accent);stroke-dasharray:5 4;animation:nthview-flow 1.2s linear infinite"),
    "@keyframes nthview-flow{to{stroke-dashoffset:-18}}",
    r(".dg[data-view=\"before\"] [data-change=\"added\"],.dg[data-view=\"after\"] [data-change=\"removed\"]", "display:none"),
    r(".dg[data-view=\"before\"] .t-gone > .b", "stroke-dasharray:none;fill:var(--nv-surface);stroke:var(--nv-node)"),
    r(".dg[data-view=\"before\"] .t-gone > .nbar", "fill:var(--nv-barc)"),
    r(".dg[data-view=\"before\"] .e.t-gone > .ln", "stroke:var(--nv-edge);stroke-dasharray:none"),
    r(".dg[data-view=\"before\"] .t-gone > .lab", "fill:var(--nv-fg)"),
    r(".fig-body > .seg", "margin-bottom:10px"),
    r(".life", "stroke:var(--nv-node);stroke-dasharray:3 4"),
    r(".mnum", "fill:var(--nv-surface);stroke:var(--nv-edge)"),
    r(".dg-svg .mnum-t", "font:500 12px var(--nv-mono);fill:var(--nv-muted)"),
    r(".e.f > .mnum", "fill:var(--nv-info-fill);stroke:none"),
    r(".dg-svg .e.f > .mnum-t", "fill:#fff"),
    r(".plate", "fill:var(--nv-surface-3);stroke:var(--nv-node);opacity:.8"),
    r(".face", "stroke:var(--nv-node);stroke-width:1;stroke-linejoin:round;fill:var(--nv-surface)"),
    r(".face.fl", "fill:var(--nv-surface-2)"),
    r(".face.fr", "fill:var(--nv-surface-3)"),
    r(".dash .face", "stroke-dasharray:3 2.5"),
    r(".box.h .face", "stroke:var(--nv-fg)"),
    r(".box.f .face", "stroke:var(--nv-accent);stroke-width:1.6"),
    r(".lbl", "pointer-events:none"),
    r(".dg-svg .lbl .lab", "font-size:12.8px;paint-order:stroke;stroke:var(--nv-surface);stroke-width:3px;stroke-linejoin:round"),
    r(".mx-grid", "fill:var(--nv-surface);stroke:var(--nv-border-3)"),
    r(".mx-diag rect", "fill:var(--nv-surface-3)"),
    r(".mx-lines", "stroke:var(--nv-border-2);fill:none"),
    r(".mx-sep", "stroke:var(--nv-node);fill:none"),
    r(".dg-svg .mx-band,.dg-svg .mx-cn", "font:500 12px var(--nv-mono);fill:var(--nv-faint)"),
    r(".mx-row > .b", "fill:transparent;stroke:none"),
    r(".dg-svg .mx-row .lab", "font-weight:400;font-size:12.5px"),
    r(".mx-cell > .hit", "fill:transparent;stroke:none;pointer-events:all"),
    r(".mx-cell > .mk,.mx-k > .b", "fill:var(--nv-edge);stroke:none"),
    r(".mx-cell.up > .mk,.mx-k-up > .b", "fill:var(--nv-warn);stroke:none"),
    r(".mx-cell.cyc > .mk,.mx-k-cyc > .b", "fill:none;stroke:var(--nv-bad);stroke-width:2;stroke-linecap:round"),
    r(".mx-row.h > .b,.mx-row.f > .b", "fill:var(--nv-info-wash);stroke:none"),
    r(".dg-svg .mx-col.h .mx-cn", "fill:var(--nv-accent);font-weight:600"),
    r(".tl-rows rect", "fill:var(--nv-surface-2)"),
    r(".tl-axis path", "stroke:var(--nv-grid);fill:none"),
    r(".dg-svg .tl-axis text", "font:400 12px var(--nv-mono);fill:var(--nv-faint)"),
    r(".span > .rowhit", "fill:transparent"),
    r(".span > .b", "fill:var(--nv-node);stroke:none"),
    r(".dg-svg .span .lab", "font-weight:400;font-size:12.5px"),
    r(".dg-svg .tl-dur", "font:500 12px var(--nv-mono);fill:var(--nv-muted)"),
    r(".dg-svg .tl-dur.in", "fill:var(--nv-fg)"),
    r(".dg-svg .span[class*=\"-t-\"] .tl-dur.in", "fill:var(--nv-on-fill)"),
    r(".span.h > .rowhit", "fill:var(--nv-surface-3)"),
    r(".span.h > .b,.span.f > .b", "stroke:var(--nv-fg);stroke-width:1.5"),
    r(".tl-marks path", "stroke:var(--nv-warn);stroke-dasharray:3 3;fill:none"),
    r(".dg-svg .tl-marks text", "font:500 12px var(--nv-sans);fill:var(--nv-warn);paint-order:stroke;stroke:var(--nv-surface);stroke-width:3px"),

    /* live graph and icicle */
    r(".gx-live", "display:grid;grid-template-columns:minmax(0,1fr);gap:12px"),
    "@media (min-width:900px){" + r(".gx-live", "grid-template-columns:minmax(0,1fr) 250px") + "}",
    r(".hull", "fill:var(--nv-fg);stroke:var(--nv-fg);stroke-width:52;stroke-linejoin:round;stroke-linecap:round;opacity:.045"),
    r(".dg-svg .hull-l", MONO11 + "fill:var(--nv-muted);paint-order:stroke;stroke:var(--nv-surface);stroke-width:4px;stroke-linejoin:round"),
    r(".hulls,.gnode,.gx .e", "transition:opacity .2s"),
    r(".gnode > .b", "stroke:var(--nv-faint);stroke-width:1.2"),
    r(".gx-live .gnode", "cursor:grab;touch-action:none"),
    r(".gx-drag .gnode", "cursor:grabbing"),
    r(".dg-svg .glab", "font-size:12px;font-weight:400;paint-order:stroke;stroke:var(--nv-surface);stroke-width:3px;stroke-linejoin:round"),
    r(".x-dim", "opacity:.16"),
    r(".x-cur > .b", "stroke:var(--nv-accent);stroke-width:2.5;fill:var(--nv-info-wash)"),
    r(".gx-panel", "border:1px solid var(--nv-border);border-radius:8px;background:var(--nv-surface-2);padding:12px;font-size:14.5px;align-self:start;min-width:0"),
    r(".gx-panel .gx-k + *", "margin-top:2px"),
    r(".gx-panel * + .gx-k", "margin-top:10px"),
    r(".gx-h", "margin:2px 0;font-size:15px"),
    r(".gx-sub", "font:12px var(--nv-mono);color:var(--nv-muted)"),
    r(".gx-p,.gx-panel p", "margin:6px 0"),
    r(".gx-panel .gx-list", "list-style:none;padding:0;margin:4px 0"),
    r(".gx-via", "color:var(--nv-muted);font-size:12px;margin-left:6px"),
    r(".gx-nav", "display:flex;flex-wrap:wrap;gap:6px;margin-top:10px"),
    r(".gx-btn", "font-size:12.5px;padding:4px 8px"),
    r(".crumbs", "display:flex;flex-wrap:wrap;gap:2px 6px;align-items:center;font-size:13px;margin-bottom:8px;min-height:26px"),
    r(".crumb-cur", "font-weight:600"),
    r(".crumb-sep", "color:var(--nv-faint)"),
    r(".tnode > .b", "stroke:var(--nv-node)"),
    r(".tnode.d0 > .b", "fill:var(--nv-surface-3)"),
    r(".tnode.d1 > .b", "fill:var(--nv-surface-2)"),
    r(".tnode.zoomable", "cursor:zoom-in"),
    r(".dg-svg .tnode .lab", "font-size:12.5px"),

    /* stories */
    r(".story", "display:flex;flex-direction:column;gap:12px"),
    r(".story-dg", "min-width:0"),
    r(".story-panel", "border-top:1px solid var(--nv-border-2);padding-top:12px;min-width:0"),
    "@media (min-width:900px){" + r(".story-list", "flex-direction:row;align-items:flex-start;gap:16px") + r(".story-list .story-dg", "flex:1 1 0") +
      r(".story-list .story-panel", "flex:0 0 270px;border-top:0;padding-top:0;border-left:1px solid var(--nv-border-2);padding-left:16px") + "}",
    r(".step-head", "display:flex;flex-wrap:wrap;gap:8px;align-items:center"),
    r(".step-count", "font:500 12px var(--nv-mono);color:var(--nv-muted);min-width:7.5em;text-align:center"),
    r(".step-head .seg", "margin-left:auto"),
    r(".step-body", "margin-top:12px;min-height:6em;font-size:16px"),
    r(".step-title", "margin:0 0 4px;font-size:16px"),
    r(".step-what,.step-why", "margin:4px 0;font-size:15.5px"),
    r(".step-why", "color:var(--nv-muted)"),
    r(".step-body p", "margin:6px 0"),
    r(".step-body .codeblk,.step-list .codeblk", "margin-top:8px"),
    r(".step-list", "list-style:none;counter-reset:nthview-st;margin:12px 0 0;padding:0"),
    r(".step-list li", "counter-increment:nthview-st;border-left:2px solid var(--nv-border-3);padding:4px 0 4px 12px"),
    r(".step-list li.cur", "border-left-color:var(--nv-accent);padding-top:8px;padding-bottom:8px"),
    r(".step-pick", "background:none;border:0;padding:2px 0;font:inherit;font-size:14px;color:var(--nv-muted);cursor:pointer;text-align:left"),
    r(".step-pick:hover", "color:var(--nv-fg)"),
    r(".step-pick::before,.step-list .step-title::before", "content:counter(nthview-st) \". \";font-family:var(--nv-mono);font-size:.85em;color:var(--nv-faint)"),

    /* charts */
    r(".chart", "display:block;max-width:100%;height:auto;overflow:visible"),
    r(".chart text", "font-family:var(--nv-sans)"),
    r(".tick", "font-size:12px;fill:var(--nv-muted);font-variant-numeric:tabular-nums"),
    r(".cat", "font-size:12.5px;fill:var(--nv-fg)"),
    r(".val", "font-size:12px;fill:var(--nv-fg);font-variant-numeric:tabular-nums"),
    r(".gl-h", "stroke:var(--nv-grid);stroke-width:1;fill:none"),
    r(".gl-0,.cross", "stroke:var(--nv-axis);stroke-width:1;fill:none"),
    slots(function (k) {
      return r(".fill.s" + k + ",.area.s" + k + ",.cdot.s" + k, "fill:var(--nv-s" + k + ")") + r(".line.s" + k, "stroke:var(--nv-s" + k + ")") + r(".key.s" + k, "background:var(--nv-s" + k + ")");
    }),
    r(".line", "fill:none;stroke-width:2;stroke-linejoin:round;stroke-linecap:round"),
    r(".area", "opacity:.1;stroke:none"),
    r(".cdot,.slice", "stroke:var(--nv-surface);stroke-width:2"),
    r(".key", "display:inline-block;width:10px;height:10px;border-radius:3px;flex:none"),
    r(".mark", "outline:none;transition:opacity .12s"),
    r(".mark .hit,.chart > .hit", "fill:transparent"),
    r(".chart.is-hover .mark:not(.h)", "opacity:.45"),
    r(".mark:focus-visible .fill,.slice:focus-visible", "stroke:var(--nv-fg);stroke-width:2"),
    r(".over", "opacity:0;pointer-events:none"),
    r(".over.on", "opacity:1"),
    r(".chart-line", "cursor:crosshair"),
    r(".donut", "display:flex;flex-wrap:wrap;gap:16px 28px;align-items:center"),
    r(".chart-donut", "flex:none"),
    r(".donut-v", "font:600 24px var(--nv-sans);fill:var(--nv-fg)"),
    r(".donut-l", "font-size:12px;fill:var(--nv-muted)"),
    r(".donut-legend", "list-style:none;margin:0;padding:0;font-size:13.5px;flex:1 1 200px;min-width:0"),
    r(".donut-legend li", "display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid var(--nv-border-2)"),
    r(".donut-x", "font-weight:500;font-variant-numeric:tabular-nums"),
    r(".donut-p", "color:var(--nv-muted);font:12px var(--nv-mono);min-width:3.6em;text-align:right"),
    r(".data", "margin-top:10px;font-size:13px"),
    r(".data summary", "cursor:pointer;color:var(--nv-muted);width:max-content"),
    r(".data .table", "font-size:13px;margin-top:6px"),
    r(".tip", "position:fixed;left:0;top:0;z-index:60;pointer-events:none;opacity:0;background:var(--nv-surface);color:var(--nv-fg);border:1px solid var(--nv-border-3);border-radius:8px;box-shadow:var(--nv-shadow-2);padding:8px 10px;font-size:12.5px;line-height:1.45;max-width:260px;transition:opacity .1s"),
    r(".tip.on", "opacity:1"),
    r(".tip-t", "font-weight:600;margin-bottom:3px"),
    r(".tip-r", "display:flex;align-items:center;gap:6px"),
    r(".tip-l", "flex:1;color:var(--nv-muted)"),
    r(".tip-v", "font-variant-numeric:tabular-nums"),
    "@media (prefers-reduced-motion:reduce){.nthview-splainer[data-theme] *{animation:none!important;transition:none!important}}"
  ].join("\n");

  function injectStyles() {
    if (root.document.getElementById(STYLE_ID)) return;
    var style = root.document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = CSS;
    root.document.head.appendChild(style);
  }

  function el(tag, attrs, children) {
    var node = root.document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") node.textContent = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { node.appendChild(c); });
    return node;
  }

  function renderErrorPanel(container, result) {
    var items = result.errors.map(function (e) {
      return el("li", {}, [el("code", { text: e.path }), root.document.createTextNode(": " + e.message)]);
    });
    container.appendChild(el("div", { class: "nthview-error-panel", role: "alert" }, [
      el("h2", { text: "This view could not be built" }),
      el("p", { text: "The data has " + result.errors.length + " problem(s). Fix them and rebuild the file." }),
      el("ul", {}, items)
    ]));
  }

  // ---- progress storage (identical in every view, §5.5) ------------------
  var STORE_VERSION = 1;
  function storageKey(data) {
    var s = JSON.stringify(data), h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return "nthview:splainer:" + (h >>> 0).toString(36);
  }
  function loadState(key) {
    try { var raw = root.localStorage.getItem(key); if (!raw) return null; var st = JSON.parse(raw); return st && st.v === STORE_VERSION ? st : null; }
    catch (e) { return null; }
  }
  function saveState(key, state) {
    try { state.v = STORE_VERSION; state.savedAt = Date.now(); root.localStorage.setItem(key, JSON.stringify(state)); }
    catch (e) { /* storage unavailable or full: keep playing without saving */ }
  }
  function clearState(key) { try { root.localStorage.removeItem(key); } catch (e) {} }
  function restartButton(container, data, key) {
    var b = el("button", { type: "button", class: "nthview-restart", text: "Restart", title: "Start again from the beginning" });
    b.addEventListener("click", function () {
      if (!root.confirm("Start again from the beginning? Your progress here will be erased.")) return;
      clearState(key);
      NthView.build(container, data);
    });
    return b;
  }

  // ---- small helpers -------------------------------------------------------
  /* Everything build() sets up outside the container (window and document listeners, observers,
     animation frames, timers) registers its undo here, so a second build() leaves nothing behind. */
  var teardown = [];
  function cleanup() { var t = teardown; teardown = []; t.forEach(function (fn) { try { fn(); } catch (e) {} }); }
  function listen(target, type, fn, opts) {
    target.addEventListener(type, fn, opts || false);
    teardown.push(function () { target.removeEventListener(type, fn, opts || false); });
  }
  var uidSeq = 0;
  function uid() { return "nthview-u" + (++uidSeq); }

  /* SVG element; "text" sets textContent, null and false attributes are skipped. */
  function sv(tag, attrs, children) {
    var node = root.document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "text") node.textContent = v; else node.setAttribute(k, v);
    });
    (children || []).forEach(function (ch) { if (ch) node.appendChild(ch); });
    return node;
  }
  /* "n t-ok" -> "nthview-n nthview-t-ok": every class carries the prefix. */
  function c(names) {
    return String(names).split(/\s+/).filter(Boolean).map(function (n) { return "nthview-" + n; }).join(" ");
  }
  function div(cls, children) { return el("div", { class: c(cls) }, children); }
  function txt(tag, cls, text) { return el(tag, { class: c(cls), text: text }); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function maxOf(list, fn, start) { var m = start === undefined ? -Infinity : start; list.forEach(function (x, i) { var v = fn ? fn(x, i) : x; if (v > m) m = v; }); return m; }
  function minOf(list, fn, start) { var m = start === undefined ? Infinity : start; list.forEach(function (x, i) { var v = fn ? fn(x, i) : x; if (v < m) m = v; }); return m; }
  function reducedMotion() { try { return root.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }
  function fmtNum(v) {
    var a = Math.abs(v);
    if (a >= 1e6) return r1(v / 1e6) + "M";
    if (a >= 10000) return r1(v / 1000) + "K";
    if (a >= 100 || v % 1 === 0) return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return String(Math.round(v * 100) / 100);
  }

  /* Estimated width of text at a font size. The web font may not have arrived when a diagram is
     laid out, so the estimate errs wide and the layout never depends on what has loaded. */
  var NARROW = "iljtfrI.,:;'|!()[]{} -/", WIDE = "mwMW@%";
  function textWidth(s, size, mono) {
    var w = 0;
    String(s).split("`").forEach(function (part, i) {
      if (mono || i % 2) { w += part.length * 0.6; return; }
      for (var k = 0; k < part.length; k++) {
        var ch = part.charAt(k);
        w += NARROW.indexOf(ch) !== -1 ? 0.3 : WIDE.indexOf(ch) !== -1 ? 0.84 : ch >= "A" && ch <= "Z" ? 0.64 : 0.55;
      }
    });
    return w * size;
  }
  function wrap(text, maxW, size) {
    var lines = [], line = "";
    String(text).split(/\s+/).filter(Boolean).forEach(function (word) {
      var next = line ? line + " " + word : word;
      if (line && textWidth(next, size) > maxW) { lines.push(line); line = word; } else line = next;
    });
    lines.push(line);
    return lines;
  }
  function fit(text, maxW, size, mono) {
    var s = String(text);
    if (textWidth(s, size, mono) <= maxW) return s;
    while (s.length > 1 && textWidth(s + "…", size, mono) > maxW) s = s.slice(0, -1);
    return s.replace(/\s+$/, "") + "…";
  }

  // ---- text: inline mark-up, block mark-up, code ---------------------------
  /* jumpTo is set by render(): "#section-id" links move inside the page. */
  var jumpTo = null;
  function inlineInto(node, text) {
    NthView.validate.inline(text).forEach(function (t) {
      if (t.t === "text") node.appendChild(root.document.createTextNode(t.s));
      else if (t.t === "code") node.appendChild(el("code", { text: t.s }));
      else if (t.t === "b") node.appendChild(el("b", { text: t.s }));
      else if (t.t === "em") node.appendChild(el("em", { text: t.s }));
      else if (!/^(https?:\/\/|mailto:|#)/.test(t.href)) node.appendChild(root.document.createTextNode(t.s)); /* never an href the validator would refuse */
      else if (t.href.charAt(0) === "#") {
        var a = el("a", { href: t.href, text: t.s });
        a.addEventListener("click", function (ev) { if (jumpTo) { ev.preventDefault(); jumpTo(t.href.slice(1)); } });
        node.appendChild(a);
      } else node.appendChild(el("a", { href: t.href, target: "_blank", rel: "noopener noreferrer", text: t.s }));
    });
    return node;
  }
  function inl(tag, cls, text) { return inlineInto(el(tag, cls ? { class: c(cls) } : {}), text); }
  /* SVG text with `backticks` set in mono. */
  function svInline(attrs, text) {
    var t = sv("text", attrs);
    String(text).split("`").forEach(function (part, i) {
      if (!part) return;
      t.appendChild(sv("tspan", i % 2 ? { class: c("m"), text: part } : { text: part }));
    });
    return t;
  }
  function mdInto(node, text) {
    NthView.validate.mdBlocks(text).forEach(function (b) {
      if (b.t === "p") node.appendChild(inl("p", "", b.s));
      else if (b.t === "h") node.appendChild(inl("h4", "", b.s));
      else if (b.t === "quote") node.appendChild(inl("blockquote", "", b.s));
      else if (b.t === "pre") node.appendChild(codeBlock(b.s, b.lang, null));
      else node.appendChild(el(b.t, {}, b.items.map(function (it) { return inl("li", "", it); })));
    });
    return node;
  }

  var KW = {
    js: "const let var function return if else for while new class async await try catch throw typeof of in this null true false undefined export default " + "imp" + "ort from",
    py: "def return if elif else for while in not and or class with as try except raise None True False lambda yield pass from " + "imp" + "ort",
    java: "public private protected static final void class interface new return if else for while try catch throw throws this null true false int long boolean extends implements package " + "imp" + "ort",
    go: "func return if else for range go defer chan select struct interface package var const type nil true false map " + "imp" + "ort",
    sh: "if then else fi for do done while case esac function echo exit export local return",
    sql: "select from where join on group by order insert into values update set delete create table and or not null as limit"
  };
  KW.ts = KW.js;
  var KWSET = {};
  function kwSet(lang) {
    if (!KWSET[lang]) { var s = {}; (KW[lang] || "").split(" ").forEach(function (w) { if (w) s[w] = true; }); KWSET[lang] = s; }
    return KWSET[lang];
  }
  /* One line of code -> spans: comment, string, number, keyword. A light touch, not a parser. */
  function codeLineInto(node, line, lang) {
    var hash = lang === "py" || lang === "sh" || lang === "yaml" || lang === "conf";
    var slash = lang === "js" || lang === "ts" || lang === "java" || lang === "go";
    var re = new RegExp((hash ? "(#.*$)" : slash ? "(\\/\\/.*$|\\/\\*.*?\\*\\/)" : lang === "sql" ? "(--.*$)" : lang === "xml" ? "(<!--.*?-->)" : "($^)") +
      "|(\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*')|\\b(\\d[\\w.]*)\\b|([A-Za-z_][\\w]*)", "g");
    var kws = kwSet(lang), last = 0, m, first = true;
    function plain(to) { if (to > last) node.appendChild(root.document.createTextNode(line.slice(last, to))); }
    while ((m = re.exec(line))) {
      if (!m[0]) { re.lastIndex++; continue; }
      var cls = m[1] ? "tk-c" : m[2] ? "tk-s" : m[3] ? "tk-n" : null;
      if (m[4]) {
        var word = lang === "sql" ? m[4].toLowerCase() : m[4];
        if (kws[word] === true || (lang === "conf" && first && /^\s*$/.test(line.slice(0, m.index)))) cls = "tk-k";
        first = false;
      }
      if (!cls) continue;
      plain(m.index);
      node.appendChild(el("span", { class: c(cls), text: m[0] }));
      last = m.index + m[0].length;
    }
    plain(line.length);
  }
  /* A code listing: numbered lines, each a span with data-id "L<n>" so a story can light it. */
  function codeBlock(text, lang, opts) {
    opts = opts || {};
    var start = opts.start || 1, hl = {}, lines = NthView.validate.codeLines(text);
    (NthView.validate.lineSet(opts.highlight) || []).forEach(function (n) { hl[n] = true; });
    var code = el("code", {});
    lines.forEach(function (line, k) {
      var n = start + k, row = el("span", { class: c("cl" + (hl[n] ? " cl-hl" : "")), "data-id": "L" + n });
      if (opts.numbers) row.appendChild(el("span", { class: c("cl-n"), "aria-hidden": "true", text: String(n) }));
      var body = el("span", { class: c("cl-t") });
      codeLineInto(body, line, lang || "text");
      row.appendChild(body);
      code.appendChild(row);
    });
    var fig = el("div", { class: c("codeblk") });
    if (opts.file || (lang && lang !== "text")) fig.appendChild(div("codeblk-cap", [txt("span", "codeblk-file", opts.file ? opts.file + ":" + start : ""), txt("span", "codeblk-lang", lang && lang !== "text" ? lang : "")]));
    fig.appendChild(el("pre", { tabindex: "0" }, [code]));
    return fig;
  }

  // ---- layout: a spec in, geometry out. Pure, so each runs once and is kept ----
  var CHANGE_TONE = { added: "ok", removed: "gone", changed: "info" };
  var FL = { lab: 13, sub: 11.5, line: 17, glyphW: 30, padR: 14, minW: 112, maxText: 186, minH: 40, rankGap: 56,
    nodeGap: 20, laneHead: 32, lanePad: 14, margin: 16, dummy: 10, labelPad: 22, backPad: 28, arcStep: 16, selfPad: 26 };

  function edgeIdsOf(list, prefix) { return list.map(function (e, k) { return e.id != null ? e.id : prefix + (k + 1); }); }

  function nodeBox(n) {
    var note = n.kind === "note", size = note ? 12.5 : FL.lab;
    var lines = wrap(n.label, note ? 200 : FL.maxText, size);
    var sub = n.sub ? fit(n.sub, FL.maxText, FL.sub, true) : "";
    var left = note ? 12 : FL.glyphW;
    var textW = Math.max(maxOf(lines, function (l) { return textWidth(l, size); }), sub ? textWidth(sub, FL.sub, true) : 0);
    return { label: n.label, lines: lines, sub: sub, left: left, w: Math.ceil(Math.max(FL.minW, left + textW + FL.padR)),
      h: Math.max(FL.minH, 11 + lines.length * FL.line + (sub ? 15 : 0) + 9) };
  }

  /* Layered graph: lanes as bands, ranks along the flow, curves between. */
  function layoutFlow(spec, dir) {
    var hasLanes = Array.isArray(spec.lanes) && spec.lanes.length > 0;
    var lanes = hasLanes ? spec.lanes.map(function (l) { return { id: l.id, label: l.label }; }) : [{ id: "", label: "" }];
    var laneIx = {};
    lanes.forEach(function (l, i) { laneIx[l.id] = i; });
    var nodes = spec.nodes.map(function (n, i) {
      var box = nodeBox(n);
      return { id: n.id, i: i, lane: hasLanes ? laneIx[n.lane] : 0, kind: n.kind || "step", tone: n.tone || (n.change ? CHANGE_TONE[n.change] : ""), change: n.change || "",
        note: n.note || "", minRank: typeof n.rank === "number" ? n.rank : null, label: box.label, lines: box.lines, sub: box.sub, left: box.left, w: box.w, h: box.h };
    });
    var ix = {};
    nodes.forEach(function (n, i) { ix[n.id] = i; });
    var specEdges = spec.edges || [], ids = edgeIdsOf(specEdges, "e");
    var edges = specEdges.map(function (e, k) {
      var s = ix[e.from], t = ix[e.to], ends = [nodes[s].change, nodes[t].change];
      var change = e.change || (ends.indexOf("removed") !== -1 ? "removed" : ends.indexOf("added") !== -1 ? "added" : "");
      return { id: ids[k], from: e.from, to: e.to, s: s, t: t, self: s === t, back: false, change: change, label: e.label || "",
        style: e.style || (change === "removed" ? "dashed" : "solid"), tone: e.tone || (change ? CHANGE_TONE[change] : ""), via: [] };
    });
    var N = nodes.length;
    var M = function (n) { return dir === "right" ? n.w : n.h; }, C = function (n) { return dir === "right" ? n.h : n.w; };

    // 1. break cycles: an edge back to a node still on the stack is drawn as a back arc
    var out = nodes.map(function () { return []; });
    edges.forEach(function (e) { if (!e.self) out[e.s].push(e); });
    var state = new Uint8Array(N);
    var visit = function (u) {
      state[u] = 1;
      out[u].forEach(function (e) { if (state[e.t] === 1) e.back = true; else if (!state[e.t]) visit(e.t); });
      state[u] = 2;
    };
    for (var u0 = 0; u0 < N; u0++) if (!state[u0]) visit(u0);

    // 2. ranks: longest path, then each source moves up next to its nearest successor
    var fwd = edges.filter(function (e) { return !e.self && !e.back; });
    var indeg = [], succ = [], pred = [], u;
    for (u = 0; u < N; u++) { indeg.push(0); succ.push([]); pred.push([]); }
    fwd.forEach(function (e) { indeg[e.t]++; succ[e.s].push(e.t); pred[e.t].push(e.s); });
    var rank = nodes.map(function (n) { return n.minRank == null ? 0 : n.minRank; });
    var queue = [], topo = [];
    for (u = 0; u < N; u++) if (!indeg[u]) queue.push(u);
    while (queue.length) {
      u = queue.shift(); topo.push(u);
      succ[u].forEach(function (v) { rank[v] = Math.max(rank[v], rank[u] + 1); if (!--indeg[v]) queue.push(v); });
    }
    topo.slice().reverse().forEach(function (v) {
      if (!pred[v].length && succ[v].length && nodes[v].minRank == null) rank[v] = minOf(succ[v], function (w) { return rank[w]; }) - 1;
    });
    var low = minOf(rank);
    for (u = 0; u < N; u++) rank[u] -= low;

    // 3. a long edge gets a dummy vertex per rank it skips, so it runs between the boxes
    var V = nodes.map(function (n, i) { return { i: i, node: n, rank: rank[i], lane: n.lane }; });
    var segs = [];
    fwd.forEach(function (e) {
      var chain = [e.s];
      for (var r = rank[e.s] + 1; r < rank[e.t]; r++) {
        var early = r - rank[e.s] <= (rank[e.t] - rank[e.s]) / 2;
        V.push({ i: V.length, dummy: true, rank: r, lane: early ? nodes[e.s].lane : nodes[e.t].lane });
        chain.push(V.length - 1);
      }
      chain.push(e.t);
      e.chain = chain;
      for (var q = 0; q + 1 < chain.length; q++) segs.push([chain[q], chain[q + 1]]);
    });

    // 4. order inside each rank: lanes stay grouped; barycentre sweeps; keep the fewest crossings
    var R = maxOf(V, function (v) { return v.rank; }) + 1, order = [], r;
    for (r = 0; r < R; r++) order.push([]);
    V.forEach(function (v) { order[v.rank].push(v.i); });
    order.forEach(function (row) { row.sort(function (a, b) { return V[a].lane - V[b].lane || a - b; }); });
    var pos = new Array(V.length);
    var setPos = function () { order.forEach(function (row) { row.forEach(function (v, k) { pos[v] = k; }); }); };
    setPos();
    var up = V.map(function () { return []; }), down = V.map(function () { return []; });
    segs.forEach(function (s) { down[s[0]].push(s[1]); up[s[1]].push(s[0]); });
    var crossings = function () {
      var n = 0;
      for (var i = 0; i < segs.length; i++) for (var j = i + 1; j < segs.length; j++) {
        var a = segs[i], b = segs[j];
        if (a[0] !== b[0] && a[1] !== b[1] && V[a[0]].rank === V[b[0]].rank && (pos[a[0]] - pos[b[0]]) * (pos[a[1]] - pos[b[1]]) < 0) n++;
      }
      return n;
    };
    var best = order.map(function (row) { return row.slice(); }), bestC = crossings();
    for (var it = 0; it < 8 && bestC > 0; it++) {
      var goingDown = it % 2 === 0, nb = goingDown ? up : down;
      for (var step = 1; step < R; step++) {
        r = goingDown ? step : R - 1 - step;
        var bary = {};
        order[r].forEach(function (v) { bary[v] = nb[v].length ? nb[v].reduce(function (s, w) { return s + pos[w]; }, 0) / nb[v].length : pos[v]; });
        order[r].sort(function (a, b) { return V[a].lane - V[b].lane || bary[a] - bary[b] || pos[a] - pos[b]; });
        order[r].forEach(function (v, k) { pos[v] = k; });
      }
      var cnow = crossings();
      if (cnow < bestC) { bestC = cnow; best = order.map(function (row) { return row.slice(); }); }
    }
    order = best;
    setPos();
    // a back arc runs on the tail side of its lane, so its ends go last in their rank; boxes
    // with no edges go first, out of every arc's way
    var touched = {}, arcEnds = {};
    edges.forEach(function (e) { touched[e.s] = touched[e.t] = true; if (e.back) arcEnds[e.s] = arcEnds[e.t] = true; });
    var place = function (v) { return V[v].dummy ? 1 : !touched[v] ? 0 : arcEnds[v] ? 2 : 1; };
    order.forEach(function (row) { row.sort(function (a, b) { return V[a].lane - V[b].lane || place(a) - place(b) || pos[a] - pos[b]; }); });
    setPos();
    var arcs = edges.filter(function (e) { return e.back && nodes[e.s].lane === nodes[e.t].lane; })
      .sort(function (x, y) { return Math.abs(rank[x.s] - rank[x.t]) - Math.abs(rank[y.s] - rank[y.t]); });
    var arcsInLane = lanes.map(function () { return 0; }), arcsAt = nodes.map(function () { return []; });
    arcs.forEach(function (e) { e.nest = arcsInLane[nodes[e.s].lane]++; arcsAt[e.s].push(e); arcsAt[e.t].push(e); });
    var arcOff = function (e, v) { return (arcsAt[v].indexOf(e) - (arcsAt[v].length - 1) / 2) * 12; };

    // 5. main axis: ranks; a gap widens to hold the label of an edge that crosses it
    var mainSize = order.map(function (row) { return maxOf(row.filter(function (v) { return !V[v].dummy; }), function (v) { return M(V[v].node); }, 0); });
    var gap = [];
    for (r = 0; r < R - 1; r++) gap.push(FL.rankGap);
    fwd.forEach(function (e) {
      if (!e.label) return;
      e.labelSeg = Math.floor((rank[e.t] - rank[e.s] - 1) / 2);
      e.labelW = textWidth(e.label, 12);
      if (dir === "right") gap[rank[e.s] + e.labelSeg] = Math.max(gap[rank[e.s] + e.labelSeg], e.labelW + 2 * FL.labelPad);
    });
    var mainPos = [], acc = FL.margin + (hasLanes ? (dir === "right" ? FL.lanePad : FL.laneHead) : 0);
    for (r = 0; r < R; r++) { mainPos[r] = acc; acc += mainSize[r] + (r < R - 1 ? gap[r] : 0); }
    var mainEnd = acc + (hasLanes ? FL.lanePad : 0) + FL.margin;

    // 6. cross axis: lanes as bands; each rank's stack is centred on its lane's centre line
    var crossSize = function (v) { return V[v].dummy ? FL.dummy : C(V[v].node); };
    var stackLen = function (vs) { return vs.reduce(function (s, v) { return s + crossSize(v); }, 0) + FL.nodeGap * Math.max(0, vs.length - 1); };
    var tailExtra = lanes.map(function () { return 0; }), headExtra = lanes.map(function () { return 0; });
    edges.forEach(function (e) {
      var l = nodes[e.s].lane;
      if (e.back && l === nodes[e.t].lane) tailExtra[l] = FL.backPad + FL.arcStep * (arcsInLane[l] - 1);
      if (e.self) { var ex = dir === "right" ? headExtra : tailExtra; ex[l] = Math.max(ex[l], FL.selfPad); }
    });
    var laneGeo = [], cross = FL.margin;
    lanes.forEach(function (lane, l) {
      var stacks = order.map(function (row) { return row.filter(function (v) { return V[v].lane === l; }); });
      var inner = maxOf(stacks, stackLen, 40);
      var head = (hasLanes ? (dir === "right" ? FL.laneHead : FL.lanePad) : 0) + headExtra[l];
      var len = head + inner + (hasLanes ? FL.lanePad : 0) + tailExtra[l], centre = cross + head + inner / 2;
      stacks.forEach(function (vs) {
        var p = centre - stackLen(vs) / 2;
        vs.forEach(function (v) { V[v].c0 = p; p += crossSize(v) + FL.nodeGap; });
      });
      laneGeo.push({ start: cross, len: len });
      cross += len;
    });
    var crossEnd = cross + FL.margin;
    var pt = function (m, cc) { return dir === "right" ? [m, cc] : [cc, m]; };
    V.forEach(function (v) {
      if (v.dummy) { v.m0 = mainPos[v.rank]; v.m1 = mainPos[v.rank] + mainSize[v.rank]; v.cc = v.c0 + FL.dummy / 2; }
      else { var p = pt(mainPos[v.rank] + (mainSize[v.rank] - M(v.node)) / 2, v.c0); v.node.x = p[0]; v.node.y = p[1]; v.node.rank = v.rank; }
    });

    // 7. edges: curves with tangents along the flow, straight runs through dummies
    var curve = function (p, q) {
      if (dir === "right") { var mx = r1((p[0] + q[0]) / 2); return "C" + mx + "," + r1(p[1]) + " " + mx + "," + r1(q[1]) + " " + r1(q[0]) + "," + r1(q[1]); }
      var my = r1((p[1] + q[1]) / 2);
      return "C" + r1(p[0]) + "," + my + " " + r1(q[0]) + "," + my + " " + r1(q[0]) + "," + r1(q[1]);
    };
    var exit = function (n) { return dir === "right" ? [n.x + n.w, n.y + n.h / 2] : [n.x + n.w / 2, n.y + n.h]; };
    var entry = function (n) { return dir === "right" ? [n.x, n.y + n.h / 2] : [n.x + n.w / 2, n.y]; };
    var M0 = function (p) { return "M" + r1(p[0]) + "," + r1(p[1]); };
    var cub = function (p0, c1, c2, p3) { return M0(p0) + "C" + r1(c1[0]) + "," + r1(c1[1]) + " " + r1(c2[0]) + "," + r1(c2[1]) + " " + r1(p3[0]) + "," + r1(p3[1]); };
    var labelAt = function (e, x, y) {
      if (dir === "right") { e.lx = x; e.ly = y - 6; e.anchor = "middle"; } else { e.lx = x + 8; e.ly = y + 4; e.anchor = "start"; }
    };
    edges.forEach(function (e) {
      var a = nodes[e.s], b = nodes[e.t], p0, p3, depth;
      if (e.self) {
        var loop = 26;
        if (dir === "right") {
          p0 = [a.x + a.w - 36, a.y]; p3 = [a.x + a.w - 14, a.y];
          e.d = cub(p0, [p0[0], a.y - loop], [p3[0], a.y - loop], p3);
          e.lx = (p0[0] + p3[0]) / 2; e.ly = a.y - loop * 0.75 - 5; e.anchor = "middle";
        } else {
          p0 = [a.x + a.w, a.y + 12]; p3 = [a.x + a.w, a.y + a.h - 12];
          e.d = cub(p0, [a.x + a.w + loop, p0[1]], [a.x + a.w + loop, p3[1]], p3);
          e.lx = a.x + a.w + loop * 0.75 + 6; e.ly = a.y + a.h / 2 + 4; e.anchor = "start";
        }
      } else if (e.back && a.lane === b.lane) {
        // a back edge arcs round the tail side of its lane, past every box between its ends
        var lo = Math.min(a.rank, b.rank), hi = Math.max(a.rank, b.rank);
        var between = nodes.filter(function (n) { return n.lane === a.lane && n.rank >= lo && n.rank <= hi; });
        var lane = laneGeo[a.lane], reach = 18 + FL.arcStep * e.nest;
        if (dir === "right") {
          p0 = [a.x + a.w / 2 + arcOff(e, e.s), a.y + a.h]; p3 = [b.x + b.w / 2 + arcOff(e, e.t), b.y + b.h];
          depth = Math.min(lane.start + lane.len - 4, maxOf(between, function (n) { return n.y + n.h; }) + reach);
          e.d = cub(p0, [p0[0], depth], [p3[0], depth], p3);
          e.lx = (p0[0] + p3[0]) / 2; e.ly = 0.125 * (p0[1] + p3[1]) + 0.75 * depth + 4; e.anchor = "middle";
        } else {
          p0 = [a.x + a.w, a.y + a.h / 2 + arcOff(e, e.s)]; p3 = [b.x + b.w, b.y + b.h / 2 + arcOff(e, e.t)];
          depth = Math.min(lane.start + lane.len - 4, maxOf(between, function (n) { return n.x + n.w; }) + reach);
          e.d = cub(p0, [depth, p0[1]], [depth, p3[1]], p3);
          e.lx = 0.125 * (p0[0] + p3[0]) + 0.75 * depth + 4; e.ly = (p0[1] + p3[1]) / 2 + 4; e.anchor = "start";
        }
      } else if (e.back) {
        // a back edge between lanes: an S-curve from the start side of its source to the end side of its target
        p0 = dir === "right" ? [a.x, a.y + a.h / 2] : [a.x + a.w / 2, a.y];
        p3 = exit(b);
        var k = 48;
        e.d = cub(p0, dir === "right" ? [p0[0] - k, p0[1]] : [p0[0], p0[1] - k], dir === "right" ? [p3[0] + k, p3[1]] : [p3[0], p3[1] + k], p3);
        labelAt(e, (p0[0] + p3[0]) / 2, (p0[1] + p3[1]) / 2);
      } else {
        var prev = exit(a), d = M0(prev), pieces = [];
        e.chain.slice(1, -1).forEach(function (q) {
          var v = V[q], enter = pt(v.m0, v.cc), leave = pt(v.m1, v.cc);
          d += curve(prev, enter); pieces.push([prev, enter]);
          d += "L" + r1(leave[0]) + "," + r1(leave[1]);
          prev = leave;
        });
        var end = entry(b);
        d += curve(prev, end); pieces.push([prev, end]);
        e.d = d;
        if (e.label) { var pc = pieces[e.labelSeg]; labelAt(e, (pc[0][0] + pc[1][0]) / 2, (pc[0][1] + pc[1][1]) / 2); }
      }
    });

    var width = Math.ceil(dir === "right" ? mainEnd : crossEnd), height = Math.ceil(dir === "right" ? crossEnd : mainEnd);
    edges.forEach(function (e) {
      if (!e.label) return;
      var w = textWidth(e.label, 12);
      width = Math.max(width, Math.ceil((e.anchor === "start" ? e.lx + w : e.lx + w / 2) + FL.margin / 2));
      height = Math.max(height, Math.ceil(e.ly + FL.margin / 2));
    });
    var laneBoxes = lanes.map(function (l, i) {
      var g = laneGeo[i];
      return dir === "right" ? { id: l.id, label: l.label, x: FL.margin, y: g.start, w: width - 2 * FL.margin, h: g.len }
        : { id: l.id, label: l.label, x: g.start, y: FL.margin, w: g.len, h: height - 2 * FL.margin };
    });
    return { type: "flow", dir: dir, width: width, height: height, hasLanes: hasLanes, lanes: laneBoxes, nodes: nodes, edges: edges,
      hasChange: nodes.some(function (n) { return n.change; }) || edges.some(function (e) { return e.change; }) };
  }

  /* Lanes as columns with lifelines, messages as numbered rows. */
  var SQ = { head: 34, margin: 16, firstRow: 38, row: 44, note: 16, self: 22, minGap: 150, pad: 68 };
  function layoutSequence(spec) {
    var lanes = spec.lanes.map(function (l) {
      return { id: l.id, label: l.label, tone: l.tone || "", note: l.note || "", w: Math.ceil(Math.max(96, textWidth(l.label, 13) + 32)) };
    });
    var ix = {};
    lanes.forEach(function (l, i) { ix[l.id] = i; });
    var ids = edgeIdsOf(spec.messages, "m");
    var messages = spec.messages.map(function (m, k) {
      return { id: ids[k], n: k + 1, from: m.from, to: m.to, a: ix[m.from], b: ix[m.to], label: m.label, labelW: textWidth(m.label, 12.5),
        note: m.note || "", style: m.style || "solid", tone: m.tone || "" };
    });
    var gaps = lanes.slice(1).map(function (l, i) { return Math.max(SQ.minGap, (lanes[i].w + l.w) / 2 + 24); }), rightExtra = 0;
    messages.forEach(function (m) {
      var need;
      if (m.a === m.b) {
        need = 48 + Math.max(m.labelW, textWidth(m.note, 12)) + 16;
        if (m.a < gaps.length) gaps[m.a] = Math.max(gaps[m.a], need); else rightExtra = Math.max(rightExtra, need);
        return;
      }
      var lo = Math.min(m.a, m.b), hi = Math.max(m.a, m.b);
      need = (Math.max(m.labelW, textWidth(m.note, 12)) + SQ.pad) / (hi - lo);
      for (var k = lo; k < hi; k++) gaps[k] = Math.max(gaps[k], need);
    });
    var x = SQ.margin + lanes[0].w / 2;
    lanes.forEach(function (l, i) { if (i) x += gaps[i - 1]; l.cx = x; l.x = x - l.w / 2; });
    var y = SQ.margin + SQ.head + SQ.firstRow;
    messages.forEach(function (m) {
      m.y = y; m.x1 = lanes[m.a].cx; m.x2 = lanes[m.b].cx;
      y += SQ.row + (m.note ? SQ.note : 0) + (m.a === m.b ? SQ.self : 0);
    });
    var lifeEnd = y - SQ.row + 22, last = lanes[lanes.length - 1];
    return { type: "sequence", width: Math.ceil(last.cx + Math.max(last.w / 2, rightExtra) + SQ.margin), height: Math.ceil(lifeEnd + SQ.margin),
      top: SQ.margin, head: SQ.head, lifeEnd: lifeEnd, lanes: lanes, messages: messages };
  }

  /* Layers as stacked isometric plates; a box's height is its size. */
  var ISO = { B: 46, pad: 34, step: 30, margin: 20, sq3: Math.sqrt(3) / 2 };
  function layoutLayers(spec) {
    var layerIx = {};
    spec.layers.forEach(function (l, i) { layerIx[l.id] = i; });
    var nodes = spec.nodes.map(function (n) {
      return { id: n.id, label: n.label, sub: n.sub || "", note: n.note || "", li: layerIx[n.layer], size: n.size == null ? 1 : n.size, tone: n.tone || "", dashed: !!n.dashed };
    });
    var ids = edgeIdsOf(spec.edges || [], "e");
    var edges = (spec.edges || []).map(function (e, k) { return { id: ids[k], from: e.from, to: e.to, weight: e.weight == null ? null : e.weight, style: e.style || "solid", tone: e.tone || "" }; });
    var B = ISO.B, pad = ISO.pad, sq3 = ISO.sq3;
    var maxSize = maxOf(nodes, function (n) { return n.size; });
    var boxH = function (n) { return 14 + 46 * Math.sqrt(n.size / maxSize); };
    var rows = spec.layers.map(function (l, li) {
      var row = nodes.filter(function (n) { return n.li === li; }).sort(function (a, b) { return b.size - a.size; });
      var nrows = Math.max(1, Math.ceil(row.length / 5));
      return { row: row, nrows: nrows, cols: Math.max(1, Math.ceil(row.length / nrows)) };
    });
    var maxCols = maxOf(rows, function (r) { return r.cols; });
    var P = function (x, y, z) { return [(x - y) * sq3, (x + y) * 0.5 - z]; };
    var plateLabelW = function (t) { return textWidth(t.toUpperCase(), 12, true) + t.length * 0.66; };
    // one placement for a cell size and a plate drop. Plates step forward as they drop, so no
    // plate hides another and no box rises onto another plate
    function place(cell, gapZ) {
      var front = 0;
      var plates = rows.map(function (r, li) {
        var ox = ((maxCols - r.cols) * cell) / 2, oy = front + pad, z = -li * gapZ;
        front = oy + r.nrows * cell + pad + ISO.step;
        r.row.forEach(function (n, k) { n.cx = ox + (k % r.cols) * cell + cell / 2; n.cy = oy + Math.floor(k / r.cols) * cell + cell / 2; n.z = z; });
        var x0 = ox - pad, x1 = ox + r.cols * cell + pad, y0 = oy - pad, y1 = oy + r.nrows * cell + pad;
        var p = { id: spec.layers[li].id, label: spec.layers[li].label, li: li, pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(function (q) { return P(q[0], q[1], z - 6); }) };
        var w = plateLabelW(p.label);
        p.labelAt = [p.pts[3][0] - 12, p.pts[3][1] + 4];
        p.labelBox = { x: p.pts[3][0] - 12 - w, y: p.pts[3][1] - 8, w: w, h: 16 };
        return p;
      });
      var boxes = nodes.map(function (n) {
        var h = boxH(n), cs = [[n.cx - B, n.cy - B], [n.cx + B, n.cy - B], [n.cx + B, n.cy + B], [n.cx - B, n.cy + B]];
        var centre = P(n.cx, n.cy, n.z + h), w = Math.max(textWidth(n.label, 12), n.sub ? textWidth(n.sub, 12, true) : 0) + 10;
        return { id: n.id, label: n.label, sub: n.sub, note: n.note, li: n.li, size: n.size, tone: n.tone, dashed: n.dashed, cx: n.cx, cy: n.cy, z: n.z, height: h,
          top: cs.map(function (q) { return P(q[0], q[1], n.z + h); }), bottom: cs.map(function (q) { return P(q[0], q[1], n.z); }), centre: centre,
          labelBox: { x: centre[0] - w / 2, y: centre[1] - (n.sub ? 12 : 8), w: w, h: n.sub ? 30 : 16 } };
      });
      return { plates: plates, boxes: boxes };
    }
    var hit = function (a, b) { return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; };
    var clash = function (bs) { return bs.some(function (a, i) { return bs.some(function (b, j) { return j > i && hit(a.labelBox, b.labelBox); }); }); };
    var inPoly = function (q, pts) {
      var inside = false;
      for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        var xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
        if (yi > q[1] !== yj > q[1] && q[0] < ((xj - xi) * (q[1] - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    };
    var rises = function (g) { return g.boxes.some(function (b) { return g.plates.some(function (p) { return p.li !== b.li && b.top.some(function (q) { return inPoly(q, p.pts); }); }); }); };
    var extent = function (g) {
      var pts = [];
      g.plates.forEach(function (p) { pts = pts.concat(p.pts); });
      g.boxes.forEach(function (b) { pts = pts.concat(b.bottom); });
      return (maxOf(pts, function (q) { return q[0]; }) - minOf(pts, function (q) { return q[0]; })) * (maxOf(pts, function (q) { return q[1]; }) - minOf(pts, function (q) { return q[1]; }));
    };
    var best = null, bestArea = Infinity;
    [150, 165, 180, 200, 220, 245].forEach(function (cell) {
      for (var gapZ = 60; gapZ <= 240; gapZ += 12) {
        var g = place(cell, gapZ);
        if (clash(g.boxes) || rises(g)) continue;
        var area = extent(g);
        if (area < bestArea) { best = g; bestArea = area; }
      }
    });
    if (!best) best = place(245, 240);
    var plates = best.plates, boxes = best.boxes, bix = {};
    boxes.forEach(function (b) { bix[b.id] = b; });
    edges.forEach(function (e) {
      var a = bix[e.from], b = bix[e.to], lift = 40 + Math.sqrt(Math.pow(b.cx - a.cx, 2) + Math.pow(b.cy - a.cy, 2)) * 0.15;
      e.pts = [P(a.cx, a.cy, a.z + a.height), P(a.cx, a.cy, a.z + a.height + lift), P(b.cx, b.cy, b.z + b.height + lift), P(b.cx, b.cy, b.z + b.height)];
    });
    // fit: shift every point so the drawing, labels included, starts at the margin
    var all = [], corners = function (r) { return [[r.x, r.y], [r.x + r.w, r.y + r.h]]; };
    plates.forEach(function (p) { all = all.concat(p.pts, corners(p.labelBox)); });
    boxes.forEach(function (b) { all = all.concat(b.top, b.bottom, corners(b.labelBox)); });
    edges.forEach(function (e) { all = all.concat(e.pts); });
    var sx = ISO.margin - minOf(all, function (q) { return q[0]; }), sy = ISO.margin - minOf(all, function (q) { return q[1]; });
    var shift = function (q) { return [r1(q[0] + sx), r1(q[1] + sy)]; };
    plates.forEach(function (p) { p.pts = p.pts.map(shift); p.labelAt = shift(p.labelAt); });
    boxes.forEach(function (b) { b.top = b.top.map(shift); b.bottom = b.bottom.map(shift); b.centre = shift(b.centre); });
    edges.forEach(function (e) { e.pts = e.pts.map(shift); });
    return { type: "layers", width: Math.ceil(maxOf(all, function (q) { return q[0]; }) + sx + ISO.margin), height: Math.ceil(maxOf(all, function (q) { return q[1]; }) + sy + ISO.margin),
      plates: plates, boxes: boxes, edges: edges };
  }

  function partsOf(spec) {
    var ix = {};
    var parts = spec.nodes.map(function (n, i) {
      ix[n.id] = i;
      return { id: n.id, label: n.label, sub: n.sub || "", note: n.note || "", tone: n.tone || "", group: n.group || "", size: n.size };
    });
    var ids = edgeIdsOf(spec.edges || [], "e");
    var links = (spec.edges || []).map(function (e, k) {
      return { id: ids[k], from: e.from, to: e.to, s: ix[e.from], t: ix[e.to], label: e.label || "", style: e.style || "solid", tone: e.tone || "" };
    });
    return { parts: parts, links: links };
  }
  function groupOrder(parts) { var out = []; parts.forEach(function (p) { if (out.indexOf(p.group) === -1) out.push(p.group); }); return out; }

  /* Strongly connected components (Tarjan): a component index per node. */
  function components(n, out) {
    var index = [], low = [], on = [], comp = [], stack = [], i = 0, cc = 0, v;
    for (v = 0; v < n; v++) { index.push(-1); low.push(0); on.push(false); comp.push(-1); }
    var visit = function (a) {
      index[a] = low[a] = i++; stack.push(a); on[a] = true;
      out[a].forEach(function (w) {
        if (index[w] < 0) { visit(w); low[a] = Math.min(low[a], low[w]); } else if (on[w]) low[a] = Math.min(low[a], index[w]);
      });
      if (low[a] === index[a]) { var w; do { w = stack.pop(); on[w] = false; comp[w] = cc; } while (w !== a); cc++; }
    };
    for (v = 0; v < n; v++) if (index[v] < 0) visit(v);
    return comp;
  }

  /* Dependency matrix: a row uses a column. What nothing depends on comes first, the
     foundations last, so healthy marks sit right of the diagonal. */
  function layoutMatrix(spec) {
    var pl = partsOf(spec), parts = pl.parts, links = pl.links, n = parts.length, out = parts.map(function () { return []; });
    links.forEach(function (l) { if (l.s !== l.t) out[l.s].push(l.t); });
    var comp = components(n, out), C = maxOf(comp) + 1, indeg = [], cout = [], k;
    for (k = 0; k < C; k++) { indeg.push(0); cout.push({}); }
    links.forEach(function (l) { var a = comp[l.s], b = comp[l.t]; if (a !== b && !cout[a][b]) { cout[a][b] = true; indeg[b]++; } });
    var groups = groupOrder(parts), gi = function (v) { return spec.order === "group" ? groups.indexOf(parts[v].group) : 0; };
    var firstOf = function (cc) { for (var v = 0; v < n; v++) if (comp[v] === cc) return v; return 0; };
    var ready = [], corder = [];
    for (k = 0; k < C; k++) if (!indeg[k]) ready.push(k);
    while (ready.length) {
      ready.sort(function (a, b) { return gi(firstOf(a)) - gi(firstOf(b)) || firstOf(a) - firstOf(b); });
      var cc = ready.shift();
      corder.push(cc);
      Object.keys(cout[cc]).forEach(function (d) { if (!--indeg[+d]) ready.push(+d); });
    }
    var order = [];
    corder.forEach(function (cc2) { for (var v = 0; v < n; v++) if (comp[v] === cc2) order.push(v); });
    if (spec.order === "group") { var base = order.slice(); order.sort(function (a, b) { return gi(a) - gi(b) || base.indexOf(a) - base.indexOf(b); }); }
    if (spec.order === "input") order = parts.map(function (p, v) { return v; });
    var at = {};
    order.forEach(function (v, i) { at[v] = i; });
    var CELL = 22, Mg = 16, HEAD = 30;
    var labelW = Math.ceil(maxOf(parts, function (p, v) { return textWidth((at[v] + 1) + "  " + p.label, 12.5); }) + 20);
    var bandW = groups.length > 1 ? 18 : 0, x0 = Mg + bandW + labelW, y0 = Mg + HEAD;
    var rows = order.map(function (v, i) { var p = parts[v]; return { id: p.id, label: p.label, sub: p.sub, note: p.note, tone: p.tone, group: p.group, k: i, y: y0 + i * CELL }; });
    var cells = links.filter(function (l) { return l.s !== l.t; }).map(function (l) {
      return { id: l.id, from: l.from, to: l.to, tone: l.tone, label: l.label, r: at[l.s], c: at[l.t], up: at[l.t] < at[l.s], cycle: comp[l.s] === comp[l.t], x: x0 + at[l.t] * CELL, y: y0 + at[l.s] * CELL };
    });
    var bands = [];
    if (bandW) rows.forEach(function (r, i) {
      var last = bands[bands.length - 1];
      if (last && last.key === r.group) last.to = i; else bands.push({ key: r.group, group: r.group || "other", from: i, to: i });
    });
    return { type: "matrix", width: x0 + n * CELL + Mg, height: y0 + n * CELL + Mg, x0: x0, y0: y0, CELL: CELL, bandW: bandW, labelW: labelW, rows: rows, cells: cells, bands: bands,
      cycles: cells.filter(function (cl) { return cl.cycle; }).length, ups: cells.filter(function (cl) { return cl.up && !cl.cycle; }).length };
  }

  /* Convex hull (monotone chain). */
  function hullOf(pts) {
    var p = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    if (p.length < 3) return p;
    var cross = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }, lo = [], up = [], i;
    for (i = 0; i < p.length; i++) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p[i]) <= 0) lo.pop(); lo.push(p[i]); }
    for (i = p.length - 1; i >= 0; i--) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p[i]) <= 0) up.pop(); up.push(p[i]); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }

  /* Force layout, run to rest once: the same spec gives the same picture. The live graph starts from it. */
  function layoutGraph(spec, room) {
    var pl = partsOf(spec), parts = pl.parts, links = pl.links, n = parts.length, groups = groupOrder(parts);
    var maxSize = maxOf(parts, function (p) { return p.size || 0; }, 1);
    parts.forEach(function (p) { p.r = p.size ? 6 + 12 * Math.sqrt(p.size / maxSize) : 8; p.lw = textWidth(p.label, 12) + 6; });
    var sorted = parts.slice().sort(function (a, b) { return groups.indexOf(a.group) - groups.indexOf(b.group); });
    var R0 = 60 + 26 * Math.sqrt(n);
    sorted.forEach(function (p, k) { var a = (2 * Math.PI * k) / n; p.x = Math.cos(a) * R0; p.y = Math.sin(a) * R0; });
    var pairs = links.filter(function (l) { return l.s !== l.t; }), L = 92 + 6 * Math.sqrt(n), i, j, a, b, dx, dy, d, k;
    var members = groups.map(function (g) { return parts.filter(function (p) { return p.group === g; }); });
    for (var it = 0, T = 1; it < 300; it++, T *= 0.989) {
      var f = parts.map(function () { return [0, 0]; });
      for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
        a = parts[i]; b = parts[j]; dx = a.x - b.x; dy = a.y - b.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < 0.01) { dx = (i - j) * 0.1; dy = 0.1; d2 = dx * dx + dy * dy; }
        d = Math.sqrt(d2);
        var need = a.r + b.r + 26 + (a.lw + b.lw) / 3, push = 9000 / d2 + (d < need ? (need - d) * 0.5 : 0);
        f[i][0] += (dx / d) * push; f[i][1] += (dy / d) * push; f[j][0] -= (dx / d) * push; f[j][1] -= (dy / d) * push;
      }
      for (k = 0; k < pairs.length; k++) {
        a = parts[pairs[k].s]; b = parts[pairs[k].t]; dx = b.x - a.x; dy = b.y - a.y; d = Math.sqrt(dx * dx + dy * dy) || 0.1;
        var pull = (d - L) * 0.045;
        f[pairs[k].s][0] += (dx / d) * pull; f[pairs[k].s][1] += (dy / d) * pull; f[pairs[k].t][0] -= (dx / d) * pull; f[pairs[k].t][1] -= (dy / d) * pull;
      }
      var centres = members.map(function (ms) { return [ms.reduce(function (s, p) { return s + p.x; }, 0) / ms.length, ms.reduce(function (s, p) { return s + p.y; }, 0) / ms.length]; });
      for (i = 0; i < n; i++) {
        var p = parts[i], ce = centres[groups.indexOf(p.group)], gk = groups.length > 1 && p.group ? 0.035 : 0;
        f[i][0] += (ce[0] - p.x) * gk - p.x * 0.01; f[i][1] += (ce[1] - p.y) * gk - p.y * 0.01;
        var m = Math.sqrt(f[i][0] * f[i][0] + f[i][1] * f[i][1]), cap = 24 * T;
        if (m > cap) { f[i][0] *= cap / m; f[i][1] *= cap / m; }
        p.x += f[i][0]; p.y += f[i][1];
      }
    }
    for (it = 0; it < 40; it++) for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
      a = parts[i]; b = parts[j]; dx = b.x - a.x; dy = b.y - a.y; d = Math.sqrt(dx * dx + dy * dy) || 0.1;
      var gapNeed = a.r + b.r + 6;
      if (d < gapNeed) { var half = (gapNeed - d) / 2; a.x -= (dx / d) * half; a.y -= (dy / d) * half; b.x += (dx / d) * half; b.y += (dy / d) * half; }
    }
    // spread the settled picture to use its room: gravity keeps it tight, labels need the air
    var spanX = maxOf(parts, function (p) { return p.x; }) - minOf(parts, function (p) { return p.x; }) || 1;
    var spread = clamp((room - 140) / spanX, 0.8, 1.8);
    parts.forEach(function (p) { p.x *= spread; p.y *= Math.min(spread, 1.3); });
    var Mg = 26, minX = minOf(parts, function (p) { return p.x - p.r; }), minY = minOf(parts, function (p) { return p.y - p.r - 30; });
    parts.forEach(function (p) { p.x = r1(p.x - minX + Mg); p.y = r1(p.y - minY + Mg); });
    return { type: "graph", width: Math.ceil(maxOf(parts, function (p) { return p.x + p.r + 6 + p.lw; }) + Mg), height: Math.ceil(maxOf(parts, function (p) { return p.y + p.r + 10; }) + Mg),
      nodes: parts, links: pairs, groups: groups.filter(Boolean) };
  }

  /* A tree with sizes that add up from the leaves; the icicle places it per zoom level. */
  function layoutTree(spec) {
    var nodes = [], seq = 0;
    var walk = function (x, depth, parent, path) {
      var p = path ? path + " / " + x.label : x.label;
      var node = { id: x.id != null ? x.id : "t" + (++seq), named: x.id != null, label: x.label, sub: x.sub || "", note: x.note || "", tone: x.tone || "", depth: depth, parent: parent, path: p, kids: [] };
      nodes.push(node);
      node.kids = (x.children || []).map(function (ch) { return walk(ch, depth + 1, node, p); });
      node.size = node.kids.length ? node.kids.reduce(function (s, kd) { return s + kd.size; }, 0) : (x.size != null ? x.size : 1);
      node.below = node.kids.length ? 1 + maxOf(node.kids, function (kd) { return kd.below; }) : 0;
      return node;
    };
    var rootNode = walk(spec.root, 0, null, "");
    var leaves = nodes.filter(function (n) { return !n.kids.length; }).length;
    return { type: "tree", nodes: nodes, root: rootNode, plotH: clamp(leaves * 22, 260, 520) };
  }

  function niceStep(span, want) {
    var raw = span / want, p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), m = raw / p;
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
  }

  /* A waterfall: children follow their parent, indented; every bar shares one axis. */
  function layoutTimeline(spec, room) {
    var raw = spec.spans.map(function (s) {
      return { id: s.id, label: s.label, sub: s.sub || "", note: s.note || "", tone: s.tone || "", start: s.start, end: s.end != null ? s.end : s.start + s.duration, parent: s.parent != null ? s.parent : null };
    });
    var rows = [];
    var kids = function (id) { return raw.filter(function (s) { return s.parent === id; }).sort(function (a, b) { return a.start - b.start || a.end - b.end; }); };
    var add = function (s, depth) { s.depth = depth; rows.push(s); kids(s.id).forEach(function (kd) { add(kd, depth + 1); }); };
    kids(null).forEach(function (s) { add(s, 0); });
    var marks = spec.marks || [];
    var t0 = Math.min(minOf(raw, function (s) { return s.start; }), minOf(marks, function (m) { return m.at; })), t1 = Math.max(maxOf(raw, function (s) { return s.end; }), maxOf(marks, function (m) { return m.at; }));
    var ROW = 28, Mg = 16, AX = 34, unit = spec.unit || "";
    var labelW = Math.ceil(Math.min(240, maxOf(rows, function (s) { return 14 * s.depth + textWidth(s.label, 12.5); }) + 24));
    var PLOT = clamp(room - labelW - 90 - 2 * Mg, 300, 760);
    var x0 = Mg + labelW, total = t1 - t0 || 1, X = function (t) { return x0 + ((t - t0) / total) * PLOT; };
    rows.forEach(function (s, k) { s.k = k; s.y = Mg + AX + k * ROW; s.x = X(s.start); s.w = Math.max(2, X(s.end) - X(s.start)); s.indent = 14 * s.depth; });
    var step = niceStep(total, PLOT > 520 ? 6 : 4), ticks = [];
    for (var t = Math.ceil(t0 / step) * step; t <= t1 + 1e-9; t += step) ticks.push({ t: Math.round(t * 1e6) / 1e6, x: X(t) });
    return { type: "timeline", width: x0 + PLOT + 90 + Mg, height: Mg + AX + rows.length * ROW + (marks.length ? 16 : 0) + Mg, foot: marks.length ? 16 : 0, step: step, x0: x0, plot: PLOT, unit: unit, spans: rows, ticks: ticks,
      total: total, marks: marks.map(function (m) { return { at: m.at, label: m.label, x: X(m.at) }; }) };
  }

  // ---- drawing: geometry in, SVG out; hover and focus light a part and its links ----
  var GLYPH = {
    step: "M-5,0h10M2,-3l3,3l-3,3",
    module: "M-5,-5h10v10h-10zM-5,0h10M0,-5v10",
    store: "M-5,-3a5,2 0 1,0 10,0a5,2 0 1,0 -10,0M-5,-3v6a5,2 0 0,0 10,0v-6",
    actor: "M0,-1.5a2.6,2.6 0 1,0 0,-5.2a2.6,2.6 0 1,0 0,5.2M-5,5.5a5,4.6 0 0,1 10,0",
    external: "M-5,0a5,5 0 1,0 10,0a5,5 0 1,0 -10,0M-5,0h10",
    decision: "M0,-5l5,5l-5,5l-5,-5z",
    gate: "M-5,5v-6a5,5 0 0,1 10,0v6",
    file: "M-4,-5h5l3,3v7h-8zM1,-5v3h3",
    queue: "M-5,-4h10M-5,0h10M-5,4h10"
  };
  var TONE_WORD = { info: "in focus", ok: "safe or cheap", warn: "needs attention", bad: "a blocker or a failure", gone: "removed" };

  function seg(label, options, current, onPick) {
    var buttons = {};
    var node = el("div", { class: c("seg"), role: "group", "aria-label": label }, options.map(function (o) {
      var b = el("button", { type: "button", "aria-pressed": String(o.id === current), text: o.label });
      b.addEventListener("click", function () { set(o.id); onPick(o.id); });
      buttons[o.id] = b;
      return b;
    }));
    function set(id) { Object.keys(buttons).forEach(function (k) { buttons[k].setAttribute("aria-pressed", String(k === id)); }); }
    return { node: node, set: set };
  }

  function svgRoot(g, title, kind) {
    var svg = sv("svg", { class: c("dg-svg"), viewBox: "0 0 " + g.width + " " + g.height, role: "group", "aria-label": title });
    svg.style.maxWidth = g.width + "px";
    svg.style.minWidth = Math.min(g.width, Math.max(280, Math.round(g.width * 0.68))) + "px";
    svg.setAttribute("data-kind", kind);
    return svg;
  }
  function markers(id, tones) {
    var seen = { "": true }, list = [""];
    tones.forEach(function (t) { if (t && !seen[t]) { seen[t] = true; list.push(t); } });
    return sv("defs", {}, list.map(function (t) {
      return sv("marker", { id: id + "-a" + (t ? "-" + t : ""), viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" },
        [sv("path", { class: c("ah" + (t ? " t-" + t : "")), d: "M1,1.5L9,5L1,8.5z" })]);
    }));
  }
  function markerRef(id, tone) { return "url(#" + id + "-a" + (tone ? "-" + tone : "") + ")"; }
  function poly(pts) { return "M" + pts.map(function (p) { return p.join(","); }).join("L") + "Z"; }
  function partAttrs(cls, id, label, extra) {
    var a = { class: c(cls), "data-id": id, tabindex: "0", role: "img", "aria-label": label };
    Object.keys(extra || {}).forEach(function (k) { a[k] = extra[k]; });
    return a;
  }
  function say(parts) { return parts.filter(Boolean).join(". "); }

  /* Lights a part, its neighbours and its links on hover or focus (class h), and the parts a
     story step names (class f). It reads the drawing by data-id, so a redraw needs no rewiring. */
  function makeLighter(fig, scope, links, describe, info, opts) {
    opts = opts || {};
    var nbr = {}, linkBy = {}, cur = null, hint = info ? info.textContent : "";
    var api = { hover: hover, story: story, onPick: null };
    links.forEach(function (l) {
      linkBy[l.id] = l;
      (nbr[l.from] = nbr[l.from] || {})[l.to] = true;
      (nbr[l.to] = nbr[l.to] || {})[l.from] = true;
    });
    function mark(cls, isOn) {
      var all = scope.querySelectorAll("[data-id]"), name = c(cls);
      for (var i = 0; i < all.length; i++) all[i].classList.toggle(name, !!isOn(all[i].getAttribute("data-id")));
    }
    function hover(id) {
      if (id === cur) return;
      cur = id;
      fig.classList.toggle(c("is-hover"), id != null);
      if (id == null) { mark("h", function () { return false; }); setInfo(null); return; }
      var own = linkBy[id];
      mark("h", function (x) {
        if (x === id) return true;
        if (own) return x === own.from || x === own.to;
        var l = linkBy[x];
        return l ? l.from === id || l.to === id : !!(nbr[id] && nbr[id][x]);
      });
      setInfo(id);
    }
    function story(ids) {
      var set = {}, on = !!(ids && ids.length);
      (ids || []).forEach(function (id) { set[id] = true; });
      fig.classList.toggle(c("is-story"), on);
      mark("f", function (x) { var l = linkBy[x]; return on && (set[x] || (l && set[l.from] && set[l.to])); });
    }
    function setInfo(id) {
      if (!info) return;
      info.textContent = "";
      var d = id != null && describe(id);
      if (!d) { info.textContent = hint; return; }
      info.appendChild(el("b", { text: d.title }));
      if (d.text) inlineInto(info, " — " + d.text);
    }
    function idOf(ev) { var t = ev.target && ev.target.closest ? ev.target.closest("[data-id]") : null; return t && scope.contains(t) ? t.getAttribute("data-id") : null; }
    if (!opts.noHover) {
      scope.addEventListener("pointerover", function (ev) { hover(idOf(ev)); });
      scope.addEventListener("pointerleave", function () { hover(null); });
      scope.addEventListener("focusin", function (ev) { hover(idOf(ev)); });
      scope.addEventListener("focusout", function () { hover(null); });
    }
    scope.addEventListener("click", function (ev) { var id = idOf(ev); if (id != null && api.onPick) api.onPick(id); });
    scope.addEventListener("keydown", function (ev) {
      if (ev.key !== "Enter" && ev.key !== " ") return;
      var id = idOf(ev);
      if (id != null && api.onPick) { ev.preventDefault(); api.onPick(id); }
    });
    return api;
  }

  function legendNode(items) {
    return div("legend", items.map(function (it) {
      var sw;
      if (it.style) sw = sv("svg", { class: c("sw e" + (it.style !== "solid" ? " s-" + it.style : "") + (it.tone ? " t-" + it.tone : "")), viewBox: "0 0 22 12", "aria-hidden": "true" }, [sv("path", { class: c("ln"), d: "M1,6H21" })]);
      else if (it.kind && GLYPH[it.kind]) sw = sv("svg", { class: c("sw"), viewBox: "-11 -6 22 12", "aria-hidden": "true" }, [sv("path", { class: c("gl"), d: GLYPH[it.kind] })]);
      else sw = sv("svg", { class: c("sw n" + (it.tone ? " t-" + it.tone : "") + (it.cls ? " " + it.cls : "")), viewBox: "0 0 22 12", "aria-hidden": "true" }, [sv("rect", { class: c("b"), x: "0.5", y: "0.5", width: "21", height: "11", rx: "3" })]);
      return el("span", {}, [sw, root.document.createTextNode(it.label)]);
    }));
  }

  function drawFlow(b, host, room, info) {
    var want = b.direction || "right", g = layoutFlow(b, want);
    // no direction given and far too wide for its room: lay it out down when that fits better
    if (!b.direction && g.width > room * 1.3) { var alt = layoutFlow(b, "down"); if (alt.width < g.width) g = alt; }
    var id = uid(), svg = svgRoot(g, b.title, "flow"), byId = {};
    g.nodes.forEach(function (n) { byId[n.id] = n; });
    svg.appendChild(markers(id, g.edges.map(function (e) { return e.tone; })));
    if (g.hasLanes) svg.appendChild(sv("g", { class: c("lanes") }, [].concat.apply([], g.lanes.map(function (l, i) {
      return [sv("rect", { class: c("lane" + (i % 2 ? " alt" : "")), x: r1(l.x), y: r1(l.y), width: r1(l.w), height: r1(l.h), rx: "6" }),
        sv("text", { class: c("lane-l"), x: r1(l.x + 12), y: r1(l.y + 20), text: l.label.toUpperCase() })];
    }))));
    svg.appendChild(sv("g", { class: c("edges") }, g.edges.map(function (e) {
      return sv("g", { class: c("e" + (e.style !== "solid" ? " s-" + e.style : "") + (e.tone ? " t-" + e.tone : "")), "data-id": e.id, "data-from": e.from, "data-to": e.to, "data-change": e.change || null }, [
        sv("path", { class: c("hit"), d: e.d }), sv("path", { class: c("ln"), d: e.d, "marker-end": markerRef(id, e.tone) }),
        e.label ? svInline({ class: c("el"), x: r1(e.lx), y: r1(e.ly), "text-anchor": e.anchor }, e.label) : null]);
    })));
    svg.appendChild(sv("g", { class: c("nodes") }, g.nodes.map(function (n) {
      var block = n.lines.length * FL.line + (n.sub ? 15 : 0), top = (n.h - block) / 2, note = n.kind === "note";
      var kids = [sv("rect", { class: c("b"), width: n.w, height: n.h, rx: note ? 3 : 8 })];
      if (!note) {
        kids.push(sv("rect", { class: c("nbar"), x: "0.5", y: "6", width: "3", height: n.h - 12, rx: "1.5" }));
        if (GLYPH[n.kind]) kids.push(sv("path", { class: c("gl"), transform: "translate(15," + r1(n.h / 2) + ")", d: GLYPH[n.kind] }));
      }
      n.lines.forEach(function (l, i) { kids.push(sv("text", { class: c("lab"), x: n.left, y: r1(top + 12.75 + i * FL.line), text: l })); });
      if (n.sub) kids.push(sv("text", { class: c("sub"), x: n.left, y: r1(top + n.lines.length * FL.line + 11), text: n.sub }));
      return sv("g", partAttrs("n k-" + n.kind + (n.tone ? " t-" + n.tone : ""), n.id, say([n.label, n.sub, n.change ? n.change + " in this change" : TONE_WORD[n.tone], n.note]),
        { transform: "translate(" + r1(n.x) + "," + r1(n.y) + ")", "data-change": n.change || null }), kids);
    })));
    host.appendChild(div("scroll", [svg]));
    return {
      links: g.edges, hasChange: g.hasChange,
      describe: function (x) {
        var n = byId[x];
        if (n) return { title: n.label, text: [n.sub ? "`" + n.sub + "`" : "", n.note].filter(Boolean).join(" · ") };
        var e = g.edges.filter(function (ed) { return ed.id === x; })[0];
        return e ? { title: byId[e.from].label + " → " + byId[e.to].label, text: e.label } : null;
      }
    };
  }

  function drawSequence(b, host, room, info) {
    var g = layoutSequence(b), id = uid(), svg = svgRoot(g, b.title, "sequence"), byId = {};
    g.lanes.forEach(function (l) { byId[l.id] = l; });
    svg.appendChild(markers(id, g.messages.map(function (m) { return m.tone; })));
    svg.appendChild(sv("g", { class: c("nodes") }, g.lanes.map(function (l) {
      return sv("g", partAttrs("n lane-h" + (l.tone ? " t-" + l.tone : ""), l.id, say([l.label, l.note])), [
        sv("line", { class: c("life"), x1: r1(l.cx), y1: g.top + g.head, x2: r1(l.cx), y2: r1(g.lifeEnd) }),
        sv("rect", { class: c("b"), x: r1(l.x), y: g.top, width: l.w, height: g.head, rx: "8" }),
        sv("text", { class: c("lab"), x: r1(l.cx), y: g.top + 21.5, "text-anchor": "middle", text: l.label })]);
    })));
    svg.appendChild(sv("g", { class: c("edges") }, g.messages.map(function (m) {
      var self = m.a === m.b, dirn = m.x2 >= m.x1 ? 1 : -1;
      var d = self ? "M" + r1(m.x1) + "," + m.y + "h40v" + (SQ.self - 4) + "h-40" : "M" + r1(m.x1) + "," + m.y + "H" + r1(m.x2);
      var bx = self ? m.x1 - 16 : m.x1 + dirn * 16, lx = self ? m.x1 + 48 : (m.x1 + m.x2) / 2, ly = self ? m.y + 13 : m.y - 10, anchor = self ? "start" : "middle";
      return sv("g", { class: c("e msg" + (m.style !== "solid" ? " s-" + m.style : "") + (m.tone ? " t-" + m.tone : "")), "data-id": m.id, "data-from": m.from, "data-to": m.to }, [
        sv("path", { class: c("hit"), d: d }), sv("path", { class: c("ln"), d: d, "marker-end": markerRef(id, m.tone) }),
        svInline({ class: c("el"), x: r1(lx), y: r1(ly), "text-anchor": anchor }, m.label),
        m.note ? svInline({ class: c("el2"), x: r1(lx), y: r1(self ? ly + 15 : m.y + 17), "text-anchor": anchor }, m.note) : null,
        sv("circle", { class: c("mnum"), cx: r1(bx), cy: m.y, r: "10" }), sv("text", { class: c("mnum-t"), x: r1(bx), y: m.y + 4.2, "text-anchor": "middle", text: String(m.n) })]);
    })));
    host.appendChild(div("scroll", [svg]));
    host.appendChild(el("ol", { class: c("sr") }, g.messages.map(function (m) { return el("li", { text: byId[m.from].label + " to " + byId[m.to].label + ": " + m.label.replace(/`/g, "") + (m.note ? " (" + m.note.replace(/`/g, "") + ")" : "") }); })));
    return {
      links: g.messages,
      describe: function (x) {
        if (byId[x]) return { title: byId[x].label, text: byId[x].note };
        var m = g.messages.filter(function (ms) { return ms.id === x; })[0];
        return m ? { title: m.n + ". " + byId[m.from].label + " → " + byId[m.to].label, text: m.label + (m.note ? " · " + m.note : "") } : null;
      }
    };
  }

  function drawLayers(b, host, room, info) {
    var g = layoutLayers(b), id = uid(), svg = svgRoot(g, b.title, "layers"), byId = {};
    g.boxes.forEach(function (bx) { byId[bx.id] = bx; });
    svg.appendChild(markers(id, g.edges.map(function (e) { return e.tone; })));
    // painter's order: bottom plate first, then boxes bottom layer first and back to front
    var plates = g.plates.slice().reverse();
    svg.appendChild(sv("g", { class: c("plates") }, plates.map(function (p) { return sv("path", { class: c("plate"), d: poly(p.pts) }); })));
    var boxes = g.boxes.slice().sort(function (a, z) { return z.li - a.li || a.cx + a.cy - (z.cx + z.cy); });
    svg.appendChild(sv("g", { class: c("nodes") }, boxes.map(function (bx) {
      var t = bx.top, u = bx.bottom;
      return sv("g", partAttrs("n box" + (bx.tone ? " t-" + bx.tone : "") + (bx.dashed ? " dash" : ""), bx.id, say([bx.label, bx.sub, "layer " + g.plates[bx.li].label, TONE_WORD[bx.tone], bx.note])), [
        sv("path", { class: c("face fl"), d: poly([t[3], t[2], u[2], u[3]]) }), sv("path", { class: c("face fr"), d: poly([t[2], t[1], u[1], u[2]]) }),
        sv("path", { class: c("face top"), d: poly(t) })]);
    })));
    var maxW = maxOf(g.edges, function (e) { return e.weight || 0; }, 1);
    svg.appendChild(sv("g", { class: c("edges") }, g.edges.map(function (e) {
      var d = "M" + e.pts[0].join(",") + "C" + e.pts[1].join(",") + " " + e.pts[2].join(",") + " " + e.pts[3].join(",");
      var ln = sv("path", { class: c("ln"), d: d, "marker-end": markerRef(id, e.tone) });
      if (e.weight) ln.style.strokeWidth = r1(0.8 + 1.6 * Math.sqrt(e.weight / maxW)) + "px";
      return sv("g", { class: c("e" + (e.style !== "solid" ? " s-" + e.style : "") + (e.tone ? " t-" + e.tone : "")), "data-id": e.id, "data-from": e.from, "data-to": e.to }, [sv("path", { class: c("hit"), d: d }), ln]);
    })));
    svg.appendChild(sv("g", { class: c("labels") }, plates.map(function (p) {
      return sv("text", { class: c("lane-l"), x: p.labelAt[0], y: p.labelAt[1], "text-anchor": "end", text: p.label.toUpperCase() });
    }).concat(boxes.map(function (bx) {
      return sv("g", { class: c("n lbl"), "data-id": bx.id }, [
        sv("text", { class: c("lab"), x: bx.centre[0], y: r1(bx.centre[1] + (bx.sub ? 0 : 4)), "text-anchor": "middle", text: bx.label }),
        bx.sub ? sv("text", { class: c("sub"), x: bx.centre[0], y: r1(bx.centre[1] + 14), "text-anchor": "middle", text: bx.sub }) : null]);
    }))));
    host.appendChild(div("scroll", [svg]));
    return {
      links: g.edges,
      describe: function (x) {
        var bx = byId[x];
        if (bx) return { title: bx.label, text: ["layer " + g.plates[bx.li].label, bx.sub ? "`" + bx.sub + "`" : "", bx.note].filter(Boolean).join(" · ") };
        var e = g.edges.filter(function (ed) { return ed.id === x; })[0];
        return e ? { title: byId[e.from].label + " → " + byId[e.to].label, text: "" } : null;
      }
    };
  }

  function drawMatrix(b, host, room, info) {
    var g = layoutMatrix(b), svg = svgRoot(g, b.title, "matrix"), S = g.CELL, n = g.rows.length, x0 = g.x0, y0 = g.y0, byId = {};
    g.rows.forEach(function (r) { byId[r.id] = r; });
    svg.appendChild(sv("rect", { class: c("mx-grid"), x: x0, y: y0, width: n * S, height: n * S }));
    svg.appendChild(sv("g", { class: c("mx-diag") }, g.rows.map(function (r) { return sv("rect", { x: x0 + r.k * S + 1, y: y0 + r.k * S + 1, width: S - 2, height: S - 2, rx: "3" }); })));
    svg.appendChild(sv("path", { class: c("mx-lines"), d: g.rows.slice(1).map(function (r) { return "M" + x0 + "," + r.y + "h" + (n * S) + "M" + (x0 + r.k * S) + "," + y0 + "v" + (n * S); }).join("") }));
    g.bands.forEach(function (bd) {
      var y = y0 + bd.from * S, h = (bd.to - bd.from + 1) * S;
      svg.appendChild(sv("path", { class: c("mx-sep"), d: "M16," + y + "H" + (x0 + n * S) + "M" + (x0 + bd.from * S) + "," + y0 + "V" + (y0 + n * S) }));
      if (h >= textWidth(bd.group, 12, true) + 8) svg.appendChild(sv("text", { class: c("mx-band"), transform: "translate(27," + r1(y + h / 2) + ") rotate(-90)", "text-anchor": "middle", text: bd.group.toUpperCase() }));
    });
    svg.appendChild(sv("g", { class: c("nodes") }, [].concat.apply([], g.rows.map(function (r) {
      var uses = g.cells.filter(function (cl) { return cl.from === r.id; }).map(function (cl) { return byId[cl.to].label; });
      return [sv("g", partAttrs("n mx-row" + (r.tone ? " t-" + r.tone : ""), r.id, say([(r.k + 1) + ". " + r.label, uses.length ? "uses " + uses.join(", ") : "uses nothing here", r.note])), [
        sv("rect", { class: c("b"), x: 16 + g.bandW, y: r.y + 1, width: g.labelW - 4, height: S - 2, rx: "3" }),
        sv("text", { class: c("lab"), x: x0 - 8, y: r.y + 15, "text-anchor": "end" }, [sv("tspan", { class: c("m"), text: (r.k + 1) + "  " }), sv("tspan", { text: r.label })])]),
        sv("g", { class: c("n mx-col"), "data-id": r.id }, [sv("text", { class: c("mx-cn"), x: x0 + r.k * S + S / 2, y: y0 - 9, "text-anchor": "middle", text: String(r.k + 1) })])];
    }))));
    svg.appendChild(sv("g", { class: c("edges") }, g.cells.map(function (cl) {
      return sv("g", { class: c("e mx-cell" + (cl.cycle ? " cyc" : cl.up ? " up" : "") + (cl.tone ? " t-" + cl.tone : "")), "data-id": cl.id, "data-from": cl.from, "data-to": cl.to }, [
        sv("rect", { class: c("hit"), x: cl.x, y: cl.y, width: S, height: S }),
        cl.cycle ? sv("path", { class: c("mk"), d: "M" + (cl.x + 5) + "," + (cl.y + 5) + "l" + (S - 10) + "," + (S - 10) + "m0," + (10 - S) + "l" + (10 - S) + "," + (S - 10) })
          : cl.up ? sv("path", { class: c("mk"), d: "M" + (cl.x + S / 2) + "," + (cl.y + 5) + "l" + (S / 2 - 5) + "," + (S - 10) + "h" + (10 - S) + "z" })
          : sv("rect", { class: c("mk"), x: cl.x + 5, y: cl.y + 5, width: S - 10, height: S - 10, rx: "3" })]);
    })));
    host.appendChild(div("scroll", [svg]));
    var legend = [{ label: "row uses column", cls: "mx-k" }];
    if (g.ups) legend.push({ label: "points up: a lower part uses a higher one", cls: "mx-k-up" });
    if (g.cycles) legend.push({ label: "part of a cycle", cls: "mx-k-cyc" });
    return {
      links: g.cells, legend: legend,
      hint: n + " parts, " + g.cells.length + " links" + (g.ups ? ", " + g.ups + " pointing up" : "") + (g.cycles ? ", " + g.cycles + " in a cycle" : "") + ". Hover or focus a row to light what it uses.",
      describe: function (x) {
        var r = byId[x];
        if (r) return { title: (r.k + 1) + ". " + r.label, text: r.note };
        var cl = g.cells.filter(function (ce) { return ce.id === x; })[0];
        return cl ? { title: byId[cl.from].label + " uses " + byId[cl.to].label, text: cl.cycle ? "part of a cycle" : cl.up ? "points up: a lower part uses a higher one" : cl.label } : null;
      }
    };
  }

  function drawTimeline(b, host, room, info) {
    var g = layoutTimeline(b, room), svg = svgRoot(g, b.title, "timeline"), top = 16 + 22, bottom = g.height - 16 - g.foot, byId = {};
    var fmt = function (v) { return Math.abs(v) >= 1000 && g.unit === "ms" ? Math.round(v / 100) / 10 + " s" : Math.round(v * 100) / 100 + (g.unit ? " " + g.unit : ""); };
    var tick = function (v) { return g.unit === "ms" && g.step >= 1000 ? Math.round(v / 100) / 10 + " s" : fmt(v); };
    g.spans.forEach(function (s) { byId[s.id] = s; });
    svg.appendChild(sv("g", { class: c("tl-rows") }, g.spans.filter(function (s) { return s.k % 2; }).map(function (s) { return sv("rect", { x: "16", y: s.y - 4, width: g.width - 32, height: "28" }); })));
    svg.appendChild(sv("g", { class: c("tl-axis") }, [].concat.apply([], g.ticks.map(function (t) {
      return [sv("path", { d: "M" + r1(t.x) + "," + top + "V" + bottom }), sv("text", { x: r1(t.x), y: top - 8, "text-anchor": "middle", text: tick(t.t) })];
    }))));
    svg.appendChild(sv("g", { class: c("nodes") }, g.spans.map(function (s) {
      var dur = fmt(s.end - s.start), inside = s.w > textWidth(dur, 12, true) + 14;
      return sv("g", partAttrs("n span" + (s.tone ? " t-" + s.tone : ""), s.id, say([s.label, "from " + fmt(s.start) + " to " + fmt(s.end), "takes " + dur, TONE_WORD[s.tone], s.note])), [
        sv("rect", { class: c("rowhit"), x: "16", y: s.y - 4, width: g.width - 32, height: "28" }),
        sv("text", { class: c("lab"), x: 24 + s.indent, y: s.y + 14, text: fit(s.label, g.x0 - 30 - s.indent, 12.5) }),
        sv("rect", { class: c("b"), x: r1(s.x), y: s.y + 2, width: r1(s.w), height: "16", rx: "3" }),
        sv("text", { class: c("tl-dur" + (inside ? " in" : "")), x: r1(inside ? s.x + s.w - 6 : s.x + s.w + 6), y: s.y + 14, "text-anchor": inside ? "end" : "start", text: dur })]);
    })));
    svg.appendChild(sv("g", { class: c("tl-marks") }, [].concat.apply([], g.marks.map(function (m) {
      var right = m.x + 4 + textWidth(m.label, 12) > g.width - 8;
      return [sv("path", { d: "M" + r1(m.x) + "," + top + "V" + (bottom + 14) }), svInline({ x: r1(m.x + (right ? -4 : 4)), y: bottom + 13, "text-anchor": right ? "end" : "start" }, m.label)];
    }))));
    host.appendChild(div("scroll", [svg]));
    return {
      links: g.spans.filter(function (s) { return s.parent; }).map(function (s, k) { return { id: "p" + k + "-" + s.id, from: s.parent, to: s.id }; }),
      describe: function (x) {
        var s = byId[x];
        return s ? { title: s.label, text: ["takes " + fmt(s.end - s.start), fmt(s.start) + " to " + fmt(s.end), Math.round((1000 * (s.end - s.start)) / g.total) / 10 + "% of the run", s.note].filter(Boolean).join(" · ") } : null;
      }
    };
  }

  function drawCode(b, host) {
    host.appendChild(codeBlock(b.code.text, b.code.lang || "text", { start: b.code.start || 1, highlight: b.code.highlight, numbers: true, file: b.code.file }));
    return { links: [], describe: function () { return null; }, noHover: true, noInfo: true };
  }

  var DRAW = { flow: drawFlow, sequence: drawSequence, layers: drawLayers, matrix: drawMatrix, timeline: drawTimeline, code: drawCode };

  /* Draw block b into its figure. Returns { lighter, redraw } for a story to drive. */
  function drawDiagram(b, fig, host, room) {
    if (b.diagram === "graph") return drawGraph(b, fig, host, room);
    if (b.diagram === "tree") return drawTree(b, fig, host, room);
    var info = el("p", { class: c("dg-info"), "aria-live": "polite" });
    var out = DRAW[b.diagram](b, host, room, info), legend = (b.legend || []).slice();
    if (out.hasChange) {
      fig.setAttribute("data-view", "both");
      host.insertBefore(seg("Show", [{ id: "before", label: "Before" }, { id: "after", label: "After" }, { id: "both", label: "Both" }], "both", function (v) { fig.setAttribute("data-view", v); }).node, host.firstChild);
      legend = legend.concat([{ label: "added", tone: "ok" }, { label: "removed", tone: "gone" }, { label: "changed", tone: "info" }]);
    }
    if (out.legend) legend = legend.concat(out.legend);
    if (!out.noInfo) { info.textContent = out.hint || "Hover or focus a part to light its links."; host.appendChild(info); }
    if (legend.length) host.appendChild(legendNode(legend));
    return { lighter: makeLighter(fig, host, out.links, out.describe, out.noInfo ? null : info, { noHover: out.noHover }) };
  }

  // ---- the live neighbourhood graph ---------------------------------------
  /* The settled layout is the start. Nodes ease towards targets: home, or, with a node in focus,
     the centre and a ring of its neighbours. A drag moves a node and its neighbours follow a
     little. The frame loop runs only while the graph is on screen in a visible tab and something
     moves; with reduced motion nothing drifts and every move is instant. */
  var visibility = null; /* set by render(): watch(node, fn(isVisible)) */
  function drawGraph(b, fig, host, room) {
    var g = layoutGraph(b, Math.min(room, 900)), live = b.live !== false, calm = reducedMotion();
    var W = g.width, H = Math.max(g.height, 260), id = uid(), svg = svgRoot({ width: W, height: H }, b.title, "graph");
    var by = {}, nbr = {}, groupLabel = {}, groupInfo = {};
    (b.groups || []).forEach(function (gr) { groupLabel[gr.id] = gr.label; groupInfo[gr.id] = gr.info || ""; });
    var nodes = g.nodes.map(function (p, k) {
      var n = { id: p.id, label: p.label, sub: p.sub, note: p.note, group: p.group, tone: p.tone, r: p.r, x: p.x, y: p.y, hx: p.x, hy: p.y, tx: p.x, ty: p.y, ph: k * 2.39996, dim: false };
      by[n.id] = n; nbr[n.id] = {};
      return n;
    });
    var links = g.links.map(function (l) { nbr[l.from][l.to] = true; nbr[l.to][l.from] = true; return { id: l.id, from: l.from, to: l.to, a: by[l.from], b: by[l.to], label: l.label, tone: l.tone, style: l.style }; });
    var hulls = g.groups.map(function (gid) { return { id: gid, members: nodes.filter(function (n) { return n.group === gid; }) }; }).filter(function (h) { return h.members.length > 1; });

    svg.appendChild(markers(id, links.map(function (l) { return l.tone; })));
    var hullG = sv("g", { class: c("hulls") });
    hulls.forEach(function (h) {
      h.path = sv("path", { class: c("hull") });
      h.text = sv("text", { class: c("hull-l"), "text-anchor": "middle", text: (groupLabel[h.id] || h.id).toUpperCase() });
      hullG.appendChild(h.path); hullG.appendChild(h.text);
    });
    svg.appendChild(hullG);
    svg.appendChild(sv("g", { class: c("edges") }, links.map(function (l) {
      l.hit = sv("path", { class: c("hit") });
      l.ln = sv("path", { class: c("ln"), "marker-end": markerRef(id, l.tone) });
      l.el = sv("g", { class: c("e" + (l.style !== "solid" ? " s-" + l.style : "") + (l.tone ? " t-" + l.tone : "")), "data-id": l.id, "data-from": l.from, "data-to": l.to }, [l.hit, l.ln]);
      return l.el;
    })));
    svg.appendChild(sv("g", { class: c("nodes") }, nodes.map(function (n) {
      n.c = sv("circle", { class: c("b"), r: r1(n.r) });
      n.t = sv("text", { class: c("lab glab"), text: n.label });
      n.el = sv("g", partAttrs("n gnode" + (n.tone ? " t-" + n.tone : ""), n.id, say([n.label, n.sub, groupLabel[n.group] || n.group, n.note]), live ? { role: "button" } : {}), [n.c, n.t]);
      return n.el;
    })));

    function paint() {
      nodes.forEach(function (n) {
        n.c.setAttribute("cx", r1(n.x)); n.c.setAttribute("cy", r1(n.y));
        n.t.setAttribute("x", r1(n.x + n.r + 5)); n.t.setAttribute("y", r1(n.y + 4));
      });
      links.forEach(function (l) {
        var a = l.a, z = l.b, dx = z.x - a.x, dy = z.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        var x1 = a.x + (dx / d) * a.r, y1 = a.y + (dy / d) * a.r, x2 = z.x - (dx / d) * (z.r + 2), y2 = z.y - (dy / d) * (z.r + 2);
        var path = "M" + r1(x1) + "," + r1(y1) + "Q" + r1((x1 + x2) / 2 - (dy / d) * d * 0.08) + "," + r1((y1 + y2) / 2 + (dx / d) * d * 0.08) + " " + r1(x2) + "," + r1(y2);
        l.hit.setAttribute("d", path); l.ln.setAttribute("d", path);
      });
      hulls.forEach(function (h) {
        var pts = hullOf(h.members.map(function (n) { return [r1(n.x), r1(n.y)]; }));
        h.path.setAttribute("d", pts.length > 2 ? poly(pts) : "M" + pts[0].join(",") + "L" + (pts[1] || pts[0]).join(","));
        h.text.setAttribute("x", r1(h.members.reduce(function (s, n) { return s + n.x; }, 0) / h.members.length));
        h.text.setAttribute("y", r1(minOf(h.members, function (n) { return n.y - n.r; }) - 18));
      });
    }
    paint();

    var wrapEl = div("gx" + (live ? " gx-live" : ""), [div("scroll", [svg])]);
    host.appendChild(wrapEl);
    if (!live) {
      var info = el("p", { class: c("dg-info"), "aria-live": "polite", text: "Hover or focus a node to light its links." });
      host.appendChild(info);
      if (b.legend) host.appendChild(legendNode(b.legend));
      return { lighter: makeLighter(fig, host, links, function (x) { var n = by[x]; return n ? { title: n.label, text: [n.sub ? "`" + n.sub + "`" : "", n.note].filter(Boolean).join(" · ") } : null; }, info) };
    }

    // ---- live: focus, the side panel, drag, the frame loop
    var panel = el("aside", { class: c("gx-panel"), "aria-live": "polite" }), focus = null, drag = null, visible = false, frame = 0, t0 = 0, storySet = null;
    var order = nodes.slice().sort(function (a, z) { return a.group < z.group ? -1 : a.group > z.group ? 1 : a.label < z.label ? -1 : 1; });
    wrapEl.appendChild(panel);
    if (b.legend) host.appendChild(legendNode(b.legend));

    function button(label, fn, cls) { var bt = el("button", { type: "button", class: c(cls || "gx-btn"), text: label }); bt.addEventListener("click", fn); return bt; }
    function overview(groupId) {
      panel.textContent = "";
      panel.appendChild(txt("div", "gx-k", groupId ? "Neighbourhood" : "Neighbourhoods"));
      if (groupId) {
        panel.appendChild(txt("h4", "gx-h", groupLabel[groupId] || groupId));
        if (groupInfo[groupId]) mdInto(panel, groupInfo[groupId]);
        panel.appendChild(el("ul", { class: c("gx-list") }, nodes.filter(function (n) { return n.group === groupId; }).map(function (n) { return el("li", {}, [button(n.label, function () { setFocus(n.id, true); }, "gx-link")]); })));
        panel.appendChild(button("All neighbourhoods", function () { overview(null); }));
        return;
      }
      panel.appendChild(txt("p", "gx-p", nodes.length + " nodes, " + links.length + " links. Click a node to put it in the centre with its neighbours round it; drag one to move it."));
      if (g.groups.length > 1) panel.appendChild(el("ul", { class: c("gx-list") }, g.groups.map(function (gid) {
        return el("li", {}, [button((groupLabel[gid] || gid) + " (" + nodes.filter(function (n) { return n.group === gid; }).length + ")", function () { overview(gid); }, "gx-link")]);
      })));
    }
    function card(n) {
      panel.textContent = "";
      panel.appendChild(txt("div", "gx-k", groupLabel[n.group] || n.group || "Node"));
      panel.appendChild(txt("h4", "gx-h", n.label));
      if (n.sub) panel.appendChild(txt("div", "gx-sub", n.sub));
      if (n.note) panel.appendChild(inl("p", "gx-p", n.note));
      [["Links to", function (l) { return l.from === n.id ? l.b : null; }], ["Linked from", function (l) { return l.to === n.id ? l.a : null; }]].forEach(function (pair) {
        var items = links.map(function (l) { var o = pair[1](l); return o ? { o: o, label: l.label } : null; }).filter(Boolean);
        if (!items.length) return;
        panel.appendChild(txt("div", "gx-k", pair[0]));
        panel.appendChild(el("ul", { class: c("gx-list") }, items.map(function (it) {
          return el("li", {}, [button(it.o.label, function () { setFocus(it.o.id, true); }, "gx-link")].concat(it.label ? [txt("span", "gx-via", it.label)] : []));
        })));
      });
      var at = order.indexOf(n);
      panel.appendChild(div("gx-nav", [
        button("Previous", function () { setFocus(order[(at - 1 + order.length) % order.length].id, true); }),
        button("Next", function () { setFocus(order[(at + 1) % order.length].id, true); }),
        button("Show all", function () { setFocus(null, true); })]));
    }
    function targets() {
      var cx = W / 2, cy = H / 2, ring = Math.min(W, H) * 0.34;
      nodes.forEach(function (n) { n.tx = n.hx; n.ty = n.hy; n.dim = false; });
      if (!focus) return;
      var f = by[focus], around = nodes.filter(function (n) { return nbr[focus][n.id]; })
        .sort(function (a, z) { return Math.atan2(a.hy - f.hy, a.hx - f.hx) - Math.atan2(z.hy - f.hy, z.hx - f.hx); });
      f.tx = cx; f.ty = cy;
      around.forEach(function (n, k) { var a = -Math.PI + (2 * Math.PI * (k + 0.5)) / around.length; n.tx = clamp(cx + Math.cos(a) * ring * 1.25, n.r + 8, W - n.r - 70); n.ty = clamp(cy + Math.sin(a) * ring, n.r + 8, H - n.r - 8); });
      nodes.forEach(function (n) { n.dim = n !== f && !nbr[focus][n.id]; });
    }
    function classes() {
      wrapEl.classList.toggle(c("gx-focus"), !!focus);
      nodes.forEach(function (n) {
        n.el.classList.toggle(c("x-dim"), n.dim && !(storySet && storySet[n.id]));
        n.el.classList.toggle(c("x-cur"), n.id === focus);
        n.el.setAttribute("aria-pressed", String(n.id === focus));
      });
      links.forEach(function (l) { var on = focus && (l.from === focus || l.to === focus); l.el.classList.toggle(c("x-dim"), !!focus && !on); l.el.classList.toggle(c("x-on"), !!on); });
      hullG.classList.toggle(c("x-dim"), !!focus);
    }
    function setFocus(nid, keepKeys) {
      focus = nid;
      targets(); classes();
      if (nid) card(by[nid]); else overview(null);
      if (keepKeys && nid) by[nid].el.focus({ preventScroll: true });
      wake();
    }
    function tick(now) {
      frame = 0;
      if (!visible) return;
      var moving = false, time = now - t0;
      nodes.forEach(function (n) {
        if (drag && drag.n === n) return;
        var dx = 0, dy = 0;
        if (!calm && !focus) { dx = Math.sin(time / 1700 + n.ph) * 2.2; dy = Math.cos(time / 2100 + n.ph * 1.3) * 2.2; }
        var gx = n.tx + dx - n.x, gy = n.ty + dy - n.y;
        if (Math.abs(gx) > 0.05 || Math.abs(gy) > 0.05) moving = true;
        if (calm) { n.x = n.tx; n.y = n.ty; } else { n.x += gx * 0.14; n.y += gy * 0.14; }
      });
      paint();
      if ((moving && !calm) || drag || (!calm && !focus)) frame = root.requestAnimationFrame(tick);
    }
    function wake() { if (visible && !frame) frame = root.requestAnimationFrame(tick); }
    function sleep() { if (frame) { root.cancelAnimationFrame(frame); frame = 0; } }
    teardown.push(sleep);
    if (visibility) visibility(wrapEl, function (on) { visible = on; if (on) wake(); else sleep(); });
    else { visible = true; wake(); }

    function nodeOf(ev) { var t = ev.target && ev.target.closest ? ev.target.closest("[data-id]") : null; return t ? by[t.getAttribute("data-id")] : null; }
    svg.addEventListener("pointerdown", function (ev) {
      var n = nodeOf(ev);
      if (!n || ev.button > 0) return;
      var box = svg.getBoundingClientRect();
      drag = { n: n, k: W / box.width, left: box.left, top: box.top, x0: ev.clientX, y0: ev.clientY, moved: false, ox: n.hx, oy: n.hy };
      try { svg.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    svg.addEventListener("pointermove", function (ev) {
      if (!drag) return;
      if (!drag.moved && Math.abs(ev.clientX - drag.x0) + Math.abs(ev.clientY - drag.y0) < 5) return;
      if (!drag.moved) { drag.moved = true; if (focus) setFocus(null); wrapEl.classList.add(c("gx-drag")); }
      var n = drag.n, x = clamp((ev.clientX - drag.left) * drag.k, n.r + 4, W - n.r - 4), y = clamp((ev.clientY - drag.top) * drag.k, n.r + 4, H - n.r - 4);
      n.x = n.hx = n.tx = x; n.y = n.hy = n.ty = y;
      nodes.forEach(function (o) { if (nbr[n.id][o.id]) { o.tx = o.hx + (x - drag.ox) * 0.3; o.ty = o.hy + (y - drag.oy) * 0.3; } });
      wake();
    });
    function drop(ev) {
      if (!drag) return;
      var d = drag;
      drag = null;
      wrapEl.classList.remove(c("gx-drag"));
      try { svg.releasePointerCapture(ev.pointerId); } catch (e) {}
      if (d.moved) nodes.forEach(function (o) { if (nbr[d.n.id][o.id]) { o.hx = clamp(o.tx, o.r + 4, W - o.r - 4); o.hy = clamp(o.ty, o.r + 4, H - o.r - 4); } });
      else setFocus(focus === d.n.id ? null : d.n.id, true);
      wake();
    }
    svg.addEventListener("pointerup", drop);
    svg.addEventListener("pointercancel", drop);
    wrapEl.addEventListener("keydown", function (ev) {
      var n = nodeOf(ev);
      if ((ev.key === "Enter" || ev.key === " ") && n) { ev.preventDefault(); setFocus(focus === n.id ? null : n.id, true); }
      else if (ev.key === "Escape" && focus) { ev.stopPropagation(); var was = by[focus]; setFocus(null); was.el.focus({ preventScroll: true }); }
      else if ((ev.key === "ArrowRight" || ev.key === "ArrowLeft") && focus && n) {
        ev.preventDefault(); ev.stopPropagation();
        setFocus(order[(order.indexOf(by[focus]) + (ev.key === "ArrowRight" ? 1 : -1) + order.length) % order.length].id, true);
      }
    });
    overview(null);
    return {
      lighter: {
        hover: function () {}, onPick: null,
        story: function (ids) { storySet = null; if (ids && ids.length) { storySet = {}; ids.forEach(function (x) { storySet[x] = true; }); } fig.classList.toggle(c("is-story"), !!storySet); nodes.forEach(function (n) { n.el.classList.toggle(c("f"), !!(storySet && storySet[n.id])); }); links.forEach(function (l) { l.el.classList.toggle(c("f"), !!(storySet && (storySet[l.id] || (storySet[l.from] && storySet[l.to])))); }); }
      }
    };
  }

  // ---- the zoomable icicle --------------------------------------------------
  /* Columns are depth, height is size. A click on a folder makes it the root; the breadcrumb and
     Escape lead back. Each zoom redraws at most a few hundred boxes. */
  function drawTree(b, fig, host, room) {
    var g = layoutTree(b), cur = g.root, W = clamp(Math.round(room), 280, 1100), H = g.plotH, Mg = 2, by = {};
    g.nodes.forEach(function (n) { by[n.id] = n; });
    var crumbs = el("nav", { class: c("crumbs"), "aria-label": "Path in the tree" });
    var svg = sv("svg", { class: c("dg-svg"), viewBox: "0 0 " + W + " " + (H + 2 * Mg), role: "group", "aria-label": b.title, "data-kind": "tree" });
    var layer = sv("g", { class: c("nodes") });
    var hint = "Click a box with children to zoom in. Escape goes up one level.";
    var info = el("p", { class: c("dg-info"), "aria-live": "polite", text: hint });
    var storySet = null, lighter;
    svg.appendChild(layer);
    host.appendChild(crumbs); host.appendChild(div("scroll", [svg])); host.appendChild(info);
    if (b.legend) host.appendChild(legendNode(b.legend));

    function share(n) { return Math.round((1000 * n.size) / (g.root.size || 1)) / 10 + "% of the whole"; }
    function draw(focusId) {
      var cols = clamp(Math.min(cur.below + 1, Math.floor(W / 132)), 1, 6), colW = (W - 2 * Mg) / cols;
      layer.textContent = "";
      var placeNode = function (n, y, h) {
        var rel = n.depth - cur.depth;
        if (rel >= cols || h < 0.6) return;
        var x = Mg + rel * colW, big = h >= 18, two = h >= 38, kids = n.kids.length > 0, isRoot = n === cur;
        var gEl = sv("g", partAttrs("n tnode d" + Math.min(rel, 3) + (n.tone ? " t-" + n.tone : "") + (kids || (isRoot && n.parent) ? " zoomable" : ""), n.id,
          say([n.path, fmtNum(n.size) + (b.unit ? " " + b.unit : ""), share(n), kids ? n.kids.length + " inside" : "", n.note]), { role: kids || (isRoot && n.parent) ? "button" : "img", tabindex: big ? "0" : "-1" }), [
          sv("rect", { class: c("b"), x: r1(x), y: r1(y), width: r1(colW - 3), height: r1(Math.max(0.5, h - 1.5)), rx: h > 6 ? 3 : 0 }),
          big ? sv("text", { class: c("lab"), x: r1(x + 8), y: r1(y + (two ? 16 : h / 2) + 4.5), text: fit(n.label, colW - 20, 12.5) }) : null,
          two ? sv("text", { class: c("sub"), x: r1(x + 8), y: r1(y + 34), text: fit(n.sub || fmtNum(n.size) + (b.unit ? " " + b.unit : ""), colW - 20, 11, true) }) : null]);
        if (storySet && storySet[n.id]) gEl.classList.add(c("f"));
        layer.appendChild(gEl);
        var at = y;
        n.kids.forEach(function (kd) { var kh = n.size ? (h * kd.size) / n.size : h / n.kids.length; placeNode(kd, at, kh); at += kh; });
      };
      placeNode(cur, Mg, H);
      crumbs.textContent = "";
      var chain = [];
      for (var n = cur; n; n = n.parent) chain.unshift(n);
      chain.forEach(function (n, i) {
        if (i) crumbs.appendChild(txt("span", "crumb-sep", "/"));
        if (n === cur) crumbs.appendChild(el("span", { class: c("crumb-cur"), "aria-current": "true", text: n.label }));
        else { var bt = el("button", { type: "button", class: c("crumb"), text: n.label }); bt.addEventListener("click", function () { zoom(n, n.id); }); crumbs.appendChild(bt); }
      });
      info.textContent = hint;
      if (focusId) { var target = layer.querySelector('[data-id="' + focusId + '"]'); if (target) target.focus({ preventScroll: true }); }
    }
    function zoom(n, focusId) { cur = n; draw(focusId); }
    function reveal(ids) { /* a story step may name a box the current zoom hides: go up until it shows */
      var need = ids.map(function (x) { return by[x]; }).filter(Boolean), top = cur, ok = function (r) { return need.every(function (n) { for (var p = n; p; p = p.parent) if (p === r) return n.depth - r.depth < 6; return false; }); };
      while (top.parent && !ok(top)) top = top.parent;
      if (top !== cur) cur = top;
    }
    lighter = makeLighter(fig, host, g.nodes.filter(function (n) { return n.parent; }).map(function (n) { return { id: "tl-" + n.id, from: n.parent.id, to: n.id }; }),
      function (x) { var n = by[x]; return n ? { title: n.path, text: [fmtNum(n.size) + (b.unit ? " " + b.unit : ""), share(n), n.note].filter(Boolean).join(" · ") } : null; }, info);
    host.addEventListener("click", function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest("[data-id]") : null, n = t && by[t.getAttribute("data-id")];
      if (!n) return;
      if (n === cur) { if (n.parent) zoom(n.parent, n.id); } else if (n.kids.length) zoom(n, n.id);
    });
    host.addEventListener("keydown", function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest("[data-id]") : null, n = t && by[t.getAttribute("data-id")];
      if ((ev.key === "Enter" || ev.key === " ") && n) { ev.preventDefault(); if (n === cur) { if (n.parent) zoom(n.parent, n.id); } else if (n.kids.length) zoom(n, n.id); }
      else if (ev.key === "Escape" && cur.parent) { ev.stopPropagation(); zoom(cur.parent, cur.id); }
    });
    draw(null);
    return {
      lighter: {
        hover: lighter.hover, onPick: null,
        story: function (ids) {
          storySet = null;
          if (ids && ids.length) { storySet = {}; ids.forEach(function (x) { storySet[x] = true; }); reveal(ids); }
          draw(null);
          fig.classList.toggle(c("is-story"), !!storySet);
        }
      }
    };
  }

  // ---- story: a diagram the reader walks step by step -----------------------
  var LEVEL_NAMES = [["simple", "Simple"], ["medium", "Medium"], ["detailed", "Detailed"]];
  /* pos is { i, level } restored from the saved record (or {}); save(pos) stores every move. */
  function mountStory(b, fig, host, room, pos, save) {
    var levels = b.levels ? LEVEL_NAMES.filter(function (l) { return Array.isArray(b.levels[l[0]]); }) : null;
    var level = levels ? (levels.some(function (l) { return l[0] === pos.level; }) ? pos.level : levels[0][0]) : null;
    var list = b.stepper === "list", isCode = b.diagram === "code";
    function steps() { return levels ? b.levels[level] : b.steps; }
    function idsOf(s) { return isCode ? (NthView.validate.lineSet(s.lines) || []).map(function (n) { return "L" + n; }) : (s.focus || []); }
    var i = typeof pos.i === "number" && pos.i % 1 === 0 && pos.i >= 0 && pos.i < steps().length ? pos.i : 0;

    var dg = div("story-dg"), panel = div("story-panel"), body = el("div", { class: c("step-body"), "aria-live": "polite" });
    var count = txt("span", "step-count", "");
    var prev = el("button", { type: "button", class: c("btn"), text: "Previous" }), next = el("button", { type: "button", class: c("btn btn-go"), text: "Next" });
    var listEl = list ? el("ol", { class: c("step-list") }) : null, levelSeg = null;
    prev.addEventListener("click", function () { go(i - 1); });
    next.addEventListener("click", function () { go(i + 1); });
    if (levels && levels.length > 1) {
      levelSeg = seg("Level of detail", levels.map(function (l) { return { id: l[0], label: l[1] }; }), level, function (id) {
        // keep the place: the first step of the new level that lights the current step's main part
        var main = idsOf(steps()[i])[0];
        level = id;
        var at = -1;
        steps().forEach(function (s, k) { if (at < 0 && main != null && idsOf(s).indexOf(main) !== -1) at = k; });
        i = at >= 0 ? at : Math.min(i, steps().length - 1);
        show(true);
      });
    }
    panel.appendChild(div("step-head", [prev, count, next].concat(levelSeg ? [levelSeg.node] : [])));
    panel.appendChild(list ? listEl : body);
    host.appendChild(div("story" + (list ? " story-list" : ""), [dg, panel]));
    fig.setAttribute("tabindex", "0");
    fig.setAttribute("aria-roledescription", "story");

    var api = drawDiagram(b, fig, dg, list && room > 760 ? room - 330 : room);
    if (api.lighter && "onPick" in api.lighter) api.lighter.onPick = function (id) {
      var all = steps(), n = all.length;
      for (var k = 1; k <= n; k++) { var at = (i + k) % n; if (idsOf(all[at]).indexOf(id) !== -1) { go(at); return; } }
    };

    function fill(node, s) {
      node.appendChild(txt("h4", "step-title", s.title));
      if (s.what) node.appendChild(inl("p", "step-what", s.what));
      if (s.why) { var why = el("p", { class: c("step-why") }, [el("b", { text: "Why: " })]); inlineInto(why, s.why); node.appendChild(why); }
      if (s.body) mdInto(node, s.body);
      if (s.code) node.appendChild(codeBlock(s.code.text, s.code.lang || "text", null));
    }
    function show(persist) {
      var all = steps(), s = all[i], ids = idsOf(s);
      api.lighter.story(ids);
      count.textContent = "Step " + (i + 1) + " of " + all.length;
      prev.disabled = i === 0; next.disabled = i === all.length - 1;
      if (list) {
        listEl.textContent = "";
        all.forEach(function (st, k) {
          var li = el("li", k === i ? { class: c("cur"), "aria-current": "step" } : {});
          if (k === i) fill(li, st);
          else { var bt = el("button", { type: "button", class: c("step-pick"), text: st.title }); bt.addEventListener("click", function () { go(k); }); li.appendChild(bt); }
          listEl.appendChild(li);
        });
      } else { body.textContent = ""; fill(body, s); }
      if (isCode && ids.length) {
        var pre = dg.querySelector("pre"), line = dg.querySelector('[data-id="' + ids[0] + '"]');
        if (pre && line && pre.scrollHeight > pre.clientHeight) pre.scrollTop = Math.max(0, line.offsetTop - pre.clientHeight / 3);
      }
      if (persist) save({ i: i, level: level });
    }
    function go(n) {
      n = clamp(n, 0, steps().length - 1);
      if (n === i) return;
      i = n;
      show(true);
    }
    fig.addEventListener("keydown", function (ev) {
      if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey) return;
      var tag = ev.target && ev.target.tagName;
      if (tag === "PRE" || tag === "SUMMARY") return;
      if (ev.key === "ArrowRight") go(i + 1);
      else if (ev.key === "ArrowLeft") go(i - 1);
      else if (ev.key === "Home") go(0);
      else if (ev.key === "End") go(steps().length - 1);
      else return;
      ev.preventDefault();
    });
    show(false);
  }

  // ---- charts: hand-drawn SVG at the width of their card ---------------------
  /* Series colours are fixed slots in a fixed order (--nv-s1..6), never cycled. Text stays in the
     text inks; a swatch beside it carries identity. Every mark answers hover and keyboard focus
     with a tooltip, and every chart has its numbers as a table under "Data table". */
  var tip = null; /* set by render() */
  function makeTip(container) {
    var node = el("div", { class: c("tip"), "aria-hidden": "true" }), raf = 0, px = 0, py = 0;
    container.appendChild(node);
    function place() {
      raf = 0;
      var w = node.offsetWidth, h = node.offsetHeight, vw = root.innerWidth, vh = root.innerHeight;
      node.style.transform = "translate(" + Math.round(clamp(px + 14, 8, Math.max(8, vw - w - 8))) + "px," + Math.round(py + 18 + h > vh ? Math.max(8, py - h - 12) : py + 18) + "px)";
    }
    teardown.push(function () { if (raf) root.cancelAnimationFrame(raf); });
    return {
      show: function (x, y, title, rows) {
        node.textContent = "";
        node.appendChild(txt("div", "tip-t", title));
        rows.forEach(function (r) {
          node.appendChild(div("tip-r", [el("i", { class: c("key s" + r.slot) }), txt("span", "tip-l", r.label), txt("b", "tip-v", r.value)]));
        });
        node.classList.add(c("on"));
        this.move(x, y);
      },
      move: function (x, y) { px = x; py = y; if (!raf) raf = root.requestAnimationFrame(place); },
      hide: function () { node.classList.remove(c("on")); }
    };
  }
  /* Marks carry data-k, an index into `tips`; hover and focus show that tip. */
  function wireMarks(svg, tips) {
    function kOf(ev) { var t = ev.target && ev.target.closest ? ev.target.closest("[data-k]") : null; return t ? { t: t, d: tips[+t.getAttribute("data-k")] } : null; }
    function mark(t) { var all = svg.querySelectorAll("[data-k]"); for (var i = 0; i < all.length; i++) all[i].classList.toggle(c("h"), all[i] === t); svg.classList.toggle(c("is-hover"), !!t); }
    svg.addEventListener("pointermove", function (ev) { var m = kOf(ev); if (m) { tip.show(ev.clientX, ev.clientY, m.d.title, m.d.rows); mark(m.t); } else { tip.hide(); mark(null); } });
    svg.addEventListener("pointerleave", function () { tip.hide(); mark(null); });
    svg.addEventListener("focusin", function (ev) { var m = kOf(ev); if (!m) return; var box = m.t.getBoundingClientRect(); tip.show(box.left + box.width / 2, box.top + box.height / 2, m.d.title, m.d.rows); mark(m.t); });
    svg.addEventListener("focusout", function () { tip.hide(); mark(null); });
  }
  function withUnit(v, unit) { return fmtNum(v) + (unit ? (unit === "%" ? "%" : " " + unit) : ""); }
  function chartLegend(labels) {
    return div("legend", labels.map(function (l, i) { return el("span", {}, [el("i", { class: c("key s" + (i + 1)) }), root.document.createTextNode(l)]); }));
  }
  function dataTable(head, rows) {
    var table = el("table", { class: c("table") }, [
      el("thead", {}, [el("tr", {}, head.map(function (h) { return el("th", { scope: "col", text: h }); }))]),
      el("tbody", {}, rows.map(function (r) { return el("tr", {}, r.map(function (v, i) { return el(i ? "td" : "th", i ? { text: v } : { scope: "row", text: v }); })); }))]);
    return el("details", { class: c("data") }, [el("summary", { text: "Data table" }), div("table-wrap", [table])]);
  }

  function drawBar(b, host, W) {
    var cats = b.categories, series = b.series, stacked = !!b.stacked && series.length > 1, multi = series.length > 1, unit = b.unit || "";
    var totals = cats.map(function (ct, i) { return series.reduce(function (s, se) { return s + se.values[i]; }, 0); });
    var max = stacked ? maxOf(totals) : maxOf(series, function (se) { return maxOf(se.values); });
    var step = niceStep(max || 1, W > 520 ? 5 : 3), top = Math.ceil((max || 1) / step - 1e-9) * step;
    var above = W < 440, labelW = above ? 0 : Math.min(maxOf(cats, function (ct) { return textWidth(ct, 12.5); }) + 14, W * 0.32);
    var valueW = textWidth(withUnit(top, unit), 12) + 12, x0 = labelW + 2, plotW = Math.max(60, W - x0 - valueW);
    var T = multi && !stacked ? 14 : 18, gap = 2, n = stacked || !multi ? 1 : series.length;
    var bandH = n * T + (n - 1) * gap, rowH = (above ? 18 : 0) + bandH + 14, H = cats.length * rowH + 26, tips = [];
    var svg = sv("svg", { class: c("chart"), viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "group", "aria-label": b.title });
    var X = function (v) { return (v / top) * plotW; };
    var grid = sv("g", { class: c("cgrid") });
    for (var t = 0; t <= top + 1e-9; t += step) {
      grid.appendChild(sv("path", { class: c(t ? "gl-h" : "gl-0"), d: "M" + r1(x0 + X(t)) + ",0V" + (H - 22) }));
      grid.appendChild(sv("text", { class: c("tick"), x: r1(x0 + X(t)), y: H - 7, "text-anchor": t ? "middle" : "start", text: withUnit(t, t ? unit : "") }));
    }
    svg.appendChild(grid);
    function bar(x, y, w, h, slot, round) {
      var r = round ? Math.min(4, w / 2, h / 2) : 0;
      var d = "M" + r1(x) + "," + r1(y) + "h" + r1(w - r) + (r ? "a" + r + "," + r + " 0 0 1 " + r + "," + r : "") + "v" + r1(h - 2 * r) + (r ? "a" + r + "," + r + " 0 0 1 -" + r + "," + r : "") + "h-" + r1(w - r) + "z";
      return sv("path", { class: c("fill s" + slot), d: d });
    }
    cats.forEach(function (ct, i) {
      var y = i * rowH + 7 + (above ? 18 : 0);
      svg.appendChild(sv("text", { class: c("cat"), x: above ? x0 : labelW - 8, y: above ? i * rowH + 15 : y + bandH / 2 + 4, "text-anchor": above ? "start" : "end", text: fit(ct, above ? W - 8 : labelW - 10, 12.5) }));
      if (stacked) {
        var at = 0, live = series.map(function (se, k) { return k; }).filter(function (k) { return series[k].values[i] > 0; });
        live.forEach(function (k, q) {
          var v = series[k].values[i], w = Math.max(1, X(v) - (q < live.length - 1 ? gap : 0));
          tips.push({ title: ct, rows: [{ slot: k + 1, label: series[k].label, value: withUnit(v, unit) }, { slot: 0, label: "Total", value: withUnit(totals[i], unit) }] });
          svg.appendChild(sv("g", { class: c("mark"), "data-k": tips.length - 1, tabindex: "0", role: "img", "aria-label": ct + ", " + series[k].label + ": " + withUnit(v, unit) }, [
            sv("rect", { class: c("hit"), x: r1(x0 + at), y: y - 6, width: r1(Math.max(8, X(v))), height: T + 12 }), bar(x0 + at, y, w, T, k + 1, q === live.length - 1)]));
          at += X(v);
        });
        svg.appendChild(sv("text", { class: c("val"), x: r1(x0 + X(totals[i]) + 6), y: y + T / 2 + 4, text: withUnit(totals[i], unit) }));
      } else series.forEach(function (se, k) {
        var v = se.values[i], by = y + k * (T + gap), w = Math.max(v > 0 ? 1 : 0, X(v));
        tips.push({ title: ct, rows: [{ slot: k + 1, label: se.label, value: withUnit(v, unit) }] });
        svg.appendChild(sv("g", { class: c("mark"), "data-k": tips.length - 1, tabindex: "0", role: "img", "aria-label": ct + (multi ? ", " + se.label : "") + ": " + withUnit(v, unit) }, [
          sv("rect", { class: c("hit"), x: x0, y: by - 1, width: r1(plotW + valueW), height: T + 2 }), w ? bar(x0, by, w, T, k + 1, true) : null,
          sv("text", { class: c("val"), x: r1(x0 + w + 6), y: by + T / 2 + 4, text: withUnit(v, unit) })]));
      });
    });
    if (multi) host.appendChild(chartLegend(series.map(function (se) { return se.label; })));
    host.appendChild(svg);
    wireMarks(svg, tips);
    host.appendChild(dataTable([""].concat(series.map(function (se) { return se.label + (unit ? " (" + unit + ")" : ""); })), cats.map(function (ct, i) { return [ct].concat(series.map(function (se) { return fmtNum(se.values[i]); })); })));
  }

  function drawLine(b, host, W) {
    var xv = b.x, series = b.series, unit = b.unit || "", n = xv.length, numeric = typeof xv[0] === "number";
    var xs = xv.map(function (v) { return numeric ? fmtNum(v) : v; }); /* the x values as labels: tooltip, table, accessible name */
    var min = minOf(series, function (se) { return minOf(se.values); }), max = maxOf(series, function (se) { return maxOf(se.values); });
    var lo0 = min >= 0 ? 0 : min, step = niceStep((max - lo0) || 1, 4), lo = Math.floor(lo0 / step + 1e-9) * step, hi = Math.max(lo + step, Math.ceil(max / step - 1e-9) * step);
    var ticks = [];
    for (var t = lo; t <= hi + 1e-9; t += step) ticks.push(Math.round(t * 1e6) / 1e6);
    var H = W < 440 ? 200 : 250, left = maxOf(ticks, function (v) { return textWidth(fmtNum(v), 12); }) + 10, topY = 12, bottom = H - 28;
    var Y = function (v) { return bottom - ((v - lo) / (hi - lo)) * (bottom - topY); };
    // direct labels at the line ends, only when they do not collide; the legend is always there
    var ends = series.map(function (se) { return Y(se.values[n - 1]); }), direct = series.length <= 4 && W >= 440;
    ends.forEach(function (a, i) { ends.forEach(function (z, j) { if (j > i && Math.abs(a - z) < 15) direct = false; }); });
    var rightW = direct ? maxOf(series, function (se) { return textWidth(series.length > 1 ? se.label : withUnit(se.values[n - 1], unit), 12); }) + 16 : 14;
    var right = W - rightW, sx = (right - left) / (n - 1), xSpan = numeric ? xv[n - 1] - xv[0] : 0;
    /* numbers sit on a linear scale, so unequal gaps stay unequal; strings are evenly spaced labels */
    var XV = function (v) { return left + ((v - xv[0]) / xSpan) * (right - left); };
    var X = function (i) { return numeric ? XV(xv[i]) : left + i * sx; };
    var nearest = function (px) {
      if (!numeric) return clamp(Math.round((px - left) / sx), 0, n - 1);
      var best = 0;
      for (var k = 1; k < n; k++) if (Math.abs(X(k) - px) < Math.abs(X(best) - px)) best = k;
      return best;
    };
    var svg = sv("svg", { class: c("chart chart-line"), viewBox: "0 0 " + W + " " + H, width: W, height: H, tabindex: "0", role: "img",
      "aria-label": b.title + ". " + series.length + " series over " + n + " points, from " + xs[0] + " to " + xs[n - 1] + ". Use the left and right arrow keys to read the values." });
    var grid = sv("g", { class: c("cgrid") });
    ticks.forEach(function (v) {
      grid.appendChild(sv("path", { class: c(v === lo ? "gl-0" : "gl-h"), d: "M" + r1(left) + "," + r1(Y(v)) + "H" + r1(right) }));
      grid.appendChild(sv("text", { class: c("tick"), x: r1(left - 6), y: r1(Y(v) + 4), "text-anchor": "end", text: fmtNum(v) }));
    });
    var every = Math.max(1, Math.ceil((maxOf(xs, function (s) { return textWidth(s, 12); }) + 10) / sx));
    if (numeric) { /* ticks at round values of the data range, not at the data points */
      var xStep = niceStep(xSpan, clamp(Math.floor((right - left) / (maxOf(xs, function (s) { return textWidth(s, 12); }) + 22)), 2, 7));
      for (var tv = Math.ceil(xv[0] / xStep - 1e-9) * xStep; tv <= xv[n - 1] + xSpan * 1e-9; tv += xStep) {
        var tx = XV(tv);
        grid.appendChild(sv("path", { class: c("gl-0"), d: "M" + r1(tx) + "," + bottom + "v4" }));
        grid.appendChild(sv("text", { class: c("tick"), x: r1(tx), y: H - 8, "text-anchor": tx - left < 8 ? "start" : right - tx < 8 ? "end" : "middle", text: fmtNum(Math.round(tv * 1e6) / 1e6) }));
      }
    } else xs.forEach(function (s, i) {
      if (i % every && i !== n - 1) return;
      if (i === n - 1 && (n - 1) % every && (n - 1) % every < every / 2) return;
      grid.appendChild(sv("text", { class: c("tick"), x: r1(X(i)), y: H - 8, "text-anchor": i === 0 ? "start" : i === n - 1 ? "end" : "middle", text: s }));
    });
    svg.appendChild(grid);
    series.forEach(function (se, k) {
      var d = se.values.map(function (v, i) { return (i ? "L" : "M") + r1(X(i)) + "," + r1(Y(v)); }).join("");
      if (b.area) svg.appendChild(sv("path", { class: c("area s" + (k + 1)), d: d + "L" + r1(X(n - 1)) + "," + r1(Y(lo)) + "L" + r1(X(0)) + "," + r1(Y(lo)) + "Z" }));
      svg.appendChild(sv("path", { class: c("line s" + (k + 1)), d: d }));
    });
    series.forEach(function (se, k) {
      svg.appendChild(sv("circle", { class: c("cdot s" + (k + 1)), cx: r1(X(n - 1)), cy: r1(ends[k]), r: "4" }));
      if (direct) svg.appendChild(sv("text", { class: c("val"), x: r1(X(n - 1) + 9), y: r1(ends[k] + 4), text: series.length > 1 ? se.label : withUnit(se.values[n - 1], unit) }));
    });
    var cross = sv("path", { class: c("cross") }), dots = series.map(function (se, k) { return sv("circle", { class: c("cdot hover s" + (k + 1)), r: "4" }); });
    var over = sv("g", { class: c("over") }, [cross].concat(dots));
    svg.appendChild(over);
    svg.appendChild(sv("rect", { class: c("hit"), x: 0, y: 0, width: W, height: H }));
    var cur = -1, box = null;
    function at(i, cx, cy) {
      cur = i;
      over.classList.add(c("on"));
      cross.setAttribute("d", "M" + r1(X(i)) + "," + topY + "V" + bottom);
      dots.forEach(function (d, k) { d.setAttribute("cx", r1(X(i))); d.setAttribute("cy", r1(Y(series[k].values[i]))); });
      tip.show(cx, cy, xs[i], series.map(function (se, k) { return { slot: k + 1, label: se.label, value: withUnit(se.values[i], unit) }; }));
    }
    function off() { cur = -1; box = null; over.classList.remove(c("on")); tip.hide(); }
    svg.addEventListener("pointerenter", function () { box = svg.getBoundingClientRect(); });
    svg.addEventListener("pointermove", function (ev) {
      if (!box) box = svg.getBoundingClientRect();
      var i = nearest((ev.clientX - box.left) * (W / box.width));
      if (i !== cur) at(i, ev.clientX, ev.clientY); else tip.move(ev.clientX, ev.clientY);
    });
    svg.addEventListener("pointerleave", off);
    function keyAt(i) { var r = svg.getBoundingClientRect(), k = r.width / W; at(i, r.left + X(i) * k, r.top + topY * k); }
    svg.addEventListener("focus", function () { if (cur < 0) keyAt(n - 1); });
    svg.addEventListener("blur", off);
    svg.addEventListener("keydown", function (ev) {
      var i = ev.key === "ArrowRight" ? cur + 1 : ev.key === "ArrowLeft" ? cur - 1 : ev.key === "Home" ? 0 : ev.key === "End" ? n - 1 : null;
      if (i === null) return;
      ev.preventDefault(); ev.stopPropagation();
      keyAt(clamp(i, 0, n - 1));
    });
    if (series.length > 1) host.appendChild(chartLegend(series.map(function (se) { return se.label; })));
    host.appendChild(svg);
    host.appendChild(dataTable([""].concat(series.map(function (se) { return se.label + (unit ? " (" + unit + ")" : ""); })), xs.map(function (s, i) { return [s].concat(series.map(function (se) { return fmtNum(se.values[i]); })); })));
  }

  function drawDonut(b, host, W) {
    var slices = b.slices, unit = b.unit || "", total = slices.reduce(function (s, x) { return s + x.value; }, 0);
    var S = Math.min(200, W), R = S / 2 - 3, r = R * 0.62, cx = S / 2, cy = S / 2, a0 = -Math.PI / 2, tips = [];
    var svg = sv("svg", { class: c("chart chart-donut"), viewBox: "0 0 " + S + " " + S, width: S, height: S, role: "group", "aria-label": b.title });
    var pt = function (rad, a) { return r1(cx + rad * Math.cos(a)) + "," + r1(cy + rad * Math.sin(a)); };
    slices.forEach(function (s, k) {
      var a1 = a0 + (s.value / total) * 2 * Math.PI, big = a1 - a0 > Math.PI ? 1 : 0, end = Math.min(a1, a0 + 2 * Math.PI - 0.0001), pct = Math.round((1000 * s.value) / total) / 10 + "%";
      tips.push({ title: s.label, rows: [{ slot: k + 1, label: withUnit(s.value, unit), value: pct }] });
      svg.appendChild(sv("path", { class: c("mark slice fill s" + (k + 1)), "data-k": k, tabindex: "0", role: "img", "aria-label": s.label + ": " + withUnit(s.value, unit) + ", " + pct,
        d: "M" + pt(R, a0) + "A" + R + "," + R + " 0 " + big + " 1 " + pt(R, end) + "L" + pt(r, end) + "A" + r1(r) + "," + r1(r) + " 0 " + big + " 0 " + pt(r, a0) + "Z" }));
      a0 = a1;
    });
    svg.appendChild(sv("text", { class: c("donut-v"), x: cx, y: cy + (b.total || unit ? 0 : 7), "text-anchor": "middle", text: fmtNum(total) }));
    if (b.total || unit) svg.appendChild(sv("text", { class: c("donut-l"), x: cx, y: cy + 18, "text-anchor": "middle", text: fit(b.total || unit, r * 1.7, 11.5) }));
    wireMarks(svg, tips);
    host.appendChild(div("donut", [svg, el("ul", { class: c("donut-legend") }, slices.map(function (s, k) {
      return el("li", {}, [el("i", { class: c("key s" + (k + 1)) }), txt("span", "donut-n", s.label), txt("b", "donut-x", withUnit(s.value, unit)), txt("span", "donut-p", Math.round((1000 * s.value) / total) / 10 + "%")]);
    }))]));
    host.appendChild(dataTable(["", unit ? "Value (" + unit + ")" : "Value", "Share"], slices.map(function (s) { return [s.label, fmtNum(s.value), Math.round((1000 * s.value) / total) / 10 + "%"]; })));
  }

  var CHART = { bar: drawBar, line: drawLine, donut: drawDonut };
  function provenanceNode(b) {
    if (b.illustrative === true) return el("p", { class: c("prov") }, [txt("span", "tag", "Illustrative"), root.document.createTextNode(" Numbers chosen to show the shape, not measured." + (b.source ? " " + b.source : ""))]);
    return b.source ? txt("p", "prov", "Source: " + b.source) : null;
  }

  // ---- blocks that need no layout -------------------------------------------
  function copyBlock(b) {
    var pre = el("pre", { tabindex: "0", text: b.text }), btn = el("button", { type: "button", class: c("btn btn-go copy-btn"), text: "Copy" }), timer = 0;
    btn.addEventListener("click", function () {
      var done = function () { btn.textContent = "Copied"; root.clearTimeout(timer); timer = root.setTimeout(function () { btn.textContent = "Copy"; }, 1600); };
      var select = function () { /* clipboard blocked: select the text so one key press copies it */
        try { var range = root.document.createRange(); range.selectNodeContents(pre); var sel = root.getSelection(); sel.removeAllRanges(); sel.addRange(range); btn.textContent = "Selected"; } catch (e) {}
      };
      try { root.navigator.clipboard.writeText(b.text).then(done, select); } catch (e) { select(); }
    });
    teardown.push(function () { root.clearTimeout(timer); });
    return div("copyblock", (b.label ? [txt("div", "copy-label", b.label)] : []).concat([pre, btn]));
  }
  function toneCell(tag, cls, cell) {
    var isObj = cell && typeof cell === "object", node = el(tag, { class: c(cls + (isObj && cell.tone ? " tone-" + cell.tone : "")) });
    if (isObj && cell.tone) node.appendChild(el("i", { class: c("dot"), title: cell.tone }));
    return inlineInto(node, isObj ? cell.text : cell);
  }
  var STATIC = {
    prose: function (b) { return mdInto(div("prose"), b.text); },
    takeaway: function (b) { return takeawayNode(b.text); },
    stats: function (b) {
      return div("card", (b.title ? [txt("h3", "card-title", b.title)] : []).concat([div("stats", b.items.map(function (it) {
        return div("stat" + (it.tone ? " tone-" + it.tone : ""), [txt("div", "stat-l", it.label), txt("div", "stat-v", it.value)]
          .concat(it.delta ? [txt("div", "stat-d", it.delta)] : []).concat(it.note ? [inl("div", "stat-n", it.note)] : []));
      })), provenanceNode(b)].filter(Boolean)));
    },
    table: function (b) {
      var table = el("table", { class: c("table compare") }, [
        el("thead", {}, [el("tr", {}, b.columns.map(function (h) { return el("th", { scope: "col", text: h }); }))]),
        el("tbody", {}, b.rows.map(function (r) { return el("tr", {}, [el("th", { scope: "row", text: r.label })].concat(r.cells.map(function (cell) { return toneCell("td", "", cell); }))); }))]);
      if (b.title) table.insertBefore(el("caption", { text: b.title }), table.firstChild);
      return div("card" + (b.wide ? " wide" : ""), [div("table-wrap", [table])]);
    },
    grid: function (b) {
      return div("gridblock" + (b.wide ? " wide" : ""), (b.title ? [txt("h3", "card-title", b.title)] : []).concat([div("grid", b.cells.map(function (cell, i) {
        return el("article", { class: c("cell" + (cell.tone ? " tone-" + cell.tone : "")) }, [
          div("cell-head", [txt("span", "letter", String.fromCharCode(65 + i)), txt("h4", "cell-title", cell.title)].concat(cell.tag ? [txt("span", "tag", cell.tag)] : [])),
          inl("p", "cell-text", cell.text)]);
      }))]));
    },
    beforeAfter: function (b) {
      var side = function (o, word, cls) {
        return div("ba-side " + cls, [txt("div", "ba-k", word), txt("h4", "ba-title", o.title), el("ul", {}, o.points.map(function (p) { return inl("li", "", p); }))]);
      };
      return div("card", (b.title ? [txt("h3", "card-title", b.title)] : []).concat([div("ba", [side(b.before, "Before", "ba-before"), el("div", { class: c("ba-arrow"), "aria-hidden": "true", text: "→" }), side(b.after, "After", "ba-after")])]));
    },
    copy: copyBlock,
    alts: function (b) {
      return div("alts" + (b.cols ? " cols" : ""), b.items.map(function (it) {
        var a = el("article", { class: c("alt") }, [txt("h3", "alt-title", it.title)]);
        mdInto(a, it.text);
        if (it.copy) a.appendChild(copyBlock(it.copy));
        return a;
      }));
    },
    glossary: function (b) {
      return el("dl", { class: c("glossary") }, [].concat.apply([], b.terms.map(function (t) {
        var dd = inl("dd", "", t.definition);
        if (t.source) dd.appendChild(txt("small", "gl-src", t.source));
        return [el("dt", { text: t.term }), dd];
      })));
    },
    sources: function (b) {
      return div("sources", b.items.map(function (it) {
        var cap = el("figcaption", {}, [it.href ? el("a", { href: it.href, target: "_blank", rel: "noopener noreferrer", text: it.title }) : txt("span", "src-title", it.title)]);
        if (it.note) cap.appendChild(inl("span", "src-note", it.note));
        return el("figure", { class: c("source") }, [el("blockquote", { text: it.quote }), cap]);
      }));
    }
  };
  function takeawayNode(text) { var p = el("p", { class: c("takeaway") }, [el("b", { text: "Takeaway: " })]); return inlineInto(p, text); }

  // ---- view-specific rendering: data is already valid here ---------------
  function render(container, data) {
    var doc = root.document, key = storageKey(data), saved = loadState(key) || {};
    var sections = data.sections, total = sections.length, byId = {};
    sections.forEach(function (s, i) { byId[s.id] = i; });
    var state = { read: {}, stories: {}, open: {}, theme: "auto", width: root.innerWidth >= 1600 ? "wide" : "compact", at: null, done: saved.done === true };
    // restore field by field: anything that no longer matches the data is dropped
    if (saved.read && typeof saved.read === "object") Object.keys(saved.read).forEach(function (id) { if (byId[id] !== undefined && saved.read[id] === true) state.read[id] = true; });
    if (saved.stories && typeof saved.stories === "object") Object.keys(saved.stories).forEach(function (k) { var p = saved.stories[k]; if (p && typeof p === "object" && typeof p.i === "number") state.stories[k] = { i: p.i, level: typeof p.level === "string" ? p.level : null }; });
    if (saved.open && typeof saved.open === "object") Object.keys(saved.open).forEach(function (k) { if (saved.open[k] === true) state.open[k] = true; });
    if (["auto", "light", "dark"].indexOf(saved.theme) !== -1) state.theme = saved.theme;
    if (["compact", "wide", "full"].indexOf(saved.width) !== -1) state.width = saved.width;
    if (typeof saved.at === "string" && byId[saved.at] !== undefined) state.at = saved.at;
    var resumed = !!saved.v && (Object.keys(state.read).length > 0 || Object.keys(state.stories).length > 0 || (state.at !== null && byId[state.at] > 0));
    function persist() { saveState(key, { read: state.read, stories: state.stories, open: state.open, theme: state.theme, width: state.width, at: state.at, done: state.done }); }

    container.setAttribute("data-theme", state.theme);
    container.setAttribute("data-width", state.width);
    if (container.parentNode === doc.body) doc.body.style.margin = "0";
    tip = makeTip(container);

    // ---- one observer draws visuals as they near the viewport; one tells live parts when to rest
    var IO = root.IntersectionObserver, lazyMap = new Map(), eager = [], charts = [], watched = [];
    function drawDue(due) {
      var widths = due.map(function (d) { return d.host.clientWidth; }); /* read every width, then write */
      due.forEach(function (d, i) { d.host.classList.remove(c("pending")); d.draw(Math.max(240, widths[i] || 640)); });
    }
    var lazyIO = LAZY && IO ? new IO(function (entries) {
      var due = [];
      entries.forEach(function (e) {
        var d = e.isIntersecting && lazyMap.get(e.target);
        if (d) { lazyIO.unobserve(e.target); lazyMap.delete(e.target); due.push(d); }
      });
      if (due.length) drawDue(due);
    }, { rootMargin: LAZY_MARGIN }) : null;
    function lazy(node, host, draw) {
      var d = { host: host, draw: draw };
      if (lazyIO) { lazyMap.set(node, d); lazyIO.observe(node); } else eager.push(d);
    }
    var visIO = IO ? new IO(function (entries) {
      entries.forEach(function (e) { watched.forEach(function (w) { if (w.node === e.target) { w.on = e.isIntersecting; w.fn(w.on && !doc.hidden); } }); });
    }) : null;
    visibility = function (node, fn) {
      if (!visIO) { fn(true); return; }
      watched.push({ node: node, fn: fn, on: false });
      visIO.observe(node);
    };
    listen(doc, "visibilitychange", function () { watched.forEach(function (w) { w.fn(w.on && !doc.hidden); }); });
    teardown.push(function () { if (lazyIO) lazyIO.disconnect(); if (visIO) visIO.disconnect(); lazyMap.clear(); });

    function visual(b, bkey) {
      var chart = b.type === "chart", host = div("fig-body pending" + (chart ? " pending-chart" : ""));
      var fig = el("figure", { class: c("fig card " + (chart ? "fig-chart" : "dg dg-" + b.diagram) + ((b.wide || b.diagram === "layers") ? " wide" : "")) }, [el("figcaption", { class: c("fig-title"), text: b.title }), host]);
      if (chart) { var prov = provenanceNode(b); if (prov) fig.appendChild(prov); }
      if (b.takeaway) fig.appendChild(takeawayNode(b.takeaway));
      lazy(fig, host, function (w) {
        if (chart) { var item = { host: host, b: b, w: w }; charts.push(item); CHART[b.chart](b, host, w); }
        else if (b.type === "story") mountStory(b, fig, host, w, state.stories[bkey] || {}, function (pos) { state.stories[bkey] = pos; persist(); });
        else drawDiagram(b, fig, host, w);
      });
      return fig;
    }
    function block(b, bkey) {
      if (b.type === "diagram" || b.type === "story" || b.type === "chart") return visual(b, bkey);
      if (b.type === "details") {
        var d = el("details", { class: c("more") }, [el("summary", {}, [txt("span", "more-t", b.summary)].concat(b.hint ? [txt("small", "", b.hint)] : [])), mdInto(div("more-in"), b.text)]);
        if (state.open[bkey]) d.open = true;
        d.addEventListener("toggle", function () { if (d.open) state.open[bkey] = true; else delete state.open[bkey]; persist(); });
        return d;
      }
      return STATIC[b.type](b);
    }

    // ---- the page
    var railId = uid(), secEls = {}, railItems = {}, sentinels = [], current = null;
    var readCount = txt("span", "read-count", ""), fill = el("i", {});
    var rail = el("nav", { class: c("rail"), id: railId, "aria-label": "Contents" }, [txt("div", "rail-h", "Contents")]);
    var railList = el("ol", {});
    rail.appendChild(railList);
    var contentsBtn = el("button", { type: "button", class: c("btn contents-btn"), "aria-expanded": "false", "aria-controls": railId, text: "Contents" });
    var themeBtn = el("button", { type: "button", class: c("btn theme-btn"), title: "Colour theme: follow the system, light or dark" });
    var widthSeg = seg("Page width", [{ id: "compact", label: "Compact" }, { id: "wide", label: "Wider" }, { id: "full", label: "Full" }], state.width, function (w) {
      state.width = w; container.setAttribute("data-width", w); persist(); root.setTimeout(refit, 0);
    });
    widthSeg.node.classList.add(c("width-seg"));
    function themeLabel() { themeBtn.textContent = "Theme: " + state.theme; }
    themeBtn.addEventListener("click", function () {
      state.theme = state.theme === "auto" ? "light" : state.theme === "light" ? "dark" : "auto";
      container.setAttribute("data-theme", state.theme); themeLabel(); persist();
    });
    themeLabel();
    function setRail(open) { container.classList.toggle(c("rail-open"), open); contentsBtn.setAttribute("aria-expanded", String(open)); }
    contentsBtn.addEventListener("click", function () { setRail(!container.classList.contains(c("rail-open"))); });

    var bar = el("div", { class: c("bar") }, [div("bar-in", [contentsBtn, txt("span", "bar-title", data.title), readCount,
      div("tools", [themeBtn, widthSeg.node, restartButton(container, data, key)])]), el("div", { class: c("progress"), "aria-hidden": "true" }, [fill])]);
    var main = el("main", { class: c("doc") });
    main.appendChild(el("header", { class: c("head") }, [el("h1", { class: c("title"), text: data.title })].concat(data.subtitle ? [txt("p", "subtitle", data.subtitle)] : [])));
    main.appendChild(div("short", [txt("div", "short-k", "In short"), inl("p", "", data.inShort)]));

    sections.forEach(function (s, si) {
      var num = (si < 9 ? "0" : "") + (si + 1);
      var h2 = el("h2", { tabindex: "-1" }, [txt("span", "num", num), doc.createTextNode(s.title)]);
      var sec = el("section", { class: c("sec"), id: "nthview-sec-" + s.id, "data-sec": s.id }, [h2]);
      if (s.lede) sec.appendChild(inl("p", "lede", s.lede));
      s.blocks.forEach(function (b, bi) { sec.appendChild(block(b, s.id + ":" + bi)); });
      var end = el("div", { class: c("sec-end"), "data-sec": s.id, "aria-hidden": "true" });
      sec.appendChild(end);
      sentinels.push(end);
      secEls[s.id] = sec;
      main.appendChild(sec);
      var a = el("a", { href: "#nthview-sec-" + s.id }, [txt("span", "rail-n", num), txt("span", "rail-t", s.title), el("span", { class: c("rail-tick") })]);
      a.addEventListener("click", function (ev) { ev.preventDefault(); jumpTo(s.id, true); });
      railItems[s.id] = a;
      railList.appendChild(el("li", {}, [a]));
    });

    var endText = txt("p", "end-text", ""), endList = el("ul", { class: c("end-list") });
    var again = el("button", { type: "button", class: c("btn"), text: "Read again from the top" });
    again.addEventListener("click", function () { clearState(key); NthView.build(container, data); root.scrollTo(0, 0); });
    main.appendChild(el("footer", { class: c("end") }, [endText, endList, again]));

    function refreshRead() {
      var n = 0;
      sections.forEach(function (s) {
        var on = state.read[s.id] === true;
        if (on) n++;
        railItems[s.id].classList.toggle(c("is-read"), on);
        railItems[s.id].querySelector("." + c("rail-tick")).textContent = on ? "✓" : "";
        railItems[s.id].setAttribute("aria-label", s.title + (on ? ", read" : ", not read yet"));
      });
      readCount.textContent = n + " of " + total + " read";
      endList.textContent = "";
      if (n === total) {
        endText.textContent = "You have read all " + total + " section" + (total > 1 ? "s" : "") + ".";
        again.hidden = false;
        if (!state.done) { state.done = true; persist(); } /* §5.5 rule 8: set where the end is shown, live and restored alike */
      } else {
        endText.textContent = n + " of " + total + " sections read. Still to read:";
        again.hidden = true;
        sections.forEach(function (s) {
          if (state.read[s.id]) return;
          var bt = el("button", { type: "button", class: c("end-link"), text: s.title });
          bt.addEventListener("click", function () { jumpTo(s.id, true); });
          endList.appendChild(el("li", {}, [bt]));
        });
      }
    }
    function setCurrent(id) {
      if (id === current) return;
      if (current) railItems[current].removeAttribute("aria-current");
      current = id;
      railItems[id].setAttribute("aria-current", "true");
      if (state.at !== id) { state.at = id; persist(); }
    }
    jumpTo = function (id, focus) {
      var sec = secEls[id], tries = 0;
      if (!sec) return;
      setRail(false);
      sec.scrollIntoView();
      // visuals above the target may be drawn by this jump and change height: settle on it
      var settle = function () {
        if (!sec.isConnected) return;
        if (Math.abs(sec.getBoundingClientRect().top - 68) > 8 && tries++ < 4) { sec.scrollIntoView(); root.requestAnimationFrame(function () { root.requestAnimationFrame(settle); }); }
      };
      root.requestAnimationFrame(function () { root.requestAnimationFrame(settle); });
      if (focus) sec.querySelector("h2").focus({ preventScroll: true });
    };

    container.appendChild(bar);
    container.appendChild(div("layout", [rail, main]));
    refreshRead();

    // ---- reading progress: a section is read once its end has been on screen
    if (IO) {
      /* read: the end of the section was on screen, or the section was on screen and has now
         gone off the top (a fast scroll can pass the end between two frames). A jump past a
         section the reader never saw does not count. */
      var wasOn = {};
      var readIO = new IO(function (entries) {
        var changed = false;
        entries.forEach(function (e) {
          var id = e.target.getAttribute("data-sec"), end = e.target.className === c("sec-end"), read = false;
          if (end) read = e.isIntersecting;
          else if (e.isIntersecting) wasOn[id] = true;
          else read = wasOn[id] === true && e.boundingClientRect.bottom <= (e.rootBounds ? e.rootBounds.top : 0) + 1;
          if (read && !state.read[id]) { state.read[id] = true; changed = true; }
        });
        if (changed) { persist(); refreshRead(); }
      });
      sentinels.forEach(function (s) { readIO.observe(s); });
      sections.forEach(function (s) { readIO.observe(secEls[s.id]); });
      var seen = {};
      var curIO = new IO(function (entries) {
        entries.forEach(function (e) { seen[e.target.getAttribute("data-sec")] = e.isIntersecting; });
        for (var i = 0; i < total; i++) if (seen[sections[i].id]) { setCurrent(sections[i].id); break; }
      }, { rootMargin: "-15% 0px -70% 0px" });
      sections.forEach(function (s) { curIO.observe(secEls[s.id]); });
      teardown.push(function () { readIO.disconnect(); curIO.disconnect(); });
    }
    var ticking = 0;
    function onScroll() {
      if (ticking) return;
      ticking = root.requestAnimationFrame(function () {
        ticking = 0;
        var el2 = doc.documentElement, max = el2.scrollHeight - root.innerHeight;
        fill.style.transform = "scaleX(" + (max > 0 ? clamp((root.pageYOffset || el2.scrollTop) / max, 0, 1) : 1) + ")";
      });
    }
    listen(root, "scroll", onScroll, { passive: true });
    teardown.push(function () { if (ticking) root.cancelAnimationFrame(ticking); });

    // ---- charts are drawn at their card's width: redraw the ones whose width changed
    var refitTimer = 0;
    function refit() {
      var widths = charts.map(function (ch) { return ch.host.clientWidth; });
      charts.forEach(function (ch, i) {
        var w = Math.max(240, widths[i] || ch.w);
        if (Math.abs(w - ch.w) < 6) return;
        ch.w = w; ch.host.textContent = ""; CHART[ch.b.chart](ch.b, ch.host, w);
      });
      onScroll();
    }
    listen(root, "resize", function () { root.clearTimeout(refitTimer); refitTimer = root.setTimeout(refit, 160); });
    teardown.push(function () { root.clearTimeout(refitTimer); });
    listen(doc, "keydown", function (ev) { if (ev.key === "Escape" && container.classList.contains(c("rail-open"))) { setRail(false); contentsBtn.focus(); } });

    if (eager.length) drawDue(eager);
    onScroll();
    if (resumed) {
      var at = state.at !== null ? byId[state.at] : 0;
      var note = el("div", { class: c("resume"), role: "status", text: "Welcome back, continuing from section " + (at + 1) + " of " + total + ": " + sections[at].title + "." });
      container.appendChild(note);
      var gone = false, hide = function () { if (gone) return; gone = true; if (note.parentNode) note.parentNode.removeChild(note); };
      var hideTimer = root.setTimeout(hide, 6000);
      listen(doc, "pointerdown", hide); listen(doc, "keydown", hide);
      teardown.push(function () { root.clearTimeout(hideTimer); });
      if (at > 0) jumpTo(state.at, false);
    }
  }

  NthView.build = function (container, data) {
    if (!container || typeof container.appendChild !== "function") {
      throw new TypeError("NthView.build: container must be a DOM element");
    }
    cleanup();
    jumpTo = null; visibility = null; tip = null;
    container.innerHTML = "";
    container.classList.add("nthview", "nthview-splainer");
    container.classList.remove("nthview-rail-open");
    container.removeAttribute("data-theme");
    container.removeAttribute("data-width");
    injectStyles();

    if (typeof NthView.validate !== "function") {
      renderErrorPanel(container, { errors: [{ path: "$", message: "validate.js must be inlined before view.js" }] });
      return { valid: false, errors: [], warnings: [] };
    }
    var result = NthView.validate(data);
    if (!result.valid) {
      renderErrorPanel(container, result);
      return result;
    }
    render(container, data);
    return result;
  };

  /* Web fonts only: the page reads the same, in system fonts, when they do not load. */
  NthView.libs = [
    { kind: "style", href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600&display=swap",
      name: "Google Fonts (IBM Plex Sans, IBM Plex Mono)" }
  ];
})(typeof globalThis !== "undefined" ? globalThis : window);
