/* NthView — film renderer — schemaVersion 1
 * Requires scripts/validate.js to be loaded first, and three.js r128 (see NthView.libs).
 *
 * A narrated technical documentary that plays like a video. One GPU particle cloud morphs between
 * line diagrams the renderer lays out from the data; every word on screen is DOM over the canvas.
 * The whole picture is a pure function of the film time t, and every time comes from the narration
 * (NthView.validate.timeline), so nothing here knows an absolute timestamp.
 * Add ?freeze=1&t=<seconds> to the address to render one exact frame.
 */
(function (root) {
  "use strict";
  var NthView = root.NthView = root.NthView || {};
  var STYLE_ID = "nthview-style";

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
    /* tokens: quiet surfaces and one fill colour for the single primary action; the stage keeps its own dark set in both schemes */
    ".nthview-film{max-width:72rem;--nv-surface:#fff;--nv-surface-2:#fbfcfd;--nv-surface-3:#f1f3f5;--nv-ink:#2e3540;--nv-ink-2:#5f6975;--nv-ink-3:#666f7d;--nv-line:#e4e7ea;--nv-line-2:#eef1f3;",
    "  --nv-info:#2368c9;--nv-fill:#2368c9;--nv-on-fill:#fff;--nv-shadow:0 4px 14px rgba(46,53,64,.09),0 1px 3px rgba(46,53,64,.06);",
    "  --nv-sans:'IBM Plex Sans',ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;--nv-serif:'Instrument Serif',Georgia,'Times New Roman',serif;--nv-mono:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;",
    "  --nv-st-bg:#000;--nv-st-fg:#e8ecff;--nv-st-hud:#9fb4ff;--nv-st-hot:#ffe9a8;--nv-st-bad:#ff8a7a;--nv-st-code:#c9d6ff;--nv-st-panel:rgba(4,6,15,.74);--nv-sw:60rem;",
    "  font-family:var(--nv-sans);font-size:15px;color:var(--nv-ink);-webkit-font-smoothing:antialiased}",
    "@media (prefers-color-scheme:dark){.nthview-film{--nv-surface:#16161a;--nv-surface-2:#1c1c21;--nv-surface-3:#232329;--nv-ink:#ededf0;--nv-ink-2:#a3a3ac;--nv-ink-3:#8b8b94;--nv-line:rgba(255,255,255,.1);--nv-line-2:rgba(255,255,255,.06);",
    "  --nv-info:#8b94e2;--nv-fill:#5561c9;--nv-shadow:0 6px 20px rgba(0,0,0,.4)}}",
    ".nthview-film :focus-visible{outline:2px solid var(--nv-info);outline-offset:2px}",
    ".nthview-film [hidden]{display:none!important}",
    ".nthview-film button{font:inherit;color:inherit;margin:0}",
    ".nthview-film .nthview-head{display:flex;align-items:flex-start;gap:.75rem;margin:0 0 .9rem}",
    ".nthview-film .nthview-headtext{flex:1 1 auto;min-width:0}",
    ".nthview-film .nthview-title{font:600 1.45rem/1.25 var(--nv-sans);letter-spacing:-.012em;margin:0;overflow-wrap:anywhere}",
    ".nthview-film .nthview-sub{margin:.25rem 0 0;font-size:.87rem;color:var(--nv-ink-3)}",
    /* a quiet tool: bordered, no fill; pressed tools sit on the third surface */
    ".nthview-film .nthview-tool,.nthview-film .nthview-restart{position:relative;height:28px;min-width:28px;flex:none;border-radius:6px;border:1px solid var(--nv-line);background:var(--nv-surface);color:var(--nv-ink-2);",
    "  display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 6px;font:500 12px var(--nv-sans);cursor:pointer}",
    ".nthview-film .nthview-restart,.nthview-film .nthview-tool.is-text{padding:0 10px}",
    ".nthview-film .nthview-tool:hover,.nthview-film .nthview-restart:hover{background:var(--nv-surface-3);color:var(--nv-ink)}",
    ".nthview-film .nthview-tool:disabled{opacity:.45;cursor:default}",
    ".nthview-film .nthview-tool[aria-pressed=true]{background:var(--nv-surface-3);color:var(--nv-ink)}",
    ".nthview-film .nthview-tool[aria-pressed=false]{color:var(--nv-ink-3)}",
    ".nthview-film .nthview-tool[aria-pressed=false]::before{content:'';position:absolute;left:5px;right:5px;top:50%;height:1.5px;background:currentColor;transform:rotate(-38deg);border-radius:1px;box-shadow:0 0 0 1px var(--nv-surface)}",
    ".nthview-film .nthview-ic{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}",
    /* the one primary action */
    ".nthview-film .nthview-play{position:relative;height:32px;width:40px;flex:none;border:0;border-radius:6px;background:var(--nv-fill);color:var(--nv-on-fill);display:inline-flex;align-items:center;justify-content:center;cursor:pointer}",
    ".nthview-film .nthview-play:hover{filter:brightness(.9)}",
    ".nthview-film .nthview-play .nthview-ic-pause,.nthview-film .nthview-play.is-playing .nthview-ic-play{display:none}",
    ".nthview-film .nthview-play.is-playing .nthview-ic-pause{display:block}",
    /* a choice with every option visible */
    ".nthview-film .nthview-seg{display:inline-flex;flex:none;background:var(--nv-surface-3);border-radius:6px;padding:2px;gap:2px}",
    ".nthview-film .nthview-seg button{font:500 12px var(--nv-mono);font-variant-numeric:tabular-nums;color:var(--nv-ink-2);background:transparent;border:0;border-radius:4px;padding:0 8px;height:24px;cursor:pointer}",
    ".nthview-film .nthview-seg button:hover{color:var(--nv-ink)}",
    ".nthview-film .nthview-seg button[aria-pressed=true]{background:var(--nv-surface);color:var(--nv-ink);box-shadow:0 1px 2px rgba(0,0,0,.14)}",
    ".nthview-film .nthview-seg.is-sans button{font-family:var(--nv-sans);padding:0 12px}",
    /* tooltips: the name of an icon, and its key */
    ".nthview-film [data-tip]:hover::after,.nthview-film [data-tip]:focus-visible::after{content:attr(data-tip);position:absolute;bottom:calc(100% + 8px);left:50%;transform:translateX(-50%);z-index:30;white-space:nowrap;pointer-events:none;",
    "  font:500 11.5px/1 var(--nv-sans);color:var(--nv-surface);background:var(--nv-ink);padding:6px 8px;border-radius:5px;box-shadow:var(--nv-shadow)}",
    ".nthview-film .nthview-tl[data-tip]::after{left:0;transform:none}.nthview-film .nthview-tr[data-tip]::after{left:auto;right:0;transform:none}",
    "@media (hover:none){.nthview-film [data-tip]:hover::after{display:none}}",
    ".nthview-film .nthview-resume{margin:0 0 .6rem;padding:.4rem .7rem;border:1px solid var(--nv-line);border-left:3px solid var(--nv-info);border-radius:6px;background:var(--nv-surface-2);font-size:.87rem;color:var(--nv-ink-2);transition:opacity .6s}",
    ".nthview-film .nthview-resume.is-gone{opacity:0}",
    ".nthview-film .nthview-player{position:relative;border:1px solid var(--nv-line);border-radius:10px;background:var(--nv-surface);box-shadow:var(--nv-shadow)}",
    ".nthview-film .nthview-stagewrap{position:relative;border-radius:9px 9px 0 0;overflow:hidden}",
    ".nthview-film .nthview-stage{position:relative;height:0;padding-top:56.25%;background:var(--nv-st-bg);color:var(--nv-st-fg);overflow:hidden;user-select:none;-webkit-user-select:none;cursor:pointer}",
    ".nthview-film .nthview-canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}",
    ".nthview-film .nthview-bar{position:absolute;left:0;right:0;height:var(--nv-barh,9%);background:#000;z-index:2}",
    ".nthview-film .nthview-bar-t{top:0}.nthview-film .nthview-bar-b{bottom:0}",
    ".nthview-film .nthview-ui{position:absolute;left:0;top:0;right:0;bottom:0;z-index:3;pointer-events:none;overflow:hidden}",
    ".nthview-film .nthview-hud{position:absolute;top:calc(var(--nv-barh,9%) + 2.4%);font:300 clamp(8px,calc(var(--nv-sw)*.0092),13px)/1.5 var(--nv-mono);letter-spacing:.14em;text-transform:uppercase;color:var(--nv-st-hud);opacity:0}",
    ".nthview-film .nthview-crumb{left:2.2%;max-width:66%}",
    ".nthview-film .nthview-crumb span{opacity:.62}",
    ".nthview-film .nthview-crumb span.is-on{opacity:1;color:var(--nv-st-hot);text-shadow:0 0 10px #ffc04a}",
    ".nthview-film .nthview-crumb i{font-style:normal;opacity:.4;margin:0 .5em}",
    ".nthview-film .nthview-chap{right:2.2%;text-align:right;max-width:30%}",
    ".nthview-film .nthview-narrow .nthview-crumb span:not(.is-on),.nthview-film .nthview-narrow .nthview-crumb i{display:none}",
    ".nthview-film .nthview-narrow .nthview-chap{max-width:60%}",
    ".nthview-film .nthview-subt{position:absolute;left:4%;right:4%;bottom:calc(var(--nv-barh,9%) + 3%);text-align:center;font:italic clamp(13px,calc(var(--nv-sw)*.0235),38px)/1.2 var(--nv-serif);letter-spacing:.01em;",
    "  text-shadow:0 0 18px #000,0 0 8px #000,0 2px 6px #000;opacity:0;will-change:opacity}",
    ".nthview-film .nthview-card,.nthview-film .nthview-credits{position:absolute;left:0;top:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 6%;opacity:0;will-change:opacity}",
    ".nthview-film .nthview-card h2{font:400 clamp(20px,calc(var(--nv-sw)*.05),76px)/1.05 var(--nv-serif);letter-spacing:.12em;text-transform:uppercase;margin:0;text-shadow:0 0 40px rgba(124,156,255,.5)}",
    ".nthview-film .nthview-card p{font:300 clamp(8px,calc(var(--nv-sw)*.0105),15px) var(--nv-mono);letter-spacing:.28em;text-transform:uppercase;color:var(--nv-st-hud);margin:1.6em 0 0}",
    ".nthview-film .nthview-credits div{font:italic clamp(14px,calc(var(--nv-sw)*.021),30px)/1.6 var(--nv-serif)}",
    ".nthview-film .nthview-credits small{display:block;font:300 clamp(8px,calc(var(--nv-sw)*.009),12px) var(--nv-mono);letter-spacing:.22em;text-transform:uppercase;color:var(--nv-st-hud);margin-top:2em}",
    ".nthview-film .nthview-labs{position:absolute;left:0;right:0;top:var(--nv-barh,9%);bottom:var(--nv-barh,9%);overflow:hidden}",
    ".nthview-film .nthview-lab{position:absolute;left:0;top:0;font:300 12px/1.2 var(--nv-mono);letter-spacing:.06em;color:#c6d4ff;white-space:nowrap;opacity:0;transform-origin:0 0;",
    "  text-shadow:0 0 8px #000,0 0 3px #000,0 0 2px #000;will-change:transform,opacity;font-variant-ligatures:none}",
    ".nthview-film .nthview-lab.is-hot{color:var(--nv-st-hot);font-weight:500}",
    ".nthview-film .nthview-lab.is-big{letter-spacing:.18em;text-transform:uppercase;color:var(--nv-st-hud)}",
    ".nthview-film .nthview-lab.is-bad{color:var(--nv-st-bad)}",
    ".nthview-film .nthview-hair{position:absolute;left:0;bottom:var(--nv-barh,9%);height:1px;width:100%;background:rgba(159,180,255,.5);transform-origin:0 0;transform:scaleX(0)}",
    /* before the start and after the end: one clear action in the middle of the picture */
    ".nthview-film .nthview-begin,.nthview-film .nthview-ended{position:absolute;left:0;top:0;width:100%;height:100%;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:clamp(10px,calc(var(--nv-sw)*.022),28px);",
    "  background:rgba(0,0,0,.62);color:var(--nv-st-fg);border:0;border-radius:0;padding:0 5%;cursor:pointer}",
    ".nthview-film .nthview-begin b{font:400 clamp(17px,calc(var(--nv-sw)*.042),64px)/1.08 var(--nv-serif);letter-spacing:.02em}",
    ".nthview-film .nthview-pill{display:inline-flex;align-items:center;gap:.6em;font:500 clamp(13px,calc(var(--nv-sw)*.015),17px)/1 var(--nv-sans);font-variant-numeric:tabular-nums;color:#fff;background:var(--nv-fill);border-radius:999px;padding:.75em 1.3em .75em 1.1em;box-shadow:0 6px 24px rgba(0,0,0,.5)}",
    ".nthview-film .nthview-begin:hover .nthview-pill,.nthview-film .nthview-ended:hover .nthview-pill{filter:brightness(1.12)}",
    ".nthview-film .nthview-ended{background:rgba(0,0,0,.3);justify-content:flex-end;padding-bottom:17%}",
    ".nthview-film .nthview-cover{position:absolute;left:0;top:0;width:100%;height:100%;z-index:6;display:flex;align-items:center;justify-content:center;background:#000;color:var(--nv-st-hud);font:400 .82rem var(--nv-mono);text-align:center;padding:1rem}",
    /* code panels: over the stage when it is wide, under it (in the page's own colours) when it is narrow */
    ".nthview-film .nthview-panels{position:absolute;left:0;top:0;width:100%;height:100%;z-index:4;pointer-events:none}",
    ".nthview-film .nthview-pn{position:absolute;left:3%;top:50%;max-width:45%;transform:translateY(-52%);opacity:0;visibility:hidden;background:var(--nv-st-panel);border:1px solid rgba(159,180,255,.17);border-radius:10px;padding:1em 1.2em 1.1em;",
    "  font:400 clamp(7px,calc(var(--nv-sw)*.0098),17px)/1.6 var(--nv-mono);color:var(--nv-st-code);font-variant-ligatures:none;font-feature-settings:'liga' 0,'calt' 0;will-change:opacity}",
    ".nthview-film .nthview-pn.is-wide{left:50%;max-width:94%;width:max-content;transform:translate(-50%,-52%)}",
    ".nthview-film .nthview-pn h3{margin:0 0 .8em;font:300 .78em var(--nv-mono);letter-spacing:.2em;text-transform:uppercase;color:var(--nv-st-hud)}",
    ".nthview-film .nthview-pn h3 small{font-size:1em;opacity:.7;margin-left:1em;border:1px solid currentColor;border-radius:3px;padding:0 .5em}",
    ".nthview-film .nthview-ln{white-space:pre;padding:0 .5em;margin:0 -.5em;border-radius:3px;min-height:1.6em;transition:opacity .3s,background-color .3s}",
    ".nthview-film .nthview-pn.is-hl .nthview-ln{opacity:.45}",
    ".nthview-film .nthview-pn.is-hl .nthview-ln.is-on{opacity:1;color:#fff;background:rgba(255,213,138,.16);box-shadow:-3px 0 0 #ffd58a}",
    ".nthview-film .nthview-tk-s{color:#a8ffcf}.nthview-film .nthview-tk-k{color:#8fb0ff}.nthview-film .nthview-tk-c{color:#8a94b8;font-style:italic}",
    ".nthview-film .nthview-narrow .nthview-panels{position:static;height:auto}",
    ".nthview-film .nthview-narrow .nthview-pn{position:static;display:none;max-width:none;width:auto;transform:none;opacity:1!important;visibility:visible;border-radius:0;border:0;border-top:1px solid var(--nv-line);",
    "  background:var(--nv-surface-2);color:var(--nv-ink);font-size:11.5px;overflow-x:auto;pointer-events:auto}",
    ".nthview-film .nthview-narrow .nthview-pn.is-open{display:block}",
    ".nthview-film .nthview-narrow .nthview-pn h3{color:var(--nv-ink-3)}",
    ".nthview-film .nthview-narrow .nthview-pn.is-hl .nthview-ln.is-on{color:var(--nv-ink);background:transparent;box-shadow:-3px 0 0 var(--nv-info)}",
    ".nthview-film .nthview-narrow .nthview-tk-s,.nthview-film .nthview-narrow .nthview-tk-k{color:var(--nv-info)}.nthview-film .nthview-narrow .nthview-tk-c{color:var(--nv-ink-3)}",
    /* the bar: a thin scrubber along its top edge, one row of controls under it */
    ".nthview-film .nthview-ctl{position:relative;border-top:1px solid var(--nv-line);border-radius:0 0 9px 9px;background:var(--nv-surface)}",
    ".nthview-film .nthview-scrub{position:relative;height:14px;margin-top:-7px;cursor:pointer;touch-action:none;z-index:7}",
    ".nthview-film .nthview-srail{position:absolute;left:0;right:0;top:5px;height:3px;background:var(--nv-line);overflow:hidden;transition:top .12s,height .12s}",
    ".nthview-film .nthview-scrub:hover .nthview-srail,.nthview-film .nthview-scrub:focus-visible .nthview-srail,.nthview-film .nthview-scrub.is-drag .nthview-srail{top:4px;height:5px}",
    ".nthview-film .nthview-sfill{position:absolute;left:0;top:0;width:100%;height:100%;background:var(--nv-fill);transform-origin:0 0;transform:scaleX(0)}",
    ".nthview-film .nthview-stick{position:absolute;top:0;width:2px;height:100%;margin-left:-1px;background:var(--nv-surface)}",
    ".nthview-film .nthview-sthumb{position:absolute;left:-6px;top:1px;width:12px;height:12px;border-radius:50%;background:var(--nv-fill);box-shadow:0 0 0 2px var(--nv-surface);opacity:0;transition:opacity .12s;pointer-events:none}",
    ".nthview-film .nthview-scrub:hover .nthview-sthumb,.nthview-film .nthview-scrub:focus-visible .nthview-sthumb,.nthview-film .nthview-scrub.is-drag .nthview-sthumb{opacity:1}",
    ".nthview-film .nthview-stip{position:absolute;bottom:calc(100% + 6px);left:0;transform:translateX(-50%);white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;pointer-events:none;display:none;",
    "  font:500 11.5px/1 var(--nv-sans);font-variant-numeric:tabular-nums;color:var(--nv-surface);background:var(--nv-ink);padding:6px 8px;border-radius:5px;box-shadow:var(--nv-shadow)}",
    ".nthview-film .nthview-scrub.is-tip .nthview-stip{display:block}",
    ".nthview-film .nthview-ctlrow{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:5px 10px 9px}",
    ".nthview-film .nthview-ctlgap{flex:1 1 0}.nthview-film .nthview-ctlbrk{display:none}",
    ".nthview-film .nthview-speed{margin-right:4px}",
    ".nthview-film .nthview-time{font:500 12px var(--nv-mono);font-variant-numeric:tabular-nums;color:var(--nv-ink-2);white-space:nowrap;margin:0 4px}",
    ".nthview-film .nthview-time b{font-weight:500;color:var(--nv-ink)}",
    /* more: the things reached once in a while */
    ".nthview-film .nthview-pop{position:absolute;right:10px;top:calc(100% - 4px);z-index:25;width:min(21rem,calc(100% - 20px));background:var(--nv-surface);border:1px solid var(--nv-line);border-radius:10px;box-shadow:var(--nv-shadow);padding:4px 14px 12px;font-size:13px;color:var(--nv-ink-2)}",
    ".nthview-film .nthview-pop h3{font:500 11px var(--nv-mono);letter-spacing:.04em;text-transform:uppercase;color:var(--nv-ink-3);margin:12px 0 6px}",
    ".nthview-film .nthview-pop p{margin:6px 0}",
    ".nthview-film .nthview-poprow{display:flex;flex-wrap:wrap;align-items:center;gap:8px}",
    ".nthview-film .nthview-pop progress{display:block;width:100%;height:6px;margin:8px 0 0;accent-color:var(--nv-fill)}",
    ".nthview-film .nthview-keys{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:0;align-items:baseline}",
    ".nthview-film .nthview-keys dt{margin:0;white-space:nowrap}.nthview-film .nthview-keys dd{margin:0}",
    ".nthview-film .nthview-keys kbd{font:500 11px var(--nv-mono);color:var(--nv-ink-2);background:var(--nv-surface-3);border-radius:4px;padding:2px 5px}",
    /* chapters and transcript: one card per chapter */
    ".nthview-film .nthview-chapters{margin:1.4rem 0 0}",
    ".nthview-film .nthview-chapters h2{font:600 1.05rem/1.3 var(--nv-sans);margin:0 0 .6rem}",
    ".nthview-film .nthview-chlist{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:minmax(0,1fr);gap:6px}",
    ".nthview-film .nthview-ch{background:var(--nv-surface);border:1px solid var(--nv-line);border-radius:8px;box-shadow:0 1px 2px rgba(46,53,64,.05)}",
    ".nthview-film .nthview-ch.is-now{border-color:var(--nv-info);box-shadow:inset 3px 0 0 var(--nv-info)}",
    ".nthview-film .nthview-chhead{display:flex;align-items:center;gap:6px;padding:0 8px 0 0}",
    ".nthview-film .nthview-chgo{flex:1 1 auto;min-width:0;display:flex;align-items:baseline;gap:10px;text-align:left;background:none;border:0;border-radius:8px;padding:10px 6px 10px 14px;cursor:pointer}",
    ".nthview-film button.nthview-chgo:hover .nthview-chname{color:var(--nv-info)}",
    ".nthview-film .nthview-chnum{font:500 12px var(--nv-mono);color:var(--nv-ink-3);flex:none;min-width:1.2em}",
    ".nthview-film .nthview-chname{font:600 14px/1.4 var(--nv-sans);color:var(--nv-ink);flex:1 1 auto;min-width:0;overflow-wrap:anywhere}",
    ".nthview-film .nthview-chnow{display:none;font:500 11px/1 var(--nv-mono);color:var(--nv-info);border:1px solid currentColor;border-radius:4px;padding:3px 6px;flex:none}",
    ".nthview-film .nthview-ch.is-now .nthview-chnow{display:inline-block}",
    ".nthview-film .nthview-chtime{font:500 12px var(--nv-mono);font-variant-numeric:tabular-nums;color:var(--nv-ink-3);flex:none}",
    ".nthview-film .nthview-chtog .nthview-ic{transition:transform .15s}",
    ".nthview-film .nthview-chtog[aria-expanded=true] .nthview-ic{transform:rotate(180deg)}",
    ".nthview-film .nthview-chbody{padding:2px 10px 10px;border-top:1px solid var(--nv-line-2)}",
    ".nthview-film .nthview-tline{display:flex;gap:12px;width:100%;min-width:0;overflow-wrap:anywhere;text-align:left;background:none;border:0;border-radius:5px;padding:5px 6px;margin:0;align-items:baseline;font:400 14px/1.5 var(--nv-sans);color:var(--nv-ink-2)}",
    ".nthview-film button.nthview-tline{cursor:pointer}",
    ".nthview-film button.nthview-tline:hover{background:var(--nv-surface-3);color:var(--nv-ink)}",
    ".nthview-film .nthview-tline span{font:500 11.5px var(--nv-mono);font-variant-numeric:tabular-nums;color:var(--nv-ink-3);flex:none}",
    ".nthview-film .nthview-tline.is-now{background:var(--nv-surface-3);color:var(--nv-ink);box-shadow:inset 2px 0 0 var(--nv-info)}",
    ".nthview-film .nthview-tcode{margin:6px 0 8px;padding:10px 12px;background:var(--nv-surface-2);border:1px solid var(--nv-line);border-radius:6px;overflow-x:auto;font:400 12px/1.55 var(--nv-mono);color:var(--nv-ink);font-variant-ligatures:none}",
    ".nthview-film .nthview-tcode b{display:block;font:500 11px var(--nv-mono);color:var(--nv-ink-3);letter-spacing:.04em;text-transform:uppercase;margin-bottom:6px}",
    ".nthview-film .nthview-notice{border:1px solid var(--nv-line);border-left:3px solid var(--nv-info);border-radius:6px;background:var(--nv-surface-2);padding:.7rem .9rem;margin:0 0 .8rem;color:var(--nv-ink-2)}",
    /* full screen: the player fills the screen, the stage takes what the bar leaves */
    ".nthview-film .nthview-player.is-full{position:fixed;left:0;top:0;width:100%;height:100%;z-index:1000;border:0;border-radius:0;display:flex;flex-direction:column;background:#000}",
    ".nthview-film .nthview-player:fullscreen{display:flex;flex-direction:column;border:0;border-radius:0;background:#000;width:100%;height:100%}",
    ".nthview-film .nthview-player.is-full .nthview-stagewrap,.nthview-film .nthview-player:fullscreen .nthview-stagewrap{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;border-radius:0}",
    ".nthview-film .nthview-player.is-full .nthview-stage,.nthview-film .nthview-player:fullscreen .nthview-stage{flex:1 1 auto;height:auto;padding-top:0;min-height:0}",
    ".nthview-film .nthview-player.is-full .nthview-ctl,.nthview-film .nthview-player:fullscreen .nthview-ctl{border-radius:0;transition:opacity .4s}",
    ".nthview-film .nthview-player.is-full .nthview-pop,.nthview-film .nthview-player:fullscreen .nthview-pop{top:auto;bottom:calc(100% + 6px)}",
    ".nthview-film .nthview-player.is-idle:fullscreen .nthview-ctl,.nthview-film .nthview-player.is-idle.is-full .nthview-ctl{opacity:0}",
    ".nthview-film .nthview-player.is-idle:fullscreen .nthview-ctl:focus-within,.nthview-film .nthview-player.is-idle.is-full .nthview-ctl:focus-within{opacity:1}",
    ".nthview-film .nthview-player.is-idle .nthview-stage{cursor:none}",
    /* a narrow page: two rows. The buttons first, then the time, the speeds and the rest */
    "@media (max-width:36rem){.nthview-film{padding:.6rem}.nthview-film .nthview-ctlrow{gap:6px 4px;padding:5px 6px 8px;justify-content:space-between}",
    "  .nthview-film .nthview-o-tog{order:2}.nthview-film .nthview-o-full{order:9}.nthview-film .nthview-ctlbrk{display:block;order:4;flex:0 0 100%;height:0}.nthview-film .nthview-o-time{order:5;margin-left:2px}",
    "  .nthview-film .nthview-ctlgap{display:none}.nthview-film .nthview-speed{order:7;margin:0 0 0 auto}.nthview-film .nthview-o-more{order:8}",
    "  .nthview-film .nthview-seg.nthview-speed button{padding:0 5px}.nthview-film .nthview-time{font-size:11.5px;margin:0}}",
    /* fingers need more room than a pointer */
    "@media (pointer:coarse){.nthview-film .nthview-tool,.nthview-film .nthview-restart{height:40px;min-width:40px}.nthview-film .nthview-play{height:40px;width:44px}.nthview-film .nthview-seg button{height:40px;min-width:40px;padding:0 4px}.nthview-film .nthview-seg{padding:0;gap:0}",
    "  .nthview-film .nthview-ctlrow{justify-content:flex-start}",
    "  .nthview-film .nthview-scrub{height:28px;margin-top:-14px}.nthview-film .nthview-srail{top:12px}.nthview-film .nthview-scrub:hover .nthview-srail,.nthview-film .nthview-scrub.is-drag .nthview-srail{top:11px}.nthview-film .nthview-sthumb{top:8px}",
    "  .nthview-film .nthview-ctlrow{padding-top:2px}.nthview-film .nthview-tline{padding:9px 6px}.nthview-film .nthview-chgo{padding-top:13px;padding-bottom:13px}}",
    "@media (max-width:23rem){.nthview-film .nthview-total{display:none}}",
    "@media (pointer:coarse) and (max-width:23rem){.nthview-film{padding:.35rem}.nthview-film .nthview-ctlrow{padding-left:4px;padding-right:4px}.nthview-film .nthview-play{width:40px}.nthview-film .nthview-seg.nthview-speed button{padding:0 2px}}",
    "@media (prefers-reduced-motion:reduce){.nthview-film .nthview-ln,.nthview-film .nthview-resume,.nthview-film .nthview-srail,.nthview-film .nthview-chtog .nthview-ic{transition:none}}"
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
    return "nthview:film:" + (h >>> 0).toString(36);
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

  // ---- small maths ---------------------------------------------------------
  var PI = Math.PI, TAU = PI * 2;
  function clamp(x, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, x)); }
  function sm(x) { x = clamp(x); return x * x * (3 - 2 * x); }
  function lerp(a, b, m) { return a + (b - a) * m; }
  function seg(t, p) {   /* piecewise-linear keys [[t, v], ...] */
    if (t <= p[0][0]) return p[0][1];
    for (var i = 1; i < p.length; i++) if (t < p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (t - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
    return p[p.length - 1][1];
  }
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function prng(seed) {   /* mulberry32: the same seed draws the same picture */
    var s = seed | 0;
    return function () { s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function clock(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60); }

  /* one colour per component, the same in every scene (linear RGB, as the particle shader adds them) */
  var RGB = { green: [.3, 1, .55], amber: [1, .72, .22], cyan: [.2, .85, 1], blue: [.32, .5, 1], violet: [.66, .44, 1], pink: [1, .4, .75], teal: [.2, 1, .8],
    orange: [1, .5, .2], white: [.8, .85, 1], grey: [.5, .56, .7], red: [1, .22, .13] };
  var DIM = [.45, .5, .65], WHITE = [.8, .85, 1];
  /* nebula colours behind the diagram: [colour 1, colour 2, strength] */
  var MOOD = { night: [[.04, .07, .2], [.18, .05, .24], .5], forest: [[.02, .16, .1], [.03, .08, .25], .45], ember: [[.2, .12, .03], [.05, .08, .25], .45],
    ocean: [[.03, .08, .26], [.12, .05, .3], .4], violet: [[.1, .04, .24], [.03, .1, .25], .45], slate: [[.03, .05, .15], [.06, .04, .16], .3] };
  var MOOD_ORDER = ["forest", "ocean", "ember", "violet", "night", "slate"];

  // ---- layout: the data says what is in a scene, this decides where it goes -----------------
  var CHW = .235;   /* one label character, in world units, at the reference label size */
  function layoutScene(scene, set, comps) {
    var L = { kind: scene.layout, text: scene.text || "", nodes: [], byId: {}, links: [], labels: [], bounds: { x0: -8, y0: -3.5, x1: 8, y1: 3.5 }, weight: 100 };
    if (scene.layout === "cloud" || scene.layout === "text") return L;
    var tops = [];
    scene.parts.forEach(function (p, i) {
      var ov = (set && set[p.id]) || {}, c = comps[p.component];
      var n = { id: p.id, g: i, kids: [], shape: p.shape || "box", label: p.label !== undefined ? p.label : c.label, color: c.color, count: p.count || 0,
        busy: ov.busy !== undefined ? ov.busy : (p.busy || 0), load: ov.load !== undefined ? ov.load : (p.load || 0),
        alert: ov.alert !== undefined ? ov.alert : !!p.alert, dim: !!ov.dim, flow: p.flow || "right", column: p.column, depth: 0, up: p["in"] || null };
      L.nodes.push(n); L.byId[p.id] = n;
    });
    L.nodes.forEach(function (n) { if (n.up) L.byId[n.up].kids.push(n); else tops.push(n); });
    function size(n, depth) {
      n.depth = depth;
      var lw = n.label.length * CHW;
      if (n.kids.length) {
        n.kids.forEach(function (k) { size(k, depth + 1); });
        n.ghost = !n.label; n.pad = n.ghost ? 0 : .45; n.head = n.ghost ? 0 : .8; n.gap = .6;
        var sum = n.gap * (n.kids.length - 1), mx = 0;
        n.kids.forEach(function (k) { if (n.flow === "down") { sum += k.h; mx = Math.max(mx, k.w); } else { sum += k.w; mx = Math.max(mx, k.h); } });
        n.inner = sum;
        if (n.flow === "down") { n.w = mx + 2 * n.pad; n.h = sum + 2 * n.pad + n.head; } else { n.w = sum + 2 * n.pad; n.h = mx + 2 * n.pad + n.head; }
        n.w = Math.max(n.w, lw + 1);
      } else if (n.shape === "loop") { n.w = 4.4; n.h = 4.4; }
      else if (n.shape === "pool") { n.cols = Math.ceil(Math.sqrt(n.count * 1.5)); n.rows = Math.ceil(n.count / n.cols); n.w = Math.max(n.cols - .2, lw); n.h = n.rows * .66 + .65; }
      else if (n.shape === "bars") { n.w = Math.max(2.2, lw + .4); n.h = 2.6; }
      else { n.w = Math.max(2.8, lw + 1.1); n.h = 1.3; }
    }
    function place(n, x, y) {   /* x, y: the top-left corner; y grows upwards */
      n.x0 = x; n.y1 = y; n.x1 = x + n.w; n.y0 = y - n.h; n.cx = x + n.w / 2; n.cy = y - n.h / 2;
      if (!n.kids.length) return;
      if (n.flow === "down") { var yy = y - n.pad - n.head; n.kids.forEach(function (k) { place(k, x + (n.w - k.w) / 2, yy); yy -= k.h + n.gap; }); }
      else { var xx = x + (n.w - n.inner) / 2, ih = n.h - 2 * n.pad - n.head; n.kids.forEach(function (k) { place(k, xx, y - n.pad - n.head - (ih - k.h) / 2); xx += k.w + n.gap; }); }
    }
    tops.forEach(function (n) { size(n, 0); });
    var heads = [];
    if (scene.layout === "lanes") { var x = 0; tops.forEach(function (n) { place(n, x, n.h / 2); x += n.w + 1.7; }); }
    else if (scene.layout === "stack") { var y = 0; tops.forEach(function (n) { place(n, -n.w / 2, y); y -= n.h + .9; }); }
    else if (scene.layout === "columns") {
      var cols = [], byName = {};
      tops.forEach(function (n) { var c = byName[n.column]; if (!c) { c = byName[n.column] = { name: n.column, list: [], w: 0, h: 0 }; cols.push(c); } c.list.push(n); c.w = Math.max(c.w, n.w); c.h += n.h + (c.list.length > 1 ? .55 : 0); });
      var cx = 0, top = 0;
      cols.forEach(function (c) { top = Math.max(top, c.h / 2); });
      cols.forEach(function (c) {
        c.w = Math.max(c.w, c.name.length * CHW * 1.25);
        var yy = c.h / 2; c.list.forEach(function (n) { place(n, cx + (c.w - n.w) / 2, yy); yy -= n.h + .55; });
        heads.push({ text: c.name, x: cx + c.w / 2, y: top + .75 });
        cx += c.w + 2.6;
      });
    } else {   /* ring: the first part in the middle, the rest around it */
      var hub = tops[0], rest = tops.slice(1), m = rest.length, mw = 0, mh = 0;
      rest.forEach(function (n) { mw = Math.max(mw, n.w); mh = Math.max(mh, n.h); });
      place(hub, -hub.w / 2, hub.h / 2);
      var rx = Math.max(5.5, (hub.w / 2 + mw / 2 + 1.4) / .707, m * 1.5), ry = Math.max(2.4, (mh + .5) / 1.414, (hub.h / 2 + mh / 2 + .9));
      if (m > 2 && m % 2 === 0) ry = Math.max(2.4, (mh + .5) / 1.414);
      rest.forEach(function (n, k) {
        var a = m === 1 ? 0 : m === 2 ? PI - k * PI : PI - (k + .5) / m * TAU;   /* clockwise from the top left */
        place(n, Math.cos(a) * rx - n.w / 2, Math.sin(a) * ry + n.h / 2);
      });
    }
    var b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    L.nodes.forEach(function (n) { b.x0 = Math.min(b.x0, n.x0); b.x1 = Math.max(b.x1, n.x1); b.y0 = Math.min(b.y0, n.y0); b.y1 = Math.max(b.y1, n.y1); });
    var ox = (b.x0 + b.x1) / 2, oy = (b.y0 + b.y1) / 2;
    L.nodes.forEach(function (n) { n.x0 -= ox; n.x1 -= ox; n.cx -= ox; n.y0 -= oy; n.y1 -= oy; n.cy -= oy; n.z = n.kids.length ? -.45 + n.depth * .12 : 0;
      n.py = !n.kids.length && (n.shape === "box" || n.shape === "store") ? n.cy - .38 : n.cy; });   /* a packet rides under the label, not over it */
    b = { x0: b.x0 - ox, x1: b.x1 - ox, y0: b.y0 - oy, y1: b.y1 - oy };
    /* labels: pinned to their part; a holder is named in its top-left corner, a leaf in its middle */
    L.nodes.forEach(function (n) {
      if (!n.label) return;
      var o = { text: n.label, g: n.g, z: n.z, bad: n.alert };
      if (n.kids.length) { o.x = n.x0 + .35; o.y = n.y1 - .42; o.left = true; }
      else if (n.shape === "pool") { o.x = n.x0; o.y = n.y1 - .24; o.left = true; }
      else if (n.shape === "bars") { o.x = n.cx; o.y = n.y0 + .2; }
      else { o.x = n.cx; o.y = n.cy; }
      L.labels.push(o);
    });
    heads.forEach(function (h) { L.labels.push({ text: h.text, x: h.x - ox, y: h.y - oy, z: 0, g: -1, big: true }); b.y1 = Math.max(b.y1, h.y - oy + .4); });
    if (scene.caption) { L.labels.push({ text: scene.caption, x: 0, y: b.y0 - .8, z: 0, g: -1, note: true }); b.y0 -= 1.2; }
    L.bounds = b;
    /* links: an arrow between the two boxes' edges, along the line that joins their middles */
    (scene.links || []).forEach(function (ln) {
      var A = L.byId[ln.from], B = L.byId[ln.to], dx = B.cx - A.cx, dy = B.cy - A.cy;
      function edge(n, sx, sy) { if (n.shape === "loop") { var hl = Math.hypot(sx, sy) || 1; return [n.cx + sx / hl * 1.95, n.cy + sy / hl * 1.95]; } var tx = Math.abs(sx) > 1e-6 ? (n.w / 2) / Math.abs(sx) : 1e9, ty = Math.abs(sy) > 1e-6 ? (n.h / 2) / Math.abs(sy) : 1e9, k = Math.min(tx, ty); return [n.cx + sx * k, n.cy + sy * k]; }
      var a = edge(A, dx, dy), c = edge(B, -dx, -dy);
      if (Math.hypot(c[0] - a[0], c[1] - a[1]) > .3) L.links.push({ x0: a[0], y0: a[1], x1: c[0], y1: c[1] });
    });
    return L;
  }

  /* a diagram as particles: every part is a weighted sampler with a group id the shader can light */
  function buildTarget(L, N, seed) {
    var R = prng(seed), G = function () { return (R() + R() + R() + R() - 2) * .87; };
    var parts = [], o = { x: 0, y: 0, z: 0, r: 1, g: 1, b: 1 };
    function setc(c, k) { o.r = c[0] * k; o.g = c[1] * k; o.b = c[2] * k; }
    function rect(x0, y0, x1, y1, z, th) { var w = x1 - x0, h = y1 - y0, u = R() * (w + h) * 2, x, y; if (u < w) { x = x0 + u; y = y0; } else if (u < 2 * w) { x = x0 + u - w; y = y1; } else if (u < 2 * w + h) { x = x0; y = y0 + u - 2 * w; } else { x = x1; y = y0 + u - 2 * w - h; } o.x = x + G() * th; o.y = y + G() * th; o.z = z + G() * th; }
    function line(x0, y0, x1, y1, z, th) { var u = R(); o.x = lerp(x0, x1, u) + G() * th; o.y = lerp(y0, y1, u) + G() * th; o.z = z + G() * th; }
    function outline(n, c, k, wk) { parts.push({ w: (n.w + n.h) * 2 * wk, g: n.g, f: function () { rect(n.x0, n.y0, n.x1, n.y1, n.z, .025); setc(c, k); } }); }
    function fill(x0, y0, x1, y1, z, c, k, w, g) { parts.push({ w: w, g: g, f: function () { o.x = lerp(x0, x1, R()); o.y = lerp(y0, y1, R()); o.z = z; setc(c, k); } }); }
    if (L.kind === "cloud" || L.kind === "text") {
      var px = null, d = null, CW = 1024, CHT = 512, TS = 22 / CW;
      if (L.kind === "text") {
        var cv = root.document.createElement("canvas"); cv.width = CW; cv.height = CHT;
        var c2 = cv.getContext("2d");
        c2.textBaseline = "middle"; c2.textAlign = "center"; c2.font = "bold 100px Menlo, Consolas, 'DejaVu Sans Mono', monospace";
        var fs = Math.min(260, 100 * CW * .9 / Math.max(1, c2.measureText(L.text).width));
        c2.font = "bold " + fs + "px Menlo, Consolas, 'DejaVu Sans Mono', monospace";
        var gr = c2.createLinearGradient(0, CHT / 2 - fs / 2, 0, CHT / 2 + fs / 2); gr.addColorStop(0, "#fff4d6"); gr.addColorStop(1, "#ffd27a");
        c2.fillStyle = gr; c2.fillText(L.text, CW / 2, CHT / 2);
        d = c2.getImageData(0, 0, CW, CHT).data; px = [];
        for (var q = 0; q < CW * CHT; q++) if (d[q * 4 + 3] > 110) px.push(q);
      }
      if (px && px.length) parts.push({ w: 92, g: 0, f: function () {
        var p = px[(R() * px.length) | 0], x = p % CW, y = (p / CW) | 0, k = p * 4;
        o.x = (x + R() - CW / 2) * TS; o.y = -(y + R() - CHT / 2) * TS; o.z = (R() - .5) * .3;
        o.r = Math.pow(d[k] / 255, 2.2); o.g = Math.pow(d[k + 1] / 255, 2.2); o.b = Math.pow(d[k + 2] / 255, 2.2); } });
      parts.push({ w: px && px.length ? 8 : 100, g: 99, f: function () { o.x = (R() - .5) * 60; o.y = (R() - .5) * 30; o.z = (R() - .5) * 40 - 6; var h = R(); setc([.45 + h * .25, .55, 1], .25 + R() * .5); } });
    } else {
      L.nodes.forEach(function (n) {
        var c = n.alert ? RGB.red : RGB[n.color], k = n.dim ? .3 : 1, i;
        if (n.kids.length) { if (!n.ghost) { outline(n, c, .8 * k, .55); fill(n.x0, n.y0, n.x1, n.y1, n.z - .05, c, .05 * k, (n.w + n.h) * .25, n.g); } return; }
        if (n.shape === "loop") {
          var r = 1.2;
          parts.push({ w: 9, g: n.g, f: function () { var a = R() * TAU, rr = r + G() * .03; o.x = n.cx + Math.cos(a) * rr; o.y = n.cy + Math.sin(a) * rr; o.z = G() * .03; setc(c, 1.2 * k); } });
          var rings = [[1.34, 1.72, 40, 5]];
          for (i = 1; i <= n.load; i++) rings.push([1.6 + i * .16, 1.72 + i * .16, 90 * i, 5 + i * 3]);
          rings.forEach(function (rg, ri) {
            parts.push({ w: rg[3], g: n.g, f: function () { var a = ((R() * rg[2]) | 0) / rg[2] * TAU + ri * .37, rr = lerp(rg[0], rg[1], R()); o.x = n.cx + Math.cos(a) * rr + G() * .012; o.y = n.cy + Math.sin(a) * rr + G() * .012; o.z = 0; setc(n.alert ? DIM : RGB.cyan, (n.alert ? .5 : .85) * k); } });
          });
          if (n.alert) parts.push({ w: 4, g: n.g, f: function () { var a = R() * TAU, rr = Math.sqrt(R()) * .5; o.x = n.cx + Math.cos(a) * rr; o.y = n.cy + Math.sin(a) * rr; o.z = 0; setc(RGB.red, .8); } });
        } else if (n.shape === "pool") {
          var order = [], S = prng(977 + n.count), busy = {};
          for (i = 0; i < n.count; i++) order.push(i);
          for (i = n.count - 1; i > 0; i--) { var j = (S() * (i + 1)) | 0, t = order[i]; order[i] = order[j]; order[j] = t; }
          for (i = 0; i < n.busy; i++) busy[order[i]] = true;
          var gx = n.cx - (n.cols - .2) / 2;
          for (i = 0; i < n.count; i++) (function (i) {
            var x = gx + (i % n.cols), y = n.y1 - .65 - Math.floor(i / n.cols) * .66;
            parts.push({ w: 2.4, g: n.g, f: function () { rect(x, y - .46, x + .8, y, 0, .015); setc(c, k); } });
            if (busy[i]) fill(x, y - .46, x + .8, y, 0, c, .55 * k, 2.4, n.g);
          })(i);
        } else if (n.shape === "bars") {
          [-.6, 0, .6].forEach(function (dx) { parts.push({ w: 4, g: n.g, f: function () { line(n.cx + dx, n.y0 + .55, n.cx + dx, n.y1 - .1, 0, .04); setc(c, 1.1 * k); } }); });
        } else {
          outline(n, c, k, 1); fill(n.x0, n.y0, n.x1, n.y1, n.z - .05, c, .13 * k, (n.w + n.h) * .9, n.g);
          if (n.shape === "store") parts.push({ w: n.w * .8, g: n.g, f: function () { line(n.x0, n.y1 - .2, n.x1, n.y1 - .2, 0, .02); setc(c, .8 * k); } });
        }
      });
      L.links.forEach(function (ln) {
        var len = Math.hypot(ln.x1 - ln.x0, ln.y1 - ln.y0), dx = (ln.x1 - ln.x0) / len, dy = (ln.y1 - ln.y0) / len;
        parts.push({ w: len, g: 98, f: function () { line(ln.x0, ln.y0, ln.x1, ln.y1, 0, .022); setc(WHITE, .75); } });
        parts.push({ w: .8, g: 98, f: function () { var s = R() < .5 ? 1 : -1, u = R() * .36; o.x = ln.x1 - dx * u - dy * u * .6 * s + G() * .02; o.y = ln.y1 - dy * u + dx * u * .6 * s + G() * .02; o.z = 0; setc(WHITE, 1); } });
      });
      var tw0 = 0; parts.forEach(function (p) { tw0 += p.w; });
      L.weight = tw0;
      parts.push({ w: tw0 * .09, g: 99, f: function () { o.x = (R() - .5) * 60; o.y = (R() - .5) * 30; o.z = -8 - R() * 20; setc(DIM, .3); } });
    }
    /* golden-ratio assignment: any first n particles are an even sample of the whole picture,
       so drawing fewer of them (slow device) thins every part equally */
    var cum = [], tw = 0;
    parts.forEach(function (p) { tw += p.w; cum.push(tw); });
    var pos = new Float32Array(N * 3), col = new Float32Array(N * 3), grp = new Float32Array(N);
    for (var i2 = 0; i2 < N; i2++) {
      var u = ((i2 + .5) * .6180339887498949) % 1 * tw, lo = 0, hi = cum.length - 1;
      while (lo < hi) { var mid = (lo + hi) >> 1; if (cum[mid] < u) lo = mid + 1; else hi = mid; }
      o.r = o.g = o.b = 1; parts[lo].f();
      pos[i2 * 3] = o.x; pos[i2 * 3 + 1] = o.y; pos[i2 * 3 + 2] = o.z; col[i2 * 3] = o.r; col[i2 * 3 + 1] = o.g; col[i2 * 3 + 2] = o.b; grp[i2] = parts[lo].g;
    }
    return { pos: pos, col: col, grp: grp };
  }

  // ---- the picture: one particle cloud, a small bloom, one final pass ----------------------
  var VS_QUAD = "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }";
  var FS_BG = ["precision highp float; varying vec2 vUv; uniform float uT,uNeb,uAspect,uTanF; uniform mat3 uRot; uniform vec3 uC1,uC2;",
    "float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }",
    "float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);",
    "  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),",
    "             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }",
    "float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+vec3(1.7); a*=.5; } return s; }",
    "void main(){ vec2 uv=vUv*2.-1.; vec3 rd=normalize(uRot*vec3(uv.x*uAspect*uTanF,uv.y*uTanF,-1.));",
    "  vec3 q=rd*2.1+vec3(0.,uT*.02,uT*.013); float n=fbm(q+fbm(q*1.7+uT*.03)*1.3); float m=smoothstep(.38,.9,n);",
    "  vec3 col=mix(uC1,uC2,smoothstep(.3,.7,fbm(q*.8+3.)))*m*m*uNeb*1.6; gl_FragColor=vec4(col,1.); }"].join("\n");
  var VS_PTS = ["attribute vec3 aB,cA,cB; attribute float gA,gB; attribute vec4 aSeed;",
    "uniform float uMix,uT,uTurb,uTurbF,uScatter,uSwirl,uSize,uPx,uFocus,uDof,uAlpha,uHiK; uniform vec4 uHi;",
    "varying vec3 vCol; varying float vA,vBlur;",
    "vec3 turb(vec3 p,float t){ return vec3(sin(p.y*1.3+t*.7)+sin(p.z*2.1-t*.5),sin(p.z*1.1+t*.6)+sin(p.x*2.3+t*.4),sin(p.x*1.7-t*.8)+sin(p.y*1.9+t*.3))*.5; }",
    "void main(){ float m=clamp(uMix*1.6-aSeed.x*.6,0.,1.); m=m*m*(3.-2.*m);",
    "  vec3 p=mix(position,aB,m);",
    "  float arc=sin(m*3.14159); p+=(aSeed.yzw-.5)*2.*arc*uScatter*(.4+aSeed.x);",
    "  float an=arc*uSwirl*(aSeed.w-.2); float c=cos(an),s=sin(an); p.xz=mat2(c,-s,s,c)*p.xz;",
    "  p+=turb(p*uTurbF,uT)*uTurb*(.5+aSeed.y);",
    "  vec4 mv=modelViewMatrix*vec4(p,1.); float d=max(-mv.z,.1);",
    "  float base=uSize*(.6+aSeed.z*.9)*uPx/d; float coc=abs(d-uFocus)*uDof*uPx/d; float ps=clamp(base+coc,1.,64.);",
    "  vBlur=clamp(coc/(base+.001)*.6,0.,1.); float e=max(base,.6);",
    "  float g=mix(gA,gB,step(.5,m)); vec4 dg=abs(vec4(g)-uHi); float lit=step(min(min(dg.x,dg.y),min(dg.z,dg.w)),.5); float hf=mix(.25,1.9,lit);",
    "  vA=uAlpha*(.8+.2*sin(uT*2.5+aSeed.x*60.))*clamp(e*e/(ps*ps),.04,1.)*min(base*base,1.)*mix(1.,hf,uHiK);",
    "  vCol=mix(cA,cB,m); gl_PointSize=ps; gl_Position=projectionMatrix*mv; }"].join("\n");
  var FS_PTS = ["precision highp float; varying vec3 vCol; varying float vA,vBlur;",
    "void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float g=exp(-r*r*4.5); float dsc=smoothstep(1.,.75,r)*.55*(.7+.3*r);",
    "  gl_FragColor=vec4(vCol,mix(g,dsc,vBlur)*vA); }"].join("\n");
  var FS_BLUR = ["precision highp float; varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uDir; uniform float uThr;",
    "vec3 tap(vec2 o){ return max(texture2D(tMap,vUv+o).rgb-uThr,0.); }",
    "void main(){ vec3 c=tap(vec2(0.))*.227; c+=(tap(uDir*1.385)+tap(-uDir*1.385))*.316; c+=(tap(uDir*3.231)+tap(-uDir*3.231))*.07; gl_FragColor=vec4(c,1.); }"].join("\n");
  var FS_FINAL = ["precision highp float; varying vec2 vUv; uniform sampler2D tScene,tBloom,tBg; uniform float uT,uFade,uBloom;",
    "float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }",
    "vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }",
    "void main(){ vec2 d=vUv-.5; vec3 c=texture2D(tBg,vUv).rgb+texture2D(tScene,vUv).rgb+texture2D(tBloom,vUv).rgb*uBloom;",
    "  c*=1.-dot(d,d)*1.25; c=pow(aces(c*1.05),vec3(1./2.2)); c+=(h(vUv*vec2(1920.,1080.)+fract(uT)*91.)-.5)*.03; c*=uFade;",
    "  gl_FragColor=vec4(max(c,0.),1.); }"].join("\n");

  function makeGL(THREE, canvas, N) {
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
    var caps = renderer.capabilities, ext = renderer.extensions;
    var half = caps.isWebGL2 && (ext.has("EXT_color_buffer_float") || ext.has("EXT_color_buffer_half_float"));
    function rt(filter) { return new THREE.WebGLRenderTarget(4, 4, { minFilter: filter, magFilter: filter, format: THREE.RGBAFormat, type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false, stencilBuffer: false }); }
    var rtScene = rt(THREE.LinearFilter), rtA = rt(THREE.LinearFilter), rtB = rt(THREE.LinearFilter), rtBg = rt(THREE.LinearFilter);
    var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 16 / 9, .1, 400), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    var quad = new THREE.PlaneGeometry(2, 2), post = new THREE.Scene(), postMesh = new THREE.Mesh(quad, null);
    postMesh.frustumCulled = false; post.add(postMesh);
    function mat(fs, uniforms) { return new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: uniforms, vertexShader: VS_QUAD, fragmentShader: fs }); }
    var bgMat = mat(FS_BG, { uT: { value: 0 }, uNeb: { value: .5 }, uAspect: { value: 1 }, uTanF: { value: 1 }, uRot: { value: new THREE.Matrix3() }, uC1: { value: new THREE.Vector3() }, uC2: { value: new THREE.Vector3() } });
    var blurMat = mat(FS_BLUR, { tMap: { value: null }, uDir: { value: new THREE.Vector2() }, uThr: { value: 0 } });
    var finMat = mat(FS_FINAL, { tScene: { value: rtScene.texture }, tBloom: { value: rtB.texture }, tBg: { value: rtBg.texture }, uT: { value: 0 }, uFade: { value: 1 }, uBloom: { value: .45 } });

    var geo = new THREE.BufferGeometry();
    function BA(k) { var a = new THREE.BufferAttribute(new Float32Array(N * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; }
    var aA = BA(3), aB = BA(3), cA = BA(3), cB = BA(3), gA = BA(1), gB = BA(1), seed = new Float32Array(N * 4), R = prng(20260101);
    for (var i = 0; i < N * 4; i++) seed[i] = R();
    geo.setAttribute("position", aA); geo.setAttribute("aB", aB); geo.setAttribute("cA", cA); geo.setAttribute("cB", cB); geo.setAttribute("gA", gA); geo.setAttribute("gB", gB);
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
    var U = {};
    "uMix uT uTurb uTurbF uScatter uSwirl uSize uPx uFocus uDof uAlpha uHiK".split(" ").forEach(function (k) { U[k] = { value: 0 }; });
    U.uHi = { value: new THREE.Vector4(-9, -9, -9, -9) };
    var pMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: VS_PTS, fragmentShader: FS_PTS });
    var pts = new THREE.Points(geo, pMat); pts.frustumCulled = false; scene.add(pts);
    var pkGeo = new THREE.SphereGeometry(.17, 16, 12);
    function mkPacket(c) { var m = new THREE.Mesh(pkGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(c[0], c[1], c[2]), depthTest: false, transparent: true, blending: THREE.AdditiveBlending })); m.renderOrder = 2; m.visible = false; scene.add(m); return m; }
    var pk = { good: mkPacket([2.6, 2.0, 1.0]), bad: mkPacket([2.4, .14, .08]) };
    var camL = new THREE.Vector3(), W = 0, H = 0, count = N;

    var GL = { N: N, cam: cam, half: half, renderer: renderer };
    GL.resize = function (w, h, dpr) {
      W = Math.max(2, Math.floor(w * dpr)); H = Math.max(2, Math.floor(h * dpr));
      renderer.setPixelRatio(1); renderer.setSize(W, H, false);
      rtScene.setSize(W, H); rtA.setSize(Math.max(2, W >> 2), Math.max(2, H >> 2)); rtB.setSize(Math.max(2, W >> 2), Math.max(2, H >> 2)); rtBg.setSize(Math.max(2, Math.ceil(W / 5)), Math.max(2, Math.ceil(H / 5)));
      cam.aspect = w / h; cam.updateProjectionMatrix();
      var tf = Math.tan(cam.fov * PI / 360); U.uPx.value = H / (2 * tf); bgMat.uniforms.uAspect.value = cam.aspect; bgMat.uniforms.uTanF.value = tf;
    };
    GL.setCount = function (n) { count = Math.max(1000, Math.min(N, n)); geo.setDrawRange(0, count); };
    GL.count = function () { return count; };
    GL.setTargets = function (A, B) {
      aA.array.set(A.pos); aB.array.set(B.pos); cA.array.set(A.col); cB.array.set(B.col); gA.array.set(A.grp); gB.array.set(B.grp);
      [aA, aB, cA, cB, gA, gB].forEach(function (a) { a.needsUpdate = true; });
    };
    function pass(material, target) { postMesh.material = material; renderer.setRenderTarget(target); renderer.render(post, flat); }
    GL.render = function (p) {
      U.uMix.value = p.mix; U.uT.value = p.at; U.uTurb.value = p.turb; U.uTurbF.value = p.tf; U.uScatter.value = p.sc; U.uSwirl.value = p.sw;
      U.uSize.value = p.size; U.uAlpha.value = p.alpha; U.uDof.value = p.dof; U.uHiK.value = p.hiK; U.uHi.value.set(p.hi[0], p.hi[1], p.hi[2], p.hi[3]);
      cam.position.set(p.cp[0], p.cp[1], p.cp[2]); camL.set(p.cl[0], p.cl[1], p.cl[2]); cam.lookAt(camL); cam.updateMatrixWorld();
      U.uFocus.value = cam.position.distanceTo(camL);
      ["good", "bad"].forEach(function (k) {
        var m = pk[k], q = p.packet && p.packet.kind === k ? p.packet : null;
        m.visible = !!q;
        if (q) { m.position.set(q.x, q.y, .3); m.scale.setScalar((.6 + .4 * q.k) * (1 + .12 * Math.sin(p.at * 7)) * clamp(m.position.distanceTo(cam.position) / 13, .7, 2.2)); m.material.opacity = q.k; }
      });
      var bu = bgMat.uniforms; bu.uT.value = p.at; bu.uRot.value.setFromMatrix4(cam.matrixWorld);
      bu.uC1.value.set(p.c1[0], p.c1[1], p.c1[2]); bu.uC2.value.set(p.c2[0], p.c2[1], p.c2[2]); bu.uNeb.value = p.neb;
      pass(bgMat, rtBg);
      renderer.setRenderTarget(rtScene); renderer.render(scene, cam);
      blurMat.uniforms.tMap.value = rtScene.texture; blurMat.uniforms.uThr.value = .12; blurMat.uniforms.uDir.value.set(4 / W, 0); pass(blurMat, rtA);
      blurMat.uniforms.tMap.value = rtA.texture; blurMat.uniforms.uThr.value = 0; blurMat.uniforms.uDir.value.set(0, 4 / H); pass(blurMat, rtB);
      finMat.uniforms.uT.value = p.at; finMat.uniforms.uFade.value = p.fade;
      pass(finMat, null);
    };
    GL.dispose = function () {
      [rtScene, rtA, rtB, rtBg, geo, quad, pkGeo, pMat, bgMat, blurMat, finMat, pk.good.material, pk.bad.material].forEach(function (x) { try { x.dispose(); } catch (e) {} });
      try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) {}
    };
    return GL;
  }
  function hasWebGL() {
    try { var c = root.document.createElement("canvas"); return !!(root.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl") || c.getContext("experimental-webgl"))); }
    catch (e) { return false; }
  }

  // ---- narration: the device's voice, or the Kokoro neural voice on request ----------------
  var FEMALE = /\b(google us english|samantha|karen|moira|tessa|veena|fiona|victoria|allison|ava|susan|zoe|kate|serena|nicky|joelle|noelle|evelyn|catherine|ellen|aria|jenny|michelle|libby|sonia|natasha|clara|emma|ashley|cora|elizabeth|jane|nancy|sara|sarah|hazel|zira|heera|linda|monica|paulina|amelie|anna|alice|female|woman|emily|isabella|olivia|sophia|maisie|molly|hannah)\b/i;
  var MALE = /\b(daniel|alex|aaron|arthur|gordon|lee|oliver|rishi|thomas|tom|evan|nathan|guy|davis|ryan|christopher|eric|roger|steffan|andrew|brian|jason|tony|william|liam|mark|david|george|james|richard|sean|jorge|diego|luca|xander|male|man)\b/i;
  var NOVELTY = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|ralph|fred|kathy|princess|deranged|hysterical|pipe organ|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
  var KOKORO = { female: "af_heart", male: "am_michael" };
  var KOKORO_MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX";
  function wordCount(s) { s = String(s).trim(); return s ? s.split(/\s+/).length : 0; }
  /* phrases with the silence after each: sentence ends breathe */
  function phrases(text) {
    var out = [], re = /([^.!?…]+(?:\.\.\.|…|[.!?]+)?)\s*/g, m;
    while ((m = re.exec(text))) {
      var p = m[1].trim();
      if (!p) continue;
      var gap = /(\.\.\.|…)$/.test(p) ? .6 : /\?$/.test(p) ? .36 : /[.!]$/.test(p) ? .28 : .16;
      out.push({ text: p.replace(/(\.\.\.|…)$/, ","), gap: gap });
    }
    if (out.length) out[out.length - 1].gap = 0;
    return out;
  }
  function rankVoices(list, lang) {
    var base = lang.split("-")[0], nav = ((root.navigator && root.navigator.language) || "").toLowerCase();
    var scored = list.map(function (v) {
      var l = (v.lang || "").toLowerCase().replace("_", "-"), n = v.name || "", s = 0;
      if (l === lang) s += 30; else if (l.split("-")[0] === base) s += 20; else s -= 100;
      if (l === nav) s += 4; else if (lang === base && l === base + "-us") s += 2;
      if (/online \(natural\)|natural/i.test(n)) s += 12;
      if (/neural/i.test(n)) s += 11;
      if (/premium/i.test(n)) s += 10;
      if (/enhanced/i.test(n)) s += 8;
      if (/siri/i.test(n)) s += 7;
      if (/^google/i.test(n)) s += 6;
      if (/compact|espeak/i.test(n)) s -= 4;
      if (NOVELTY.test(n.replace(/^microsoft\s+/i, ""))) s -= 200;
      if (v["default"]) s += 1;
      return { v: v, s: s, g: FEMALE.test(n) ? "female" : MALE.test(n) ? "male" : "" };
    }).filter(function (x) { return x.s > -50; });
    scored.sort(function (a, b) { return b.s - a.s; });
    return scored;
  }
  function makeVoice(data, onStatus) {
    var synth = root.speechSynthesis && root.SpeechSynthesisUtterance ? root.speechSynthesis : null;
    var lang = (data.lang || "en").toLowerCase(), english = lang.split("-")[0] === "en";
    var gender = (data.narrator && data.narrator.voice) || "female";
    var V = { kind: "system", speed: 1, system: !!synth, english: english, progress: 0, ready: false, cached: false, loading: false,
      lib: (NthView.libs || []).filter(function (l) { return l.kind === "module"; })[0] || null };
    var tok = 0, busyUntil = 0, pending = 0, lastEnd = 0, timer = 0, sysVoice = null;
    function now() { return (root.performance ? root.performance.now() : Date.now()) / 1000; }
    function castSystem() {
      if (!synth) return;
      var ranked = rankVoices(synth.getVoices() || [], lang), best = null;
      ranked.forEach(function (r) { if (!best && (r.g === gender || !r.g)) best = r; });
      sysVoice = (best || ranked[0] || { v: null }).v;
    }
    if (synth) { castSystem(); try { synth.addEventListener("voiceschanged", castSystem); } catch (e) {} }
    function sysSay(text) {
      var list = phrases(text), k = 0, my = ++tok;
      busyUntil = now() + 1.5 + wordCount(text) / 2.2 / V.speed;
      function next() {
        if (my !== tok) return;
        if (k >= list.length) { busyUntil = 0; return; }
        var ph = list[k++], u = new root.SpeechSynthesisUtterance(ph.text);
        if (sysVoice) { u.voice = sysVoice; u.lang = sysVoice.lang; } else u.lang = lang;
        u.rate = Math.min(1.8, V.speed);
        u.onend = u.onerror = function () { if (my !== tok) return; timer = root.setTimeout(next, ph.gap * 1000 / V.speed); };
        try { synth.speak(u); } catch (e) { busyUntil = 0; }
      }
      next();
    }
    /* --- the neural voice: Kokoro in a worker, PCM played through Web Audio --- */
    var worker = null, ctx = null, jobs = [], working = null, made = {}, sources = [], loadP = null, gain = null, order = 0;
    function audio() {
      if (!ctx) { var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return null; ctx = new AC(); gain = ctx.createGain(); gain.connect(ctx.destination); }
      if (ctx.state === "suspended") { try { ctx.resume(); } catch (e) {} }
      return ctx;
    }
    V.unlock = function () { if (V.kind === "natural") audio(); };
    V.sizeText = function () { return "about 98 MB"; };
    V.checkCache = function (cb) {
      try {
        root.caches.open("transformers-cache").then(function (c) { return c.keys(); }).then(function (ks) {
          V.cached = ks.some(function (r) { return /Kokoro-82M/.test(r.url) && /\/onnx\/model_quantized\.onnx$/.test(r.url); });
          cb(V.cached);
        }, function () { cb(false); });
      } catch (e) { cb(false); }
    };
    V.load = function () {
      if (loadP) return loadP;
      V.loading = true;
      loadP = new Promise(function (resolve, reject) {
        if (!english) return reject(new Error("the natural voice speaks English only"));
        if (!V.lib) return reject(new Error("no voice library is declared"));
        if (!root.Worker || !root.Blob || !root.URL) return reject(new Error("this browser cannot run it"));
        var files = {};
        var code = [
          "var tts = null;",
          "onmessage = function (e) {",
          "  var d = e.data;",
          "  if (d.type === 'load') {",
          "    import(d.src).then(function (m) {",
          "      try { m.env.backends.onnx.logLevel = 'error'; } catch (e) {}",
          "      return m.KokoroTTS.from_pretrained(d.model, { dtype: 'q8', device: 'wasm', progress_callback: function (p) { postMessage({ type: 'progress', p: { file: p.file, loaded: p.loaded, total: p.total } }); } });",
          "    }).then(function (t) { tts = t; postMessage({ type: 'ready' }); }, function (err) { postMessage({ type: 'fail', message: String(err && err.message || err) }); });",
          "  } else if (d.type === 'gen') {",
          "    tts.generate(d.text, { voice: d.voice, speed: d.speed }).then(function (a) {",
          "      postMessage({ type: 'audio', pcm: a.audio, rate: a.sampling_rate }, [a.audio.buffer]);",
          "    }, function (err) { postMessage({ type: 'error', message: String(err && err.message || err) }); });",
          "  }",
          "};"].join("\n");
        try { worker = new root.Worker(root.URL.createObjectURL(new root.Blob([code], { type: "text/javascript" }))); }
        catch (e) { return reject(e); }
        worker.onerror = function (e) { reject(new Error(e.message || "the voice worker stopped")); };
        worker.onmessage = function (e) {
          var d = e.data;
          if (d.type === "progress") {
            if (d.p.file && d.p.total) files[d.p.file] = [d.p.loaded || 0, d.p.total];
            var l = 0, tt = 0; Object.keys(files).forEach(function (f) { l += files[f][0]; tt += files[f][1]; });
            V.progress = tt ? l / tt : 0; onStatus();
          } else if (d.type === "ready") { V.ready = true; V.cached = true; V.loading = false; V.progress = 1; onStatus(); resolve(); pump(); }
          else if (d.type === "fail") reject(new Error(d.message));
          else if (d.type === "audio" || d.type === "error") {
            var j = working; working = null;
            if (j) { if (d.type === "audio") j.done({ pcm: d.pcm, rate: d.rate }); else j.fail(new Error(d.message)); }
            pump();
          }
        };
        worker.postMessage({ type: "load", src: V.lib.src, model: KOKORO_MODEL });
      });
      loadP.then(null, function () { loadP = null; V.loading = false; if (worker) { worker.terminate(); worker = null; } });
      return loadP;
    };
    function pump() {
      if (working || !V.ready || !jobs.length) return;
      jobs.sort(function (a, b) { return a.pri - b.pri; });
      working = jobs.shift();
      worker.postMessage({ type: "gen", text: working.text, voice: KOKORO[gender], speed: working.speed });
    }
    /* one PCM clip per phrase, cached; urgent requests jump the queue */
    function clip(text, urgent, speed) {
      speed = Math.round((speed || V.speed) * 100) / 100;
      var key = speed + "|" + text, pri = urgent ? -1e9 + (order++) : (order++);
      if (made[key]) { if (made[key].job && pri < made[key].job.pri) made[key].job.pri = pri; return made[key].p; }
      var job = { text: text, speed: speed, pri: pri };
      var p = new Promise(function (res, rej) { job.done = res; job.fail = rej; });
      made[key] = { p: p, job: job };
      p.then(function () { made[key].job = null; }, function () { delete made[key]; });
      jobs.push(job); pump();
      return p;
    }
    V.clip = clip; V.phrases = phrases;
    function natSay(text) {
      var my = ++tok, list = phrases(text), ac = audio();
      if (!ac) return;
      pending++;
      var at = ac.currentTime + .05, ps = list.map(function (ph) { return clip(ph.text, true); }), k = 0, t0 = now();
      function done() { pending = Math.max(0, pending - 1); }
      function next() {
        if (my !== tok || k >= ps.length) return done();
        var ph = list[k], pr = ps[k++];
        pr.then(function (a) {
          if (my !== tok) return done();
          if (now() - t0 > 12) return done();   /* the model fell far behind: skip this line and let the picture go on */
          var buf = ac.createBuffer(1, a.pcm.length, a.rate); buf.getChannelData(0).set(a.pcm);
          var src = ac.createBufferSource(); src.buffer = buf; src.connect(gain);
          var start = Math.max(at, ac.currentTime + .02); src.start(start); sources.push(src);
          at = start + a.pcm.length / a.rate + ph.gap / V.speed; lastEnd = at;
          next();
        }, function () { next(); });
      }
      next();
    }
    V.say = function (text) { if (V.kind === "natural" && V.ready) natSay(text); else if (synth) sysSay(text); };
    V.ahead = function (texts) { if (V.kind === "natural" && V.ready) texts.forEach(function (tx) { phrases(tx).forEach(function (ph) { clip(ph.text, false); }); }); };
    V.busy = function () {
      if (V.kind === "natural" && V.ready) return pending > 0 || !!(ctx && ctx.currentTime < lastEnd - .05);
      if (busyUntil && now() > busyUntil) busyUntil = 0;
      return busyUntil > 0;
    };
    V.speaking = function () { return V.busy(); };
    V.hush = function () {
      tok++; root.clearTimeout(timer); busyUntil = 0; pending = 0;
      if (synth) try { synth.cancel(); } catch (e) {}
      sources.forEach(function (s) { try { s.stop(); } catch (e) {} }); sources = [];
      if (ctx) lastEnd = ctx.currentTime;
    };
    V.dispose = function () {
      V.hush();
      if (synth) try { synth.removeEventListener("voiceschanged", castSystem); } catch (e) {}
      if (worker) worker.terminate(); worker = null;
      if (ctx) try { ctx.close(); } catch (e) {} ctx = null;
    };
    return V;
  }

  // ---- the score: a soft drone and sparse notes, generated with Web Audio. Its tempo never follows the speed control ----
  function makeScore(T) {
    var S = { on: false }, AC = null, master, bus, send, noise, dF, dG, dO, pG, pO, k = 0, next = 0, ev = [], STEP = .15, level = 1;
    function inF(t) { var ci = 0; for (var i = 0; i < T.chapters.length; i++) if (t >= T.chapters[i].t0) ci = i; return ci % 2 === 1; }
    function env(g, when, a, pk, d) { g.gain.setValueAtTime(.0001, when); g.gain.exponentialRampToValueAtTime(pk, when + a); g.gain.exponentialRampToValueAtTime(.0001, when + a + d); }
    function osc(type, f, when, dur, pk, a, dest, snd) {
      var o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, when); env(g, when, a, pk, dur); o.connect(g); g.connect(dest || bus);
      if (snd) { var s = AC.createGain(); s.gain.value = snd; g.connect(s); s.connect(send); }
      o.start(when); o.stop(when + a + dur + .05); return o;
    }
    function nz(when, dur, pk, type, f) {
      var s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noise; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, when);
      env(g, when, .004, pk, dur); s.connect(fl); fl.connect(g); g.connect(bus); s.start(when); s.stop(when + dur + .1); return fl;
    }
    function boom(v) { var w = AC.currentTime + .01, o = osc("sine", 95, w, 2.4, .7 * v, .008, master); o.frequency.exponentialRampToValueAtTime(27, w + 1.1); nz(w, 1.6, .16 * v, "lowpass", 900).frequency.exponentialRampToValueAtTime(90, w + 1.4); }
    function bell(f, v) { var w = AC.currentTime + .01; [[1, 1, 5], [2.76, .45, 3], [5.4, .2, 1.6], [8.93, .1, .9]].forEach(function (q) { osc("sine", f * q[0], w, q[2], v * q[1], .004, bus, .3); }); }
    var CUE = { boom: function () { boom(.5); }, bell: function () { bell(220, .18); }, chord: function () { bell(523.25, .45); bell(659.25, .28); bell(261.63, .32); } };
    S.init = function (t0) {
      var Ctor = root.AudioContext || root.webkitAudioContext; if (!Ctor) return;
      AC = new Ctor(); S.on = true;
      master = AC.createGain(); master.gain.value = .0001; var comp = AC.createDynamicsCompressor(); master.connect(comp); comp.connect(AC.destination);
      var conv = AC.createConvolver(), len = Math.floor(AC.sampleRate * 3.5), ir = AC.createBuffer(2, len, AC.sampleRate), R = prng(7);
      for (var ch = 0; ch < 2; ch++) { var d = ir.getChannelData(ch); for (var i = 0; i < len; i++) d[i] = (R() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
      conv.buffer = ir; var wet = AC.createGain(); wet.gain.value = .5; conv.connect(wet); wet.connect(master);
      bus = AC.createGain(); bus.connect(master); bus.connect(conv);
      var dl = AC.createDelay(1), fb = AC.createGain(); dl.delayTime.value = .3; fb.gain.value = .42; dl.connect(fb); fb.connect(dl); dl.connect(bus); send = dl;
      noise = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); var nd = noise.getChannelData(0); for (var j = 0; j < nd.length; j++) nd[j] = R() * 2 - 1;
      dF = AC.createBiquadFilter(); dF.type = "lowpass"; dF.frequency.value = 180; dF.Q.value = 2; dG = AC.createGain(); dG.gain.value = 0; dF.connect(dG); dG.connect(bus);
      dO = [[1, -9, "sawtooth", .5], [1, 8, "sawtooth", .5], [1.5, 3, "sawtooth", .22], [.5, 0, "sine", 1.1]].map(function (q) {
        var o = AC.createOscillator(), gg = AC.createGain(); o.type = q[2]; o.detune.value = q[1]; o.frequency.value = 55 * q[0]; gg.gain.value = q[3]; o.connect(gg); gg.connect(q[2] === "sine" ? dG : dF); o.start(); return { o: o, m: q[0] }; });
      var pF = AC.createBiquadFilter(); pF.type = "lowpass"; pF.frequency.value = 1400; pG = AC.createGain(); pG.gain.value = 0; pF.connect(pG); pG.connect(bus);
      pO = [0, 1, 2, 3, 4].map(function (i2) { var o = AC.createOscillator(); o.type = i2 % 2 ? "triangle" : "sine"; o.detune.value = (i2 - 2) * 4; o.frequency.value = 110; var g = AC.createGain(); g.gain.value = .22; o.connect(g); g.connect(pF); o.start(); return o; });
      S.reset(t0);
    };
    S.reset = function (t0) {
      next = 0;   /* the note grid restarts on the next update; it runs on real time, not film time */
      ev = T.shots.filter(function (s) { return s.cue !== "none"; }).map(function (s) { return { t: s.t0, f: CUE[s.cue], done: s.t0 < t0 - .1 }; });
      ev.push({ t: T.close0, f: function () { bell(174.6, .3); }, done: T.close0 < t0 - .1 });
    };
    function step(kk, ft, when) {
      function h(x) { var s = Math.sin(x * 127.1 + 3.3) * 43758.5453; return s - Math.floor(s); }
      var sc = inF(ft) ? [174.61, 220, 261.63, 329.63, 392, 493.88, 523.25, 659.25, 783.99] : [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];
      var dens = seg(ft, [[1, 0], [3, .22], [T.intro, .3], [T.close0 - 1, .38], [T.close0, .2], [T.dur - 3, .12], [T.dur - 1, 0]]);
      if (h(kk) < dens) { var n = [0, 2, 4, 2, 5, 4, 2, 7, 0, 3, 4, 6, 5, 4, 8, 2][kk % 16], oc = h(kk + .5) > .86 ? 2 : 1; osc("triangle", sc[n] * oc, when, .34, .06, .004, bus, .45); }
    }
    S.update = function (t, rate, speaking) {
      if (!S.on || AC.state !== "running") return;
      var n = AC.currentTime;
      function P(p, v, tau) { p.setTargetAtTime(v, n, tau || .4); }
      P(dG.gain, seg(t, [[0, 0], [3, .1], [T.close0, .12], [T.dur - 4, .08], [T.dur, 0]]));
      P(dF.frequency, seg(t, [[0, 170], [T.intro, 300], [T.close0, 420], [T.dur, 200]]));
      P(pG.gain, seg(t, [[T.intro - 2, 0], [T.intro + 2, .045], [T.close0, .06], [T.dur - 4, .07], [T.dur, 0]]), .6);
      var F = inF(t), rootF = F ? 43.65 : 55; dO.forEach(function (q) { P(q.o.frequency, rootF * q.m, .2); });
      (F ? [87.31, 130.81, 220, 329.63, 392] : [110, 164.81, 196, 246.94, 261.63]).forEach(function (f, i) { P(pO[i].frequency, f, .25); });
      P(master.gain, Math.max(.0001, seg(t, [[0, .8], [T.dur - 3, .8], [T.dur, 0]]) * (speaking ? .4 : 1) * level), .25);
      /* the music keeps its own tempo and pitch at every playback speed: notes fall on a grid of real seconds.
         Only what it plays (how dense, which key) and when a cue sounds follow the film's time */
      if (next < n - .5 || next > n + 1) next = n + .02;
      while (next < n + .12) { step(k, t + (next - n) * (rate > 0 ? rate : 1), next); k++; next += STEP; }
      for (var i = 0; i < ev.length; i++) { var e = ev[i]; if (!e.done && t >= e.t) { e.done = true; if (t < e.t + .5) e.f(); } }
    };
    S.setLevel = function (v) { level = v; if (S.on && v === 0) master.gain.setTargetAtTime(.0001, AC.currentTime, .05); };
    S.pause = function () { if (S.on) try { AC.suspend(); } catch (e) {} };
    S.resume = function () { if (S.on) try { AC.resume(); } catch (e) {} };
    S.dispose = function () { if (AC) try { AC.close(); } catch (e) {} AC = null; S.on = false; };
    return S;
  }

  // ---- code panels: a few colours, built as text nodes ---------------------------------------
  var KEYWORDS = {};
  ("public private protected class interface implements extends void if else for while return new function var let const def async await try catch throw static final " +
    "upstream server location listen events http worker_processes worker_connections server_name proxy_pass proxy_set_header root " +
    "select from where insert update delete join on group by order limit " + ["im", "port"].join("") + " export package func type struct")
    .split(" ").forEach(function (k) { KEYWORDS[k] = true; });
  function tokens(s, plain) {
    if (plain) return [{ t: s }];
    var out = [], cm = /(^|\s)(#|\/\/)/.exec(s), ci = cm ? cm.index + cm[1].length : -1, code = ci >= 0 ? s.slice(0, ci) : s;
    var re = /"[^"]*"|'[^']*'|[A-Za-z_][\w]*/g, m, last = 0;
    while ((m = re.exec(code))) {
      var isStr = m[0].charAt(0) === "\"" || m[0].charAt(0) === "'";
      if (!isStr && !KEYWORDS[m[0]]) continue;
      if (m.index > last) out.push({ t: code.slice(last, m.index) });
      out.push({ t: m[0], c: isStr ? "s" : "k" }); last = m.index + m[0].length;
    }
    if (last < code.length) out.push({ t: code.slice(last) });
    if (ci >= 0) out.push({ t: s.slice(ci), c: "c" });
    return out;
  }

  // ---- icons: drawn here, in the text colour ---------------------------------------------------
  var SVG_NS = "http://www.w3.org/2000/svg";
  function solid(d) { return { d: d, fill: "currentColor", stroke: "none" }; }
  var FLIP = "translate(16 0) scale(-1 1)";
  var ICONS = {
    play: [solid("M5 3.2v9.6l7.6-4.8z")],
    pause: [solid("M4.4 3.2h2.4v9.6H4.4zM9.2 3.2h2.4v9.6H9.2z")],
    back: [{ d: "M3.2 8.6a4.8 4.8 0 1 0 1.5-3.7" }, { d: "M2.4 2.6v3h3" }, { t: "text", x: "8", y: "10.6", "text-anchor": "middle", "font-size": "5", "font-weight": "700", "font-family": "system-ui,sans-serif", fill: "currentColor", stroke: "none", text: "10" }],
    fwd: [{ d: "M3.2 8.6a4.8 4.8 0 1 0 1.5-3.7", transform: FLIP }, { d: "M2.4 2.6v3h3", transform: FLIP }, { t: "text", x: "8", y: "10.6", "text-anchor": "middle", "font-size": "5", "font-weight": "700", "font-family": "system-ui,sans-serif", fill: "currentColor", stroke: "none", text: "10" }],
    cc: [{ d: "M2.2 3.8h11.6v8.4H2.2z" }, { d: "M4.6 7.1h2.4M8.8 7.1h2.6M4.6 9.4h4.2M10.6 9.4h.8" }],
    voice: [{ d: "M2.6 3.2h10.8v7H8.2l-2.8 2.4v-2.4H2.6z" }, { d: "M5.4 6.7h5.2" }],
    music: [{ d: "M6.2 11.6V4.2l6-1.4v7.4" }, { t: "circle", cx: "4.7", cy: "11.6", r: "1.5" }, { t: "circle", cx: "10.7", cy: "10.2", r: "1.5" }],
    full: [{ d: "M2.8 6V2.8H6M10 2.8h3.2V6M13.2 10v3.2H10M6 13.2H2.8V10" }],
    more: [{ t: "circle", cx: "3.4", cy: "8", r: "1.15", fill: "currentColor", stroke: "none" }, { t: "circle", cx: "8", cy: "8", r: "1.15", fill: "currentColor", stroke: "none" }, { t: "circle", cx: "12.6", cy: "8", r: "1.15", fill: "currentColor", stroke: "none" }],
    chev: [{ d: "M4.5 6.2 8 9.8l3.5-3.6" }],
    again: [{ d: "M3.2 8.6a4.8 4.8 0 1 0 1.5-3.7" }, { d: "M2.4 2.6v3h3" }],
    down: [{ d: "M8 2.6v7.4M5 7.2l3 3 3-3M3 13.2h10" }]
  };
  function icon(name) {
    var doc = root.document, s = doc.createElementNS(SVG_NS, "svg");
    s.setAttribute("viewBox", "0 0 16 16"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "nthview-ic nthview-ic-" + name);
    ICONS[name].forEach(function (d) {
      var p = doc.createElementNS(SVG_NS, d.t || "path");
      Object.keys(d).forEach(function (k) { if (k === "text") p.textContent = d.text; else if (k !== "t") p.setAttribute(k, d[k]); });
      s.appendChild(p);
    });
    return s;
  }

  // ---- view-specific rendering: data is already valid here ---------------
  var SPEEDS = [.75, 1, 1.25, 1.5];
  var teardown = null;

  function render(container, data) {
    var doc = root.document, key = storageKey(data);
    var Q = {};
    try { String(root.location.search || "").replace(/^\?/, "").split("&").forEach(function (kv) { var p = kv.split("="); if (p[0]) Q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ""); }); } catch (e) {}
    var FREEZE = Q.freeze !== undefined && Q.freeze !== "0";
    /* the voice made when the file was built (AGENTS.md §6.1): one clip per narration line, in order. With it,
       every line lasts exactly as long as it is spoken; without it, or when it belongs to other words, the device speaks */
    var T = NthView.validate.timeline(data), track = null;
    try {
      var vNode = doc.getElementById("nthview-voice"), vb = vNode ? JSON.parse(vNode.textContent) : null;
      if (vb && Array.isArray(vb.clips) && vb.clips.length === T.lines.length && T.lines.every(function (l, i) {
        var c = vb.clips[i]; return c && c.text === l.say && typeof c.seconds === "number" && c.seconds > 0 && typeof c.mp3 === "string" && c.mp3.length > 200 && /^[0-9a-f]+$/.test(c.mp3.slice(0, 96)); })) {
        track = vb; T = NthView.validate.timeline(data, function (i) { return vb.clips[i].seconds; });
      }
    } catch (e) { track = null; }
    /* a clip travels as hexadecimal MP3 bytes (§6.1); the audio element gets it as a data: URI made here, once */
    function clipBytes(i) { var c = track.clips[i]; if (!c._b) { var h = c.mp3, n = h.length >> 1, u = new Uint8Array(n); for (var k = 0; k < n; k++) u[k] = parseInt(h.substr(k * 2, 2), 16); c._b = u; } return c._b; }
    function clipSrc(i) {
      var c = track.clips[i];
      if (!c._s) { var u = clipBytes(i), bin = ""; for (var k = 0; k < u.length; k += 8192) bin += String.fromCharCode.apply(null, u.subarray(k, k + 8192)); c._s = "data:audio/mpeg;base64," + root.btoa(bin); }
      return c._s;
    }
    var DUR = T.dur;
    var saved = FREEZE ? null : loadState(key);
    var st = { t: 0, speed: 1, cc: true, voice: true, music: true, voiceKind: "system", done: false };
    if (saved) {   /* field by field: anything that no longer fits is ignored */
      if (typeof saved.t === "number" && saved.t >= 0 && saved.t <= DUR) st.t = saved.t;
      if (SPEEDS.indexOf(saved.speed) !== -1) st.speed = saved.speed;
      ["cc", "voice", "music"].forEach(function (k) { if (typeof saved[k] === "boolean") st[k] = saved[k]; });
      if (saved.voiceKind === "natural") st.voiceKind = "natural";
      if (saved.done === true) st.done = true;
    }
    if (FREEZE) st.t = clamp(parseFloat(Q.t) || 0, 0, DUR);
    var comps = {}, scenes = {}, panelData = {};
    data.components.forEach(function (c) { comps[c.id] = c; });
    data.scenes.forEach(function (s) { scenes[s.id] = s; });
    (data.panels || []).forEach(function (p) { panelData[p.id] = p; });
    var crumbIds = data.breadcrumb || [];
    function chapterAt(t) { var ci = -1; for (var i = 0; i < T.chapters.length; i++) if (t >= T.chapters[i].t0) ci = i; return ci; }
    function lineAt(t) { for (var i = 0; i < T.lines.length; i++) { var l = T.lines[i]; if (t >= l.t0 && t < l.t1) return i; if (l.t0 > t) break; } return -1; }
    function lastLine(t) { var r = -1; for (var i = 0; i < T.lines.length; i++) { if (T.lines[i].t0 <= t) r = i; else break; } return r; }
    function persist() { if (!FREEZE) saveState(key, { t: Math.round(t * 100) / 100, speed: st.speed, cc: st.cc, voice: st.voice, music: st.music, voiceKind: st.voiceKind, done: st.done }); }
    var t = st.t;

    /* ---------- header ---------- */
    var headText = el("div", { class: "nthview-headtext" }, [el("h1", { class: "nthview-title", text: data.title })]);
    if (data.subtitle) headText.appendChild(el("p", { class: "nthview-sub", text: data.subtitle }));
    container.appendChild(el("header", { class: "nthview-head" }, [headText, restartButton(container, data, key)]));

    /* ---------- chapters and transcript: one card per chapter (also the whole film when there is no WebGL) ---------- */
    var tNodes = [], chNodes = [], chUser = {}, chNow = -2;
    function setOpen(ci, open) { var c = chNodes[ci]; if (!c || !c.tog) return; c.body.hidden = !open; c.tog.setAttribute("aria-expanded", String(open)); }
    function markChapter(ci) {   /* the chapter being played is marked and shows its lines; one the reader opened stays open */
      if (ci === chNow) return;
      if (chNow >= 0 && chNodes[chNow]) { chNodes[chNow].li.classList.remove("is-now"); if (!chUser[chNow]) setOpen(chNow, false); }
      chNow = ci;
      if (ci >= 0 && chNodes[ci]) { chNodes[ci].li.classList.add("is-now"); if (!chUser[ci]) setOpen(ci, true); }
    }
    function transcript(live) {
      var shown = {}, ol = el("ol", { class: "nthview-chlist" });
      T.chapters.forEach(function (c) {
        var body = el("div", { class: "nthview-chbody", id: "nthview-ch-" + c.i });
        for (var s = c.shot0; s < c.shot1; s++) {
          var sh = T.shots[s];
          for (var i = sh.line0; i < sh.line1; i++) (function (i) {
            var ln = T.lines[i], node;
            if (live) { node = el("button", { type: "button", class: "nthview-tline", title: "Play from this line" }, [el("span", { text: clock(ln.t0) }), doc.createTextNode(ln.text)]); node.addEventListener("click", function () { playFrom(ln.t0); }); }
            else node = el("p", { class: "nthview-tline" }, [doc.createTextNode(ln.text)]);
            tNodes[i] = node; body.appendChild(node);
          })(i);
          if (sh.panel && !shown[sh.panel]) {
            shown[sh.panel] = true; var pd = panelData[sh.panel];
            body.appendChild(el("pre", { class: "nthview-tcode" }, [el("b", { text: pd.title + (pd.simplified ? " (simplified)" : "") }), doc.createTextNode(pd.lines.join("\n"))]));
          }
        }
        var inner = [el("span", { class: "nthview-chnum", text: String(c.i + 1) }), el("span", { class: "nthview-chname", text: c.title })], head, tog = null;
        if (live) {
          var go = el("button", { type: "button", class: "nthview-chgo", title: "Play from this chapter" }, inner.concat([el("span", { class: "nthview-chnow", text: "playing" }), el("span", { class: "nthview-chtime", text: clock(c.t0) })]));
          go.addEventListener("click", function () { playFrom(c.t0); });
          tog = el("button", { type: "button", class: "nthview-tool nthview-chtog", "aria-expanded": "false", "aria-controls": body.id, "aria-label": "Transcript of chapter " + (c.i + 1) + ", " + c.title }, [icon("chev")]);
          tog.addEventListener("click", function () { chUser[c.i] = true; setOpen(c.i, body.hidden); });
          head = el("div", { class: "nthview-chhead" }, [go, tog]); body.hidden = true;
        } else head = el("div", { class: "nthview-chhead" }, [el("div", { class: "nthview-chgo" }, inner)]);
        var li = el("li", { class: "nthview-ch" }, [head, body]); chNodes[c.i] = { li: li, body: body, tog: tog }; ol.appendChild(li);
      });
      return el("section", { class: "nthview-chapters", "aria-label": "Chapters and transcript" }, [el("h2", { text: "Chapters" }), ol]);
    }

    if (!hasWebGL()) {   /* never a blank page: say why, and give the whole narration to read */
      container.appendChild(el("div", { class: "nthview-notice", role: "status" }, [
        el("strong", { text: "The film cannot play here. " }),
        doc.createTextNode("It draws with WebGL, which is turned off or unavailable in this browser. The full narration and every code panel are below; open the file in a browser with WebGL to watch it.")]));
      container.appendChild(transcript(false));
      teardown = function () {};
      return;
    }

    /* ---------- the stage ---------- */
    var THREE = root.THREE;
    var canvas = el("canvas", { class: "nthview-canvas", "aria-hidden": "true" });
    var crumbEl = el("div", { class: "nthview-hud nthview-crumb" }), crumbSpans = [];
    crumbIds.forEach(function (id, i) { if (i) crumbEl.appendChild(el("i", { text: "›" })); var s = el("span", { text: comps[id].label }); crumbSpans.push(s); crumbEl.appendChild(s); });
    var chapEl = el("div", { class: "nthview-hud nthview-chap" });
    var cardEl = el("div", { class: "nthview-card" }, [el("h2", { text: data.title })].concat(data.subtitle ? [el("p", { text: data.subtitle })] : []));
    var labsEl = el("div", { class: "nthview-labs" }), subEl = el("div", { class: "nthview-subt" });
    var closing = data.closing || null;
    var credEl = el("div", { class: "nthview-credits" }, closing ? [el("div", {}, closing.lines.map(function (l) { return el("span", { text: l, style: "display:block" }); }))].concat(closing.note ? [el("small", { text: closing.note })] : []) : []);
    var hairEl = el("div", { class: "nthview-hair" });
    var uiEl = el("div", { class: "nthview-ui" }, [crumbEl, chapEl, cardEl, labsEl, subEl, credEl, hairEl]);
    var resuming = st.t > 1 && !st.done;
    var beginEl = el("button", { type: "button", class: "nthview-begin", "aria-label": (resuming ? "Continue the film from " + clock(st.t) + ": " : "Play the film: ") + data.title }, [
      el("b", { text: data.title }), el("span", { class: "nthview-pill" }, [icon("play"), el("span", { text: resuming ? "Continue · " + clock(st.t) + " / " + clock(DUR) : "Play · " + clock(DUR) })])]);
    var endedEl = el("button", { type: "button", class: "nthview-ended", hidden: "", "aria-label": "Watch again" }, [el("span", { class: "nthview-pill" }, [icon("again"), el("span", { text: "Watch again" })])]);
    var coverEl = el("div", { class: "nthview-cover", hidden: "", role: "status" });
    var stage = el("div", { class: "nthview-stage" }, [canvas, el("div", { class: "nthview-bar nthview-bar-t" }), el("div", { class: "nthview-bar nthview-bar-b" }), uiEl, beginEl, endedEl, coverEl]);
    var panelsEl = el("div", { class: "nthview-panels" }), PN = {};
    (data.panels || []).forEach(function (p) {
      var lines = [], tok = [];
      p.lines.forEach(function (s) {
        var tk = tokens(s, !!p.wide); tok.push(tk);
        lines.push(el("div", { class: "nthview-ln" }, tk.map(function (x) { return x.c ? el("span", { class: "nthview-tk-" + x.c, text: x.t }) : doc.createTextNode(x.t); })));
      });
      var h = el("h3", { text: p.title }); if (p.simplified) h.appendChild(el("small", { text: "simplified" }));
      var node = el("div", { class: "nthview-pn" + (p.wide ? " is-wide" : "") }, [h].concat(lines));
      panelsEl.appendChild(node); PN[p.id] = { p: p, node: node, lines: lines, tok: tok, cur: "", o: -1 };
    });
    var stageWrap = el("div", { class: "nthview-stagewrap" }, [stage, panelsEl]);

    /* ---------- the bar: one primary action, quiet tools, every speed in view ---------- */
    function tool(name, label, tip, fn) { var b = el("button", { type: "button", class: "nthview-tool", "aria-label": label, "data-tip": tip }, [icon(name)]); b.addEventListener("click", fn); return b; }
    function textTool(name, label, fn) { var b = el("button", { type: "button", class: "nthview-tool is-text" }, (name ? [icon(name)] : []).concat([el("span", { text: label })])); b.addEventListener("click", fn); return b; }
    function segment(label, options, fn, sans) {   /* options: [[value, text], ...] */
      var g = el("div", { class: "nthview-seg" + (sans ? " is-sans" : ""), role: "group", "aria-label": label });
      g.set = function (v) { Array.prototype.forEach.call(g.children, function (b, i) { b.setAttribute("aria-pressed", String(options[i][0] === v)); }); };
      options.forEach(function (o) { var b = el("button", { type: "button", text: o[1], "aria-pressed": "false" }); b.addEventListener("click", function () { fn(o[0]); }); g.appendChild(b); });
      return g;
    }
    var playBtn = el("button", { type: "button", class: "nthview-play", "aria-label": "Play", "data-tip": "Play (Space)" }, [icon("play"), icon("pause")]);
    playBtn.addEventListener("click", function () { toggle(); });
    var backBtn = tool("back", "Back 10 seconds", "Back 10 s (←)", function () { jump(t - 10); });
    var fwdBtn = tool("fwd", "Forward 10 seconds", "Forward 10 s (→)", function () { jump(t + 10); });
    var timeNow = el("b", { text: clock(t) }), timeEl = el("span", { class: "nthview-time" }, [timeNow, el("span", { class: "nthview-total", text: " / " + clock(DUR) })]);
    var speedSeg = segment("Playback speed", SPEEDS.map(function (s) { return [s, s + "×"]; }), function (v) { setSpeed(v); });
    var ccBtn = tool("cc", "Captions", "Captions (C)", function () { st.cc = !st.cc; changed(); });
    var voiceBtn = tool("voice", "Narration voice", "Voice (V)", function () { setVoice(!st.voice); });
    var musicBtn = tool("music", "Music", "Music (M)", function () { st.music = !st.music; score.setLevel(st.music ? 1 : 0); changed(); });
    var moreBtn = tool("more", "More: video file, voice and keys", "More", function () { openPop(pop.hidden); });
    moreBtn.setAttribute("aria-expanded", "false"); moreBtn.setAttribute("aria-haspopup", "true");
    var fullBtn = tool("full", "Full screen", "Full screen (F)", function () { toggleFull(); });
    [playBtn, backBtn].forEach(function (x) { x.classList.add("nthview-tl"); }); [moreBtn, fullBtn].forEach(function (x) { x.classList.add("nthview-tr"); });
    speedSeg.classList.add("nthview-speed"); timeEl.classList.add("nthview-o-time"); ccBtn.classList.add("nthview-o-tog"); voiceBtn.classList.add("nthview-o-tog"); musicBtn.classList.add("nthview-o-tog"); fullBtn.classList.add("nthview-o-full"); moreBtn.classList.add("nthview-o-more");
    /* the scrubber: thin until you reach for it; chapter breaks are gaps in the rail; a tip names the chapter and the time */
    var fillEl = el("i", { class: "nthview-sfill" }), thumbEl = el("i", { class: "nthview-sthumb" }), tipEl = el("span", { class: "nthview-stip", "aria-hidden": "true" });
    var scrub = el("div", { class: "nthview-scrub", role: "slider", tabindex: "0", "aria-label": "Position in the film", "aria-valuemin": "0", "aria-valuemax": String(Math.round(DUR)), "aria-valuenow": String(Math.round(t)) }, [
      el("div", { class: "nthview-srail" }, [fillEl].concat(T.chapters.slice(1).map(function (c) { return el("i", { class: "nthview-stick", style: "left:" + (c.t0 / DUR * 100).toFixed(2) + "%" }); }))), thumbEl, tipEl]);
    var dragging = false, scrubW = 1;
    function scrubT(e) { var r = scrub.getBoundingClientRect(); return clamp((e.clientX - r.left) / Math.max(1, r.width)) * DUR; }
    function tipAt(tt) {
      var c = chapterAt(tt);
      tipEl.textContent = (c >= 0 ? (c + 1) + " · " + T.chapters[c].title + " · " : "") + clock(tt);
      scrub.classList.add("is-tip");
      var w = tipEl.offsetWidth, W = scrub.clientWidth;
      tipEl.style.left = clamp(tt / DUR * W, Math.min(w / 2 + 4, W / 2), Math.max(W - w / 2 - 4, W / 2)).toFixed(1) + "px";
    }
    function tipOff() { if (!dragging && doc.activeElement !== scrub) scrub.classList.remove("is-tip"); }
    scrub.addEventListener("pointerdown", function (e) { if (exporting) return; dragging = true; scrub.classList.add("is-drag"); try { scrub.setPointerCapture(e.pointerId); } catch (er) {} var tt = scrubT(e); jump(tt, true); tipAt(tt); e.preventDefault(); });
    scrub.addEventListener("pointermove", function (e) { var tt = scrubT(e); if (dragging) jump(tt, true); tipAt(tt); });
    function dragEnd() { if (!dragging) return; dragging = false; scrub.classList.remove("is-drag"); persist(); }
    scrub.addEventListener("pointerup", dragEnd); scrub.addEventListener("pointercancel", dragEnd);
    scrub.addEventListener("pointerleave", tipOff);
    scrub.addEventListener("focus", function () { tipAt(t); });
    scrub.addEventListener("blur", function () { scrub.classList.remove("is-tip"); });
    scrub.addEventListener("keydown", function (e) {
      var k = e.key, d = k === "ArrowRight" || k === "ArrowUp" ? 5 : k === "ArrowLeft" || k === "ArrowDown" ? -5 : k === "PageUp" ? 30 : k === "PageDown" ? -30 : 0;
      if (!d && k !== "Home" && k !== "End") return;
      e.preventDefault(); e.stopPropagation();
      jump(k === "Home" ? 0 : k === "End" ? DUR - .5 : t + d); tipAt(t);
    });

    /* more: the video file, the voice, the keys */
    var VO = makeVoice(data, function () { voiceStatus(); });
    var score = makeScore(T);
    var vStat = el("p", { role: "status" }), vProg = el("progress", { max: "1", value: "0", hidden: "" }), vWant = "system";
    var vGet = textTool("down", "Download the natural voice (" + VO.sizeText() + ")", function () { loadNatural(); }); vGet.hidden = true;
    var vSeg = segment("Narration voice", [["system", "Device"], ["natural", "Natural"]], function (v) { vWant = v; vSeg.set(v); if (v === "natural") askNatural(); else useSystem(""); }, true);
    vSeg.set("system");
    var voiceSet;
    if (track) voiceSet = [el("h3", { text: "Voice" }), el("p", { text: "Kokoro · " + String(track.voice || "af_heart") + ", built into this file. It plays offline and keeps its pitch at every speed." })];
    else {
      voiceSet = [el("h3", { text: "Voice" }), el("div", { class: "nthview-poprow" }, [vSeg]), vGet, vProg, vStat];
      vStat.textContent = !VO.system ? "This browser has no built-in speech; captions only, unless you choose Natural." : !VO.english ? "Natural speaks English only." : "Natural is Kokoro, a one-time download of " + VO.sizeText() + ".";
      if (!VO.english || !VO.lib) vSeg.children[1].disabled = true;
    }
    function voiceStatus() { if (VO.loading) { vProg.hidden = false; vProg.value = VO.progress; vStat.textContent = "Loading the natural voice: " + Math.round(VO.progress * 100) + "%"; } }
    function useSystem(msg) { VO.hush(); VO.kind = "system"; st.voiceKind = "system"; vWant = "system"; vSeg.set("system"); vGet.hidden = true; vProg.hidden = true; vStat.textContent = msg; changed(); }
    function askNatural() {   /* nothing is downloaded until the learner presses the button, unless the browser already has it */
      if (VO.ready) { VO.kind = "natural"; st.voiceKind = "natural"; vStat.textContent = "The natural voice is on."; changed(); return; }
      vStat.textContent = "Checking whether the voice is already downloaded…";
      VO.checkCache(function (hit) {
        if (dead || vWant !== "natural") return;
        if (hit) loadNatural(); else { vGet.hidden = false; vStat.textContent = "The natural voice needs a one-time download of " + VO.sizeText() + " from huggingface.co. Nothing is downloaded until you press the button."; }
      });
    }
    function loadNatural() {
      vGet.hidden = true; vProg.hidden = false; vProg.value = 0; vStat.textContent = "Loading the natural voice…";
      return VO.load().then(function () {
        if (dead) return;
        vProg.hidden = true; VO.hush(); VO.kind = "natural"; st.voiceKind = "natural"; vWant = "natural"; vSeg.set("natural"); vStat.textContent = "The natural voice is on."; VO.unlock(); changed();
      }, function (err) {
        if (dead) return;
        useSystem("The natural voice could not load (" + (err && err.message || err) + "). Using the device voice instead.");
      });
    }
    var eStat = el("p", { role: "status" }), eProg = el("progress", { max: "1", value: "0", hidden: "" }), eSize = 720;
    var eSeg = segment("Video size", [[720, "720p"], [1080, "1080p"]], function (v) { eSize = v; eSeg.set(v); }); eSeg.set(720);
    var eGo = textTool("down", "Download MP4", function () {
      eGo.disabled = true; eStop.hidden = false; eProg.hidden = false; eProg.value = 0;
      runExport({ h: eSize }, function (p, msg) { eProg.value = p; eStat.textContent = msg; coverEl.textContent = msg; }).then(function (r) { eStat.textContent = r; }, function (err) { eStat.textContent = "The export stopped: " + (err && err.message || err); })
        .then(function () { eGo.disabled = false; eStop.hidden = true; eProg.hidden = true; });
    });
    var eStop = textTool("", "Cancel", function () { if (exporting) exporting.cancel = true; }); eStop.hidden = true;
    var canEncode = !!(root.VideoEncoder && root.VideoFrame), canRecord = !!(root.MediaRecorder && root.HTMLCanvasElement && root.HTMLCanvasElement.prototype.captureStream);
    if (!canEncode && !canRecord) eGo.disabled = true;
    var keysDl = el("dl", { class: "nthview-keys" });
    [["Space", "play or pause"], ["← →", "10 seconds back or on"], ["1–9", "go to a chapter"], ["< >", "slower or faster"], ["F", "full screen"], ["C  V  M", "captions, voice, music"]].forEach(function (k) {
      keysDl.appendChild(el("dt", {}, [el("kbd", { text: k[0] })])); keysDl.appendChild(el("dd", { text: k[1] })); });
    var pop = el("div", { class: "nthview-pop", hidden: "", role: "group", "aria-label": "More" }, [
      el("h3", { text: "Video file" }),
      el("p", { text: !canEncode && !canRecord ? "This browser can neither encode nor record video." :
        (canEncode ? "The whole film as one MP4, captions and labels included" : "Recorded in real time, so it takes the film's full length") + (track ? ", with the narration." : "; the narration is included when the natural voice is on.") }),
      el("div", { class: "nthview-poprow" }, [eSeg, eGo, eStop]), eProg, eStat].concat(voiceSet, [el("h3", { text: "Keys" }), keysDl]));
    function openPop(open) { pop.hidden = !open; moreBtn.setAttribute("aria-expanded", String(open)); }
    var controls = el("div", { class: "nthview-ctl" }, [scrub,
      el("div", { class: "nthview-ctlrow", role: "group", "aria-label": "Film controls" }, [
        playBtn, backBtn, fwdBtn, timeEl, el("span", { class: "nthview-ctlgap" }), speedSeg, ccBtn, voiceBtn, musicBtn, moreBtn, fullBtn, el("span", { class: "nthview-ctlbrk" })]),
      pop]);
    var player = el("div", { class: "nthview-player" }, [stageWrap, controls]);
    var resumeEl = null;
    if (saved && st.t > 1) {
      var rc = chapterAt(st.t);
      resumeEl = el("p", { class: "nthview-resume", role: "status", text: st.done ? "Welcome back. You finished this film; watch it again or pick a chapter." : "Welcome back, continuing from " + clock(st.t) + (rc >= 0 ? " (" + T.chapters[rc].title + ")." : ".") });
      container.appendChild(resumeEl);
      root.setTimeout(dropResume, 7000);
    }
    function dropResume() { if (resumeEl) { var r = resumeEl; resumeEl = null; r.classList.add("is-gone"); root.setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 700); } }
    container.appendChild(player);
    container.appendChild(transcript(true));

    /* ---------- the built-in voice track: one audio element, a clip per line, placed by the film's clock ---------- */
    var TR = null;
    if (track) TR = (function () {
      /* two elements take turns: while one speaks a line, the other already holds the next, so it starts on time */
      var els = [doc.createElement("audio"), doc.createElement("audio")], cur = -1, a = null;
      els.forEach(function (x) { x.preload = "auto"; x._i = -1; });
      function load(x, i) { if (x._i !== i) { x._i = i; x.src = clipSrc(i); try { x.load(); } catch (e) {} } }
      function stop() { if (a) { try { a.pause(); } catch (e) {} } cur = -1; a = null; }
      function start(i, off) {
        var x = els[0]._i === i ? els[0] : els[1]._i === i ? els[1] : (a === els[0] ? els[1] : els[0]);
        if (a && a !== x) { try { a.pause(); } catch (e) {} }
        load(x, i); cur = i; a = x;
        x.muted = false; x.defaultPlaybackRate = st.speed; x.playbackRate = st.speed;
        try { x.preservesPitch = true; x.mozPreservesPitch = true; x.webkitPreservesPitch = true; } catch (e) {}
        try { if (Math.abs(x.currentTime - off) > .05) x.currentTime = Math.max(0, off); } catch (e) {}
        var p = x.play(); if (p && p["catch"]) p["catch"](function () {});
        if (i + 1 < track.clips.length) load(x === els[0] ? els[1] : els[0], i + 1);
      }
      return {
        unlock: function () {   /* a first play inside the click, so later lines may start on their own (phones insist) */
          els.forEach(function (x, k) {
            if (x === a) return;
            x.muted = true; load(x, Math.min(k, track.clips.length - 1));
            var p = x.play(); if (p && p.then) p.then(function () { if (x !== a) { x.pause(); try { x.currentTime = 0; } catch (e) {} } }, function () {});
          });
        },
        sync: function (tt, on) {   /* a clip starts with its line and plays to its own end; the line is a little longer than the clip */
          var i = on ? lineAt(tt) : -1;
          if (i !== cur) { if (i < 0) stop(); else start(i, tt - T.lines[i].t0); }
          else if (a && a.playbackRate !== st.speed) { a.defaultPlaybackRate = st.speed; a.playbackRate = st.speed; }
        },
        pos: function () { return a && !a.paused && !a.ended && !a.seeking && a.readyState >= 3 ? T.lines[cur].t0 + a.currentTime : -1; },
        speaking: function () { return !!a && !a.paused && !a.ended; },
        stop: stop,
        dispose: function () { stop(); els.forEach(function (x) { try { x.removeAttribute("src"); x.load(); } catch (e) {} }); }
      };
    })();

    /* ---------- the engine ---------- */
    var coarse = false; try { coarse = !!(root.matchMedia && root.matchMedia("(pointer:coarse)").matches); } catch (e) {}
    var cores = (root.navigator && root.navigator.hardwareConcurrency) || 8;
    var N = coarse ? 60000 : cores <= 4 ? 100000 : 160000;
    var GL;
    try { GL = makeGL(THREE, canvas, N); }
    catch (e) {
      container.innerHTML = "";
      renderErrorPanel(container, { errors: [{ path: "$", message: "this film needs WebGL, which did not start in this browser (" + (e && e.message || e) + ")" }] });
      teardown = function () { VO.dispose(); };
      return;
    }
    var cloudL = layoutScene({ layout: "cloud" }, null, comps), layouts = {};
    var LOOK = { cloud: { size: .07, alpha: .4, turb: .5, tf: .15, sc: 3, sw: 1.6 }, text: { size: .034, alpha: .16, turb: .02, tf: 1, sc: 1.2, sw: .3 } };
    var moodNow = "night";
    var EV = [{ t: -9, key: "~cloud", L: cloudL, dur: 1, shot: null, look: LOOK.cloud, mood: MOOD.night }];
    T.shots.forEach(function (s, k) {
      var L = layouts[s.key] || (layouts[s.key] = layoutScene(scenes[s.scene], s.set, comps));
      var first = k === T.chapters[s.ci].shot0;
      moodNow = s.mood || (first ? MOOD_ORDER[s.ci % MOOD_ORDER.length] : moodNow);
      var wide = s.panel && panelData[s.panel].wide;
      /* a run of shots that keep the same panel, so it does not blink between them */
      var a = s, b = s;
      while (a.i > 0 && T.shots[a.i - 1].panel === s.panel) a = T.shots[a.i - 1];
      while (b.i < T.shots.length - 1 && T.shots[b.i + 1].panel === s.panel) b = T.shots[b.i + 1];
      s.pn0 = a.t0 + .6; s.pn1 = b.t1 - .1;
      EV.push({ t: s.t0, key: s.key, L: L, dur: L.kind === "text" ? 1.3 : s.same ? .1 : s.sameScene ? 1.6 : 2.4, shot: s, mood: MOOD[moodNow],
        look: L.kind === "cloud" ? { size: .07, alpha: wide ? .2 : .4, turb: .5, tf: .15, sc: 3, sw: 1.6 } : L.kind === "text" ? LOOK.text :
          { size: .045, alpha: .26 * clamp(L.weight / 110, .6, 1.6), turb: .02, tf: .6, sc: s.sameScene ? .6 : 1.5, sw: s.sameScene ? .2 : .6 } });
    });
    EV.push({ t: T.close0, key: "~cloud", L: cloudL, dur: 3.5, shot: null, look: LOOK.cloud, mood: MOOD.night });
    /* which breadcrumb entry is lit at each line: as written, else the layer of the first lit part, else as before */
    (function () {
      var cur = -1;
      T.lines.forEach(function (ln) {
        var L = layouts[T.shots[ln.si].key], c = -1;
        if (ln.crumb) c = crumbIds.indexOf(ln.crumb);
        else if (ln.light && L.byId[ln.light[0]]) c = crumbIds.indexOf(scenes[T.shots[ln.si].scene].parts[L.byId[ln.light[0]].g].component);
        if (c >= 0) cur = c;
        ln.crumbI = cur;
      });
    })();
    var targets = {}, tUse = 0;
    function targetFor(ev) {
      var tg = targets[ev.key];
      if (!tg) {
        var keys = Object.keys(targets);
        if (keys.length >= 8) { var old = null; keys.forEach(function (k) { if (!targets[k].pin && (!old || targets[k].use < targets[old].use)) old = k; }); if (old) delete targets[old]; }
        tg = targets[ev.key] = buildTarget(ev.L, N, hashStr(ev.key));
      }
      tg.use = ++tUse; return tg;
    }
    var evI = -1, labPool = [], labN = 0, labRec = [], labF = [], aheadTimer = 0;
    function setEvent(i) {
      evI = i;
      var A = targetFor(EV[Math.max(0, i - 1)]), B = targetFor(EV[i]);
      Object.keys(targets).forEach(function (k) { targets[k].pin = false; }); A.pin = B.pin = true;
      GL.setTargets(A, B);
      labRec = EV[i].L.labels; labN = labRec.length;
      for (var k = 0; k < labN; k++) {
        var node = labPool[k], r = labRec[k];
        if (!node) { node = labPool[k] = el("div", { class: "nthview-lab" }); labsEl.appendChild(node); labF[k] = { x: 0, y: 0, o: 0, s: 1, hot: false }; }
        node.textContent = r.text; node.className = "nthview-lab" + (r.big || r.note ? " is-big" : "") + (r.bad ? " is-bad" : ""); node._hot = false; node._o = ""; node._tf = "";
      }
      for (var j = labN; j < labPool.length; j++) setO(labPool[j], 0);
      root.clearTimeout(aheadTimer);   /* build the next diagram while this one plays, so the cut does not stall */
      if (i < EV.length - 1 && !FREEZE) aheadTimer = root.setTimeout(function () { if (!dead && !exporting) targetFor(EV[i + 1]); }, 600);
    }
    function setO(node, v) { var s = v <= .004 ? "0" : v >= .996 ? "1" : v.toFixed(2); if (node._o !== s) { node._o = s; node.style.opacity = s; } }

    var SW = 960, SH = 540, barPx = 60, narrow = false, dprCap = coarse ? 1.5 : 2, quality = 0, started = FREEZE, playing = false, ended = false, dead = false, exporting = null;
    var QUAL = [[1, 1], [.7, .85], [.5, .72], [.34, .6], [.22, .5]];   /* [share of the particles, share of the pixel ratio] */
    function applyQuality() {
      var q = QUAL[quality];
      GL.setCount(Math.round(N * q[0]));
      GL.resize(SW, SH, exporting ? 1 : Math.min(root.devicePixelRatio || 1, dprCap) * q[1]);
      stage.setAttribute("data-particles", String(GL.count())); stage.setAttribute("data-quality", String(quality));
    }
    function onResize() {
      if (dead || exporting) return;
      var w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      SW = w; SH = h; barPx = Math.max(.07 * SH, (SH - SW / 2.39) / 2);
      var nr = SW < 600;
      if (nr !== narrow) { narrow = nr; player.classList.toggle("nthview-narrow", narrow); shownPanel = "~"; }
      player.style.setProperty("--nv-sw", SW + "px"); player.style.setProperty("--nv-barh", barPx.toFixed(1) + "px");
      scrubW = scrub.clientWidth || 1; fillEl._tf = "";
      applyQuality(); kick();
    }

    /* camera: fit the diagram into the picture, beside the code panel when there is one */
    var camA = { p: [0, 0, 16], l: [0, 0, 0] }, camB = { p: [0, 0, 16], l: [0, 0, 0] };
    function camFor(ev, a, out) {
      var L = ev.L, asp = SW / SH, s = ev.shot;
      if (L.kind === "cloud" || L.kind === "text") {
        var dz = Math.max(15, 22 / (.932 * asp * .88));
        out.p[0] = Math.sin(a * .12) * 1.2; out.p[1] = .25; out.p[2] = dz; out.l[0] = 0; out.l[1] = 0; out.l[2] = 0; return out;
      }
      var b = L.bounds, x0 = b.x0, x1 = b.x1, y0 = b.y0, y1 = b.y1;
      if (s && s.focus && L.byId[s.focus]) { var n = L.byId[s.focus], mx = Math.max(n.w * .45, 2.5), my = Math.max(n.h * .45, 1.6); x0 = n.x0 - mx; x1 = n.x1 + mx; y0 = n.y0 - my; y1 = n.y1 + my; }
      var side = s && s.panel && !narrow && !panelData[s.panel].wide, band = 1 - 2 * barPx / SH;
      var d = Math.max((x1 - x0) / (.932 * asp * (side ? .44 : .86)), (y1 - y0) / (.932 * band * (narrow ? .46 : .62)), 9);
      var lx = (x0 + x1) / 2 - (side ? .245 * .932 * d * asp : 0), ly = (y0 + y1) / 2 - (narrow ? .09 : .075) * .932 * d * band;   /* a little above the middle: the subtitle sits below */
      out.p[0] = lx + Math.sin(a * .2) * d * .04; out.p[1] = ly + .02 * d + Math.sin(a * .3) * d * .012; out.p[2] = d; out.l[0] = lx; out.l[1] = ly; out.l[2] = 0;
      return out;
    }

    /* ---------- one frame: everything below is a function of t (and the ambient clock for drift) ---------- */
    var amb = t, P = { hi: [-9, -9, -9, -9], cp: [0, 0, 16], cl: [0, 0, 0], c1: [0, 0, 0], c2: [0, 0, 0], packet: null }, PK = { x: 0, y: 0, k: 0, kind: "good" };
    var F = { sub: -1, subO: 0, hud: 0, crumb: -1, chap: "", card: 0, cred: 0, panel: null, panelO: 0, code: null };
    var subI = -2, crumbI = -2, chapI = -2, shownPanel = "", lastTick = -1, v3 = null;
    function draw() {
      var i = 0; while (i < EV.length - 1 && t >= EV[i + 1].t) i++;
      if (i !== evI) setEvent(i);
      var e = EV[i], o = EV[Math.max(0, i - 1)], lin = clamp((t - e.t) / e.dur), m = sm(lin), q = N / GL.count(), A = o.look, B = e.look, a = FREEZE || exporting ? t : amb;
      P.mix = lin; P.at = a; P.turb = lerp(A.turb, B.turb, m); P.tf = lerp(A.tf, B.tf, m); P.sc = B.sc; P.sw = B.sw;
      P.size = lerp(A.size, B.size, m) * Math.pow(q, .25); P.alpha = lerp(A.alpha, B.alpha, m) * Math.min(4, q); P.dof = .014;
      var li = lineAt(t), ln = li >= 0 ? T.lines[li] : null, hiK = 0, k;
      for (k = 0; k < 4; k++) P.hi[k] = -9;
      if (ln && ln.light) { hiK = clamp(Math.min((t - ln.t0) / .3, (ln.t1 - t) / .3)); for (k = 0; k < ln.light.length; k++) { var nd = e.L.byId[ln.light[k]]; if (nd) P.hi[k] = nd.g; } }
      P.hiK = hiK;
      camFor(e, a, camB);
      if (i > 0 && t < e.t + 3) { var ck = sm((t - e.t) / 3); camFor(o, a, camA); for (k = 0; k < 3; k++) { P.cp[k] = lerp(camA.p[k], camB.p[k], ck); P.cl[k] = lerp(camA.l[k], camB.l[k], ck); } }
      else for (k = 0; k < 3; k++) { P.cp[k] = camB.p[k]; P.cl[k] = camB.l[k]; }
      P.packet = null;
      if (ln && ln.packet) {
        var via = ln.packet.via, n1 = via.length - 1, p0 = ln.t0 + .15, p1 = ln.t1 - .15, u = clamp((t - p0) / (p1 - p0)) * n1, si = Math.min(n1 - 1, Math.floor(u)), f = sm(u - si);
        var na = e.L.byId[via[si]], nb = e.L.byId[via[si + 1]];
        if (na && nb && t >= p0 && t <= p1) { PK.x = lerp(na.cx, nb.cx, f); PK.y = lerp(na.py, nb.py, f); PK.k = clamp(Math.min((t - p0) / .3, (p1 - t) / .3)); PK.kind = ln.packet.kind || "good"; P.packet = PK; }
      }
      var mk = sm((t - e.t) / 4), ma = o.mood, mb = e.mood;
      for (k = 0; k < 3; k++) { P.c1[k] = lerp(ma[0][k], mb[0][k], mk); P.c2[k] = lerp(ma[1][k], mb[1][k], mk); }
      P.neb = lerp(ma[2], mb[2], mk);
      P.fade = started ? seg(t, [[0, 0], [1.6, 1], [DUR - 1.8, 1], [DUR, 0]]) : Math.max(.55, seg(t, [[0, 0], [1.6, 1], [DUR - 1.8, 1], [DUR, 0]]));
      GL.render(P);

      /* --- the words: only opacity and transform change per frame, on nodes made once --- */
      F.sub = li; F.subO = ln && st.cc ? clamp(Math.min((t - ln.t0) / .35, (ln.t1 - t) / .35)) : 0;
      if (li !== subI) { subI = li; if (ln) subEl.textContent = ln.text; }
      setO(subEl, F.subO);
      F.hud = seg(t, [[T.intro - .5, 0], [T.intro + 1, 1], [T.close0, 1], [T.close0 + 1.5, 0]]);
      setO(crumbEl, F.hud); setO(chapEl, F.hud);
      var ll = lastLine(t), ci = ll >= 0 ? T.lines[ll].crumbI : -1;
      F.crumb = ci;
      if (ci !== crumbI) { crumbI = ci; crumbSpans.forEach(function (s, x) { s.classList.toggle("is-on", x === ci); }); }
      var ch = chapterAt(t);
      if (ch !== chapI) { chapI = ch; F.chap = ch >= 0 ? (ch + 1) + " · " + T.chapters[ch].title : ""; chapEl.textContent = F.chap; markChapter(ch); }
      F.card = seg(t, [[.6, 0], [1.8, 1], [3.6, 1], [4.6, 0]]); setO(cardEl, F.card);
      F.cred = closing ? seg(t, [[T.close0 + 1, 0], [T.close0 + 2.4, 1], [DUR - 2, 1], [DUR - .6, 0]]) : 0; setO(credEl, F.cred);
      var hs = "scaleX(" + (t / DUR).toFixed(4) + ")"; if (hairEl._tf !== hs) { hairEl._tf = hs; hairEl.style.transform = hs; }
      /* code panel */
      var s = e.shot, pid = s && s.panel ? s.panel : "", po = pid ? clamp(Math.min((t - s.pn0) / .5, (s.pn1 - t) / .5)) : 0;
      if (po <= 0) pid = "";
      if (pid !== shownPanel) {
        if (shownPanel && PN[shownPanel]) { var old = PN[shownPanel]; old.node.style.visibility = "hidden"; old.node.style.opacity = "0"; old.node._o = "0"; old.node.classList.remove("is-open"); }
        shownPanel = pid;
        if (pid) { PN[pid].node.style.visibility = "visible"; PN[pid].node.classList.add("is-open"); PN[pid].cur = "~"; }
      }
      F.panel = pid ? PN[pid] : null; F.panelO = po; F.code = ln && ln.code && pid ? ln.code : null;
      if (pid) {
        var pn = PN[pid], sig = F.code ? F.code.join(",") : "";
        setO(pn.node, po);
        if (sig !== pn.cur) { pn.cur = sig; pn.node.classList.toggle("is-hl", !!sig); pn.lines.forEach(function (nn, x) { nn.classList.toggle("is-on", !!F.code && F.code.indexOf(x + 1) !== -1); }); }
      }
      /* labels, pinned to their parts */
      var nx = EV[i + 1], lin0 = s && s.sameScene ? 1 : (t - e.t - 1) / .6, lout = nx && nx.shot && nx.shot.sameScene ? 1 : nx ? (nx.t - t) / .45 : 1, lo = clamp(Math.min(lin0, lout));
      var tanF = Math.tan(GL.cam.fov * PI / 360), cz = P.cp[2];
      if (!v3) v3 = new THREE.Vector3();
      for (k = 0; k < labN; k++) {
        var r = labRec[k], node = labPool[k], fr = labF[k], sc = (SH / (2 * tanF * Math.max(1, cz - r.z))) / 34, tiny = sc < .6;
        var lit = hiK > 0 && r.g >= 0 && (r.g === P.hi[0] || r.g === P.hi[1] || r.g === P.hi[2] || r.g === P.hi[3]);
        var ov = lo * (r.big || r.note ? .9 : lit ? 1 : (tiny ? 0 : .85) * (1 - hiK * .45));
        if (tiny && lit) ov = lo * hiK;
        fr.o = ov; fr.hot = lit && hiK > .5; fr.s = clamp(sc, .6, 1.7);
        if (ov <= .004) { setO(node, 0); continue; }
        v3.set(r.x, r.y, r.z).project(GL.cam);
        fr.x = (v3.x * .5 + .5) * SW; fr.y = (-v3.y * .5 + .5) * SH; fr.left = !!r.left;
        if (node._hot !== fr.hot) { node._hot = fr.hot; node.classList.toggle("is-hot", fr.hot); }
        var tf = "translate(" + fr.x.toFixed(1) + "px," + (fr.y - barPx).toFixed(1) + "px) scale(" + fr.s.toFixed(3) + ") translate(" + (r.left ? "0" : "-50%") + ",-50%)";
        if (node._tf !== tf) { node._tf = tf; node.style.transform = tf; }
        setO(node, ov);
      }
      /* the scrubber moves every frame (a transform); the clock and what a screen reader hears, a few times a second */
      var fx = "scaleX(" + (t / DUR).toFixed(4) + ")";
      if (fillEl._tf !== fx) { fillEl._tf = fx; fillEl.style.transform = fx; thumbEl.style.transform = "translateX(" + (t / DUR * scrubW).toFixed(1) + "px)"; }
      var qt = Math.floor(t * 4);
      if (qt !== lastTick) {
        lastTick = qt; timeNow.textContent = clock(t); stage.setAttribute("data-t", t.toFixed(2));
        scrub.setAttribute("aria-valuenow", String(Math.round(t))); scrub.setAttribute("aria-valuetext", clock(t) + " of " + clock(DUR) + (ch >= 0 ? ", chapter " + (ch + 1) + ", " + T.chapters[ch].title : ""));
      }
    }

    /* ---------- the clock: t moves with real time, slower when the voice needs longer than its line ---------- */
    var raf = 0, last = 0, settle = 0, curLine = -2, spoken = -1, held = 0, perfN = 0, perfSum = 0, perfGood = 0, perfLock = false, perfSkip = false, perfTrial = null, nowLine = -1;
    function tick(now) {
      raf = 0;
      if (dead || exporting) return;
      var dt = Math.max(0, (now - last) / 1000); last = now;
      if (playing) { var d = Math.min(TR ? .25 : .1, dt); advance(d); amb += Math.min(.1, dt); measure(dt); }
      draw();
      if (playing) score.update(t, st.speed, st.voice && (TR ? TR.speaking() : VO.busy()));
      if (playing || settle-- > 0) raf = root.requestAnimationFrame(tick);   /* paused and settled: stop drawing */
    }
    function kick() { settle = 2; if (!raf && !dead && !exporting && !doc.hidden) { last = root.performance.now(); raf = root.requestAnimationFrame(tick); } }
    function measure(dt) {   /* fit the work to the device: fewer particles and pixels when frames run long, but only if that helps */
      if (dt > .25) return;
      perfSum += dt; perfN++;
      if (perfN < 45) return;
      var avg = perfSum / perfN; perfSum = 0; perfN = 0;
      if (perfSkip) { perfSkip = false; return; }   /* the window that holds the resize itself says nothing */
      if (perfTrial) {   /* quality was lowered one step: if frames did not get shorter, the browser is pacing them (power saving, a busy machine), not the drawing */
        var tr = perfTrial; perfTrial = null;
        if (avg > tr.avg * .88) { quality = tr.from; perfLock = true; perfSkip = true; applyQuality(); return; }
      }
      if (avg > .026 && quality < QUAL.length - 1 && !perfLock) { perfTrial = { from: quality, avg: avg }; quality++; perfGood = 0; perfSkip = true; applyQuality(); }
      else if (avg < .0125 && quality > 0 && !perfLock) { if (++perfGood >= 8) { quality--; perfGood = 0; perfSkip = true; perfLock = true; applyQuality(); } }
      else perfGood = 0;
    }
    function advance(dt) {
      var rate = st.speed;
      if (!TR && st.voice && spoken >= 0 && VO.busy()) {
        var Ls = T.lines[spoken];
        if (t >= Ls.t1 - .4 && t < Ls.t1) { held += dt; if (held < 8) rate = 0; else VO.hush(); }   /* a live voice: the picture waits for it */
      } else held = 0;
      t = Math.min(DUR, t + dt * rate);
      if (TR) {   /* the built-in voice: every line is as long as its clip, so nothing waits; the picture keeps to the voice */
        var ap = st.voice ? TR.pos() : -1;
        if (ap >= 0 && Math.abs(ap - t) > .12 && Math.abs(ap - t) < 2) t = Math.min(DUR, ap);
        TR.sync(t, st.voice);
      }
      var cur = lineAt(t);
      if (cur !== curLine) {
        curLine = cur;
        if (cur >= 0) {
          held = 0;
          if (!TR && st.voice && t < T.lines[cur].t0 + .7) { VO.speed = st.speed; VO.say(T.lines[cur].say); spoken = cur; VO.ahead(T.lines.slice(cur + 1, cur + 4).map(function (l) { return l.say; })); }
          markLine(cur); persist();
        }
      }
      if (t >= DUR) finish();
    }
    function hush() { if (TR) TR.stop(); VO.hush(); spoken = -1; }
    function markLine(i) {
      if (i === nowLine) return;
      if (nowLine >= 0 && tNodes[nowLine]) tNodes[nowLine].classList.remove("is-now");
      nowLine = i;
      if (i >= 0 && tNodes[i]) tNodes[i].classList.add("is-now");
    }
    function ui() {
      playBtn.classList.toggle("is-playing", playing);
      playBtn.setAttribute("aria-label", playing ? "Pause" : "Play"); playBtn.setAttribute("data-tip", playing ? "Pause (Space)" : "Play (Space)");
      ccBtn.setAttribute("aria-pressed", String(st.cc)); voiceBtn.setAttribute("aria-pressed", String(st.voice)); musicBtn.setAttribute("aria-pressed", String(st.music));
      fullBtn.setAttribute("data-tip", isFull() ? "Leave full screen (F)" : "Full screen (F)");
      voiceBtn.disabled = !TR && !VO.system && VO.kind !== "natural";
      speedSeg.set(st.speed);
      markLine(lineAt(t));
    }
    function changed() { persist(); ui(); kick(); }
    function finish() { playing = false; ended = true; st.done = true; persist(); endedEl.hidden = false; hush(); score.pause(); ui(); }
    function begin() {
      if (started) return;
      started = true; beginEl.hidden = true; dropResume();
      try { score.init(t); score.setLevel(st.music ? 1 : 0); } catch (e) {}
      if (TR) TR.unlock();
      else if (st.voiceKind === "natural" && !VO.ready && VO.english && VO.lib) { vWant = "natural"; vSeg.set("natural"); askNatural(); }   /* a saved choice: loads only if the browser already holds the model */
      play();
    }
    function play() {
      if (!started) return begin();
      if (ended || t >= DUR - .05) { clearState(key); st.done = false; ended = false; endedEl.hidden = true; t = 0; score.reset(0); }
      playing = true; score.resume(); VO.unlock();
      var li = lineAt(t);
      if (!TR && st.voice && li >= 0 && t > T.lines[li].t0 + .7) t = T.lines[li].t0;   /* a live voice resumes at the start of the sentence; the built-in one where it stopped */
      curLine = -2; spoken = -1; ui(); kick();
    }
    function pause() { playing = false; hush(); score.pause(); persist(); ui(); kick(); }
    function toggle() { if (exporting) return; if (!started) begin(); else if (playing) pause(); else play(); }
    function jump(nt, quiet) {
      if (exporting) return;
      t = clamp(nt, 0, DUR); hush(); curLine = -2; held = 0;
      if (score.on) score.reset(t);
      if (ended && t < DUR - .05) { ended = false; endedEl.hidden = true; }
      markLine(lineAt(t));
      if (!quiet) persist();
      kick();
    }
    function playFrom(nt) { jump(nt); if (!started) begin(); else if (!playing) play(); }
    function setSpeed(v) { st.speed = v; VO.speed = v; if (!TR && playing) hush(); changed(); }
    function setVoice(on) { st.voice = on; if (!on) hush(); changed(); }

    /* ---------- full screen: the real thing where allowed, a viewport fill where not ---------- */
    var idleTimer = 0;
    function isFull() { return doc.fullscreenElement === player || doc.webkitFullscreenElement === player || player.classList.contains("is-full"); }
    function fill(on) { player.classList.toggle("is-full", on); onResize(); ui(); }
    function toggleFull() {
      if (player.classList.contains("is-full")) return fill(false);
      if (isFull()) { var ex = doc.exitFullscreen || doc.webkitExitFullscreen; if (ex) ex.call(doc); return; }
      var rq = player.requestFullscreen || player.webkitRequestFullscreen;
      if (!rq) return fill(true);
      try { var p = rq.call(player); if (p && p["catch"]) p["catch"](function () { fill(true); }); } catch (e) { fill(true); }
    }
    function wake() {
      player.classList.remove("is-idle"); root.clearTimeout(idleTimer);
      if (playing && isFull()) idleTimer = root.setTimeout(function () { if (playing && isFull()) player.classList.add("is-idle"); }, 2600);
    }

    /* ---------- MP4: every frame drawn at its exact time, with the words painted on ---------- */
    function rrect(cx, x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
    function wrap(cx, text, maxW) {
      var rows = [], cur = "";
      text.split(" ").forEach(function (w) { var nx = cur ? cur + " " + w : w; if (cur && cx.measureText(nx).width > maxW) { rows.push(cur); cur = w; } else cur = nx; });
      if (cur) rows.push(cur);
      return rows;
    }
    function spacing(cx, v) { if ("letterSpacing" in cx) cx.letterSpacing = v; }
    function paintOverlay(cx, W, H) {
      var mono = "'JetBrains Mono', Menlo, Consolas, monospace", serif = "'Instrument Serif', Georgia, serif", k;
      cx.save(); cx.textBaseline = "middle";
      cx.save(); cx.beginPath(); cx.rect(0, barPx, W, H - 2 * barPx); cx.clip(); cx.shadowColor = "#000"; cx.shadowBlur = 6;
      for (k = 0; k < labN; k++) {
        var fr = labF[k], r = labRec[k];
        if (fr.o <= .02) continue;
        var caps = r.big || r.note;
        cx.globalAlpha = fr.o; cx.font = (fr.hot ? "500 " : "300 ") + (12 * fr.s).toFixed(1) + "px " + mono; cx.textAlign = r.left ? "left" : "center"; spacing(cx, caps ? ".18em" : ".06em");
        cx.fillStyle = fr.hot ? "#ffe9a8" : r.bad ? "#ff8a7a" : caps ? "#9fb4ff" : "#c6d4ff";
        cx.fillText(caps ? r.text.toUpperCase() : r.text, fr.x, fr.y);
      }
      cx.restore();
      cx.globalAlpha = 1; cx.fillStyle = "#000"; cx.fillRect(0, 0, W, barPx); cx.fillRect(0, H - barPx, W, barPx);
      var hf = clamp(W * .0092, 8, 13);
      if (F.hud > .02) {
        cx.font = "300 " + hf + "px " + mono; cx.textAlign = "left"; spacing(cx, ".14em");
        var x = W * .022, y = barPx + H * .024 + hf * .75;
        crumbIds.forEach(function (id, i2) {
          if (i2) { cx.globalAlpha = F.hud * .4; cx.fillStyle = "#9fb4ff"; cx.fillText("›", x + hf * .5, y); x += hf * 1.7; }
          var on = i2 === F.crumb, tx = comps[id].label.toUpperCase();
          cx.globalAlpha = F.hud * (on ? 1 : .62); cx.fillStyle = on ? "#ffe9a8" : "#9fb4ff"; cx.fillText(tx, x, y); x += cx.measureText(tx).width;
        });
        cx.globalAlpha = F.hud; cx.fillStyle = "#9fb4ff"; cx.textAlign = "right"; cx.fillText(F.chap.toUpperCase(), W * .978, y);
      }
      spacing(cx, "0px");
      if (F.panel && F.panelO > .02) {
        var pn = F.panel, p = pn.p, fs = clamp(W * .0098, 7, 17), lh = fs * 1.6, maxc = 0;
        cx.font = "400 " + fs + "px " + mono; var cw = cx.measureText("M").width;
        p.lines.forEach(function (l) { maxc = Math.max(maxc, l.length); });
        var pw = maxc * cw + fs * 2.4, ph = lh * p.lines.length + fs * 4, px = p.wide ? (W - pw) / 2 : W * .03, py = H * .5 - ph * .52;
        cx.globalAlpha = F.panelO; cx.fillStyle = "rgba(4,6,15,.74)"; rrect(cx, px, py, pw, ph, 10); cx.fill(); cx.strokeStyle = "rgba(159,180,255,.17)"; cx.lineWidth = 1; cx.stroke();
        cx.textAlign = "left"; cx.fillStyle = "#9fb4ff"; cx.font = "300 " + (fs * .78) + "px " + mono;
        cx.fillText(p.title.toUpperCase() + (p.simplified ? "   [ SIMPLIFIED ]" : ""), px + fs * 1.2, py + fs * 1.5);
        cx.font = "400 " + fs + "px " + mono;
        pn.tok.forEach(function (tk, li2) {
          var yy = py + fs * 2.7 + lh * (li2 + .5), on = !!F.code && F.code.indexOf(li2 + 1) !== -1, xx = px + fs * 1.2;
          if (on) { cx.globalAlpha = F.panelO; cx.fillStyle = "rgba(255,213,138,.16)"; cx.fillRect(xx - fs * .5, yy - lh / 2, pw - fs * 1.4, lh); cx.fillStyle = "#ffd58a"; cx.fillRect(xx - fs * .5 - 3, yy - lh / 2, 3, lh); }
          cx.globalAlpha = F.panelO * (F.code && !on ? .45 : 1);
          tk.forEach(function (x2) { cx.fillStyle = x2.c === "s" ? "#a8ffcf" : x2.c === "k" ? "#8fb0ff" : x2.c === "c" ? "#8a94b8" : on ? "#fff" : "#c9d6ff"; cx.fillText(x2.t, xx, yy); xx += x2.t.length * cw; });
        });
      }
      cx.textAlign = "center"; cx.fillStyle = "#e8ecff"; cx.shadowColor = "#000";
      if (F.subO > .02 && F.sub >= 0) {
        var sf = clamp(W * .0235, 13, 38); cx.font = "italic " + sf + "px " + serif; cx.globalAlpha = F.subO; cx.shadowBlur = 14;
        var rows = wrap(cx, T.lines[F.sub].text, W * .92);
        rows.forEach(function (rw, ri) { var yy = H - barPx - H * .03 - sf * 1.2 * (rows.length - 1 - ri) - sf * .6; cx.fillText(rw, W / 2, yy); cx.fillText(rw, W / 2, yy); });
      }
      cx.shadowBlur = 0;
      if (F.card > .02) {
        var tf2 = clamp(W * .05, 20, 76); cx.globalAlpha = F.card; cx.font = "400 " + tf2 + "px " + serif; spacing(cx, ".12em");
        var tr = wrap(cx, data.title.toUpperCase(), W * .86), y0 = H / 2 - (tr.length - 1) * tf2 * .55 - (data.subtitle ? tf2 * .4 : 0);
        tr.forEach(function (rw, ri) { cx.fillText(rw, W / 2, y0 + ri * tf2 * 1.1); });
        if (data.subtitle) { cx.font = "300 " + clamp(W * .0105, 8, 15) + "px " + mono; spacing(cx, ".28em"); cx.fillStyle = "#9fb4ff"; cx.fillText(data.subtitle.toUpperCase(), W / 2, y0 + tr.length * tf2 * 1.1 + tf2 * .3); cx.fillStyle = "#e8ecff"; }
        spacing(cx, "0px");
      }
      if (closing && F.cred > .02) {
        var cf = clamp(W * .021, 14, 30); cx.globalAlpha = F.cred; cx.font = "italic " + cf + "px " + serif;
        var cy0 = H / 2 - (closing.lines.length - 1) * cf * .8 - (closing.note ? cf : 0);
        closing.lines.forEach(function (l, ri) { cx.fillText(l, W / 2, cy0 + ri * cf * 1.6); });
        if (closing.note) { cx.font = "300 " + clamp(W * .009, 8, 12) + "px " + mono; spacing(cx, ".22em"); cx.fillStyle = "#9fb4ff"; cx.fillText(closing.note.toUpperCase(), W / 2, cy0 + closing.lines.length * cf * 1.6 + cf); spacing(cx, "0px"); }
      }
      cx.restore();
    }
    function loadLazy(entry) {
      return new Promise(function (resolve, reject) {
        if (!entry) return reject(new Error("no exporter library is declared"));
        if (root[entry.global]) return resolve(root[entry.global]);
        var s = el("script", { src: entry.src }), tm = root.setTimeout(function () { reject(new Error(entry.name + " did not load from " + entry.src + "; it needs internet access")); }, 25000);
        s.onload = function () { root.clearTimeout(tm); if (root[entry.global]) resolve(root[entry.global]); else reject(new Error(entry.name + " did not start")); };
        s.onerror = function () { root.clearTimeout(tm); reject(new Error(entry.name + " did not load from " + entry.src + "; it needs internet access")); };
        doc.head.appendChild(s);
      });
    }
    function yieldUI() { return new Promise(function (r) { root.setTimeout(r, 0); }); }
    function slug() { return (data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "film") + "-film"; }
    async function runExport(o, report) {
      if (exporting) throw new Error("an export is already running");
      if (playing) pause();
      var W = o.h === 1080 ? 1920 : 1280, H = o.h === 1080 ? 1080 : 720, FPS = 30;
      var keep = { t: t, cc: st.cc, narrow: narrow }, withAudio = !!track || (VO.kind === "natural" && VO.ready), holds = [], clips = [], total = DUR;
      var job = exporting = { cancel: false };
      root.cancelAnimationFrame(raf); raf = 0;
      try {
        var Mux = null;
        if (canEncode) { report(0, "Loading the encoder…"); Mux = await loadLazy((NthView.libs || []).filter(function (l) { return l.lazy && l.global === "Mp4Muxer"; })[0]); }
        if (track) {   /* the built-in voice: decode each clip once; lines are already as long as their clips */
          var OAC = root.OfflineAudioContext || root.webkitOfflineAudioContext, dec = new OAC(1, 48000, 48000);
          for (var q = 0; q < track.clips.length; q++) {
            if (job.cancel) throw new Error("cancelled");
            if (q % 8 === 0) report(q / track.clips.length * .1, "Preparing the voice…");
            var raw = clipBytes(q).buffer.slice(0);
            var ab = await new Promise(function (res, rej) { var pr = dec.decodeAudioData(raw, res, rej); if (pr && pr.then) pr.then(res, rej); });
            clips.push({ parts: [{ pcm: ab.getChannelData(0), rate: ab.sampleRate, at: 0 }], at: T.lines[q].t0 });
          }
        } else if (withAudio) {   /* one clip per line; where a clip outlasts its line the picture holds, as it does when playing */
          var acc = 0;
          for (var a = 0; a < T.lines.length; a++) {
            if (job.cancel) throw new Error("cancelled");
            report(a / T.lines.length * .35, "Preparing the voice: line " + (a + 1) + " of " + T.lines.length);
            var ln = T.lines[a], ps = VO.phrases(ln.say), parts = [], d = 0;
            for (var p = 0; p < ps.length; p++) { var cl = await VO.clip(ps[p].text, true, 1); parts.push({ pcm: cl.pcm, rate: cl.rate, at: d }); d += cl.pcm.length / cl.rate + ps[p].gap; }
            var extra = Math.max(0, d + .3 - (ln.t1 - ln.t0));
            clips.push({ parts: parts, at: ln.t0 + acc + .05 }); holds.push({ at: ln.t1 - .4, len: extra }); acc += extra;
          }
          total = DUR + acc;
        }
        var content = function (te) {
          var ac2 = 0;
          for (var h = 0; h < holds.length; h++) { var hd = holds[h]; if (!hd.len) continue; var s0 = hd.at + ac2; if (te < s0) return te - ac2; if (te < s0 + hd.len) return hd.at; ac2 += hd.len; }
          return Math.min(DUR, te - ac2);
        };
        var frames = Math.ceil(total * FPS), base = track ? .1 : withAudio ? .35 : 0;
        coverEl.hidden = false; st.cc = true; narrow = false;
        SW = W; SH = H; barPx = Math.max(.07 * SH, (SH - SW / 2.39) / 2);
        GL.setCount(N); GL.resize(W, H, 1);
        var cv = el("canvas"); cv.width = W; cv.height = H;
        var cx = cv.getContext("2d"), blob, ext = "mp4";
        var shoot = function (te) { t = content(te); draw(); cx.drawImage(canvas, 0, 0, W, H); paintOverlay(cx, W, H); };
        if (canEncode) {
          var vcfg = null, cands = ["avc1.640028", "avc1.4d0028", "avc1.42e01f", "avc1.42001f"];
          for (var c = 0; c < cands.length && !vcfg; c++) {
            var cfg = { codec: cands[c], width: W, height: H, bitrate: H >= 1080 ? 5e6 : 2.5e6, framerate: FPS, avc: { format: "avc" } };
            try { if ((await root.VideoEncoder.isConfigSupported(cfg)).supported) vcfg = cfg; } catch (er) {}
          }
          if (!vcfg) throw new Error("this browser cannot encode H.264 video");
          var acfg = null, acodec = "aac";
          if (withAudio && root.AudioEncoder) {
            var aa = { codec: "mp4a.40.2", sampleRate: 48000, numberOfChannels: 1, bitrate: 128000 }, ob = { codec: "opus", sampleRate: 48000, numberOfChannels: 1, bitrate: 96000 };
            try { if ((await root.AudioEncoder.isConfigSupported(aa)).supported) acfg = aa; } catch (er) {}
            if (!acfg) { try { if ((await root.AudioEncoder.isConfigSupported(ob)).supported) { acfg = ob; acodec = "opus"; } } catch (er) {} }
          }
          var muxer = new Mux.Muxer({ target: new Mux.ArrayBufferTarget(), video: { codec: "avc", width: W, height: H, frameRate: FPS },
            audio: acfg ? { codec: acodec, numberOfChannels: 1, sampleRate: 48000 } : undefined, fastStart: "in-memory", firstTimestampBehavior: "offset" });
          var failed = null;
          var venc = new root.VideoEncoder({ output: function (ch, meta) { muxer.addVideoChunk(ch, meta); }, error: function (er) { failed = er; } });
          venc.configure(vcfg);
          var w0 = Date.now();
          for (var f = 0; f < frames; f++) {
            if (job.cancel) throw new Error("cancelled");
            if (failed) throw failed;
            shoot(f / FPS);
            var vf = new root.VideoFrame(cv, { timestamp: Math.round(f * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
            venc.encode(vf, { keyFrame: f % (FPS * 2) === 0 }); vf.close();
            while (venc.encodeQueueSize > 6) await new Promise(function (r) { root.setTimeout(r, 4); });
            if (f % 6 === 0) { var el3 = (Date.now() - w0) / 1000, left = f ? el3 / f * (frames - f) : 0; report(base + (1 - base) * .95 * f / frames, "Rendering: " + Math.round(f / FPS) + " of " + Math.round(total) + " s" + (f > 30 ? ", about " + Math.ceil(left) + " s left" : "")); await yieldUI(); }
          }
          await venc.flush(); venc.close();
          if (failed) throw failed;
          if (acfg) {
            report(.97, "Encoding the sound…");
            var SR = 48000, mix = new Float32Array(Math.ceil(total * SR));
            clips.forEach(function (c2) { c2.parts.forEach(function (pt) {
              var start = Math.floor((c2.at + pt.at) * SR), stepR = pt.rate / SR, n = Math.floor(pt.pcm.length / stepR);
              for (var j = 0; j < n; j++) { var sp = j * stepR, i0 = Math.floor(sp), frc = sp - i0, di = start + j; if (di < mix.length) mix[di] += pt.pcm[i0] * (1 - frc) + (pt.pcm[i0 + 1] || 0) * frc; }
            }); });
            var aerr = null, aenc = new root.AudioEncoder({ output: function (ch, meta) { muxer.addAudioChunk(ch, meta); }, error: function (er) { aerr = er; } });
            aenc.configure(acfg);
            for (var s1 = 0; s1 < mix.length; s1 += 4800) {
              var nfr = Math.min(4800, mix.length - s1);
              var ad = new root.AudioData({ format: "f32-planar", sampleRate: SR, numberOfFrames: nfr, numberOfChannels: 1, timestamp: Math.round(s1 * 1e6 / SR), data: mix.subarray(s1, s1 + nfr) });
              aenc.encode(ad); ad.close();
              if (aenc.encodeQueueSize > 20) await new Promise(function (r) { root.setTimeout(r, 2); });
            }
            await aenc.flush(); aenc.close();
            if (aerr) throw aerr;
          }
          muxer.finalize();
          blob = new root.Blob([muxer.target.buffer], { type: "video/mp4" });
        } else {
          blob = await recordRealtime(shoot, cv, total, FPS, clips, withAudio, job, report, H);
          ext = /mp4/.test(blob.type) ? "mp4" : "webm";
        }
        var url = root.URL.createObjectURL(blob), aEl = el("a", { href: url, download: slug() + "." + ext });
        container.appendChild(aEl); aEl.click(); aEl.parentNode.removeChild(aEl);
        root.setTimeout(function () { root.URL.revokeObjectURL(url); }, 120000);
        report(1, "");
        return "Saved " + slug() + "." + ext + " (" + (blob.size / 1048576).toFixed(1) + " MB, " + Math.round(total) + " s" + (withAudio ? ", with the narration" : ", silent with captions") + ").";
      } finally {
        exporting = null; t = keep.t; st.cc = keep.cc; narrow = keep.narrow; coverEl.hidden = true; coverEl.textContent = "";
        onResize(); kick();
      }
    }
    /* without WebCodecs: play it in real time into MediaRecorder */
    function recordRealtime(shoot, cv, total, FPS, clips, withAudio, job, report, H) {
      return new Promise(function (resolve, reject) {
        var stream = cv.captureStream(FPS), ac = null;
        if (withAudio) {
          var AC = root.AudioContext || root.webkitAudioContext; ac = new AC(); var dest = ac.createMediaStreamDestination();
          dest.stream.getAudioTracks().forEach(function (tr) { stream.addTrack(tr); });
          var at0 = ac.currentTime + .3;
          clips.forEach(function (c2) { c2.parts.forEach(function (pt) {
            var b = ac.createBuffer(1, pt.pcm.length, pt.rate); b.getChannelData(0).set(pt.pcm);
            var s = ac.createBufferSource(); s.buffer = b; s.connect(dest); s.start(at0 + c2.at + pt.at);
          }); });
        }
        var mime = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].filter(function (m) { return root.MediaRecorder.isTypeSupported(m); })[0] || "";
        var rec = new root.MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: H >= 1080 ? 8e6 : 5e6 } : {}), chunks = [];
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onstop = function () { if (ac) ac.close(); if (job.cancel) reject(new Error("cancelled")); else resolve(new root.Blob(chunks, { type: (mime || "video/webm").split(";")[0] })); };
        var start = root.performance.now() / 1000 + .3;
        rec.start(1000);
        (function step() {
          var et = Math.max(0, root.performance.now() / 1000 - start);
          if (job.cancel || et >= total || dead) { rec.stop(); return; }
          shoot(et);
          report(et / total, "Recording in real time: " + Math.round(et) + " of " + Math.round(total) + " s");
          root.setTimeout(step, 1000 / FPS);
        })();
      });
    }

    /* ---------- input ---------- */
    var offs = [];
    function on(target, type, fn, opts) { target.addEventListener(type, fn, opts); offs.push(function () { target.removeEventListener(type, fn, opts); }); }
    on(beginEl, "click", function () { begin(); });
    on(endedEl, "click", function () { play(); });
    on(stage, "click", function (e) { if (!started || exporting || beginEl.contains(e.target) || endedEl.contains(e.target)) return; toggle(); });
    on(player, "pointermove", wake);
    on(doc, "pointerdown", function (e) { if (!pop.hidden && !pop.contains(e.target) && !moreBtn.contains(e.target)) openPop(false); });
    on(doc, "keydown", function (e) {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || exporting) return;
      var tg = e.target, tag = tg && tg.tagName ? tg.tagName.toLowerCase() : "", k = e.key;
      if (tg && tg !== doc.body && tg !== doc.documentElement && !container.contains(tg)) return;
      if (tag === "select" || tag === "textarea" || tag === "input") return;
      wake();
      if (k === "Escape" && !pop.hidden) { openPop(false); moreBtn.focus(); }
      else if (k === " " || k === "k" || k === "K") { if (k === " " && tag === "button") return; e.preventDefault(); toggle(); }
      else if (k === "ArrowRight" || k === "ArrowLeft") { e.preventDefault(); jump(t + (k === "ArrowRight" ? 10 : -10)); }
      else if (k === "f" || k === "F") toggleFull();
      else if (k === "Escape" && player.classList.contains("is-full")) fill(false);
      else if (k === "c" || k === "C") { st.cc = !st.cc; changed(); }
      else if (k === "v" || k === "V") { if (!voiceBtn.disabled) setVoice(!st.voice); }
      else if (k === "m" || k === "M") { st.music = !st.music; score.setLevel(st.music ? 1 : 0); changed(); }
      else if (k === "<" || k === ",") setSpeed(SPEEDS[Math.max(0, SPEEDS.indexOf(st.speed) - 1)]);
      else if (k === ">" || k === ".") setSpeed(SPEEDS[Math.min(SPEEDS.length - 1, SPEEDS.indexOf(st.speed) + 1)]);
      else if (k === "Home") { e.preventDefault(); jump(0); }
      else if (/^[1-9]$/.test(k) && T.chapters[+k - 1]) playFrom(T.chapters[+k - 1].t0);
    });
    on(doc, "visibilitychange", function () { if (doc.hidden) { if (playing) pause(); else persist(); } else kick(); });
    on(root, "pagehide", function () { if (started) persist(); });
    on(doc, "fullscreenchange", function () { onResize(); ui(); wake(); });
    on(doc, "webkitfullscreenchange", function () { onResize(); ui(); wake(); });
    var ro = null;
    if (root.ResizeObserver) { ro = new root.ResizeObserver(function () { onResize(); }); ro.observe(stage); }
    else on(root, "resize", onResize);

    teardown = function () {
      dead = true;
      if (exporting) exporting.cancel = true;
      root.cancelAnimationFrame(raf); root.clearTimeout(aheadTimer); root.clearTimeout(idleTimer);
      offs.forEach(function (f) { f(); }); offs = [];
      if (ro) ro.disconnect();
      if (TR) TR.dispose();
      VO.dispose(); score.dispose(); GL.dispose();
      targets = {};
    };

    if (st.done && t >= DUR - .05) { ended = true; beginEl.hidden = true; endedEl.hidden = false; }
    if (FREEZE) beginEl.hidden = true;
    VO.speed = st.speed;
    onResize(); ui(); kick();
  }

  NthView.build = function (container, data) {
    if (!container || typeof container.appendChild !== "function") {
      throw new TypeError("NthView.build: container must be a DOM element");
    }
    if (teardown) { var td = teardown; teardown = null; td(); }
    container.innerHTML = "";
    container.classList.add("nthview", "nthview-film");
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
    var missing = (NthView.libs || []).filter(function (l) { return l.kind === "script" && !l.lazy && !root[l.global]; });
    if (missing.length) {
      var errs = missing.map(function (l) { return { path: "$", message: l.name + " did not load from " + l.src + ". This file needs internet access the first time it opens." }; });
      renderErrorPanel(container, { errors: errs });
      return { valid: false, errors: errs, warnings: result.warnings };
    }
    render(container, data);
    return result;
  };

  NthView.libs = [
    { kind: "script", src: "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js", global: "THREE", name: "three.js r128" },
    { kind: "style", href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@300;400;500&display=swap", name: "Google Fonts (IBM Plex Sans, Instrument Serif, JetBrains Mono)" },
    /* on demand only (AGENTS.md §5.4 rules 7-11): the MP4 muxer when the learner exports, the neural voice when they pick it */
    { kind: "script", lazy: true, src: "https://cdn.jsdelivr.net/npm/mp4-muxer@5.2.2/build/mp4-muxer.js", global: "Mp4Muxer", name: "mp4-muxer 5.2.2" },
    { kind: "module", src: "https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js", name: "kokoro-js 1.2.1 (Kokoro-82M, q8)",
      weights: "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX", size: "about 98 MB (q8, WASM)" }
  ];
})(typeof globalThis !== "undefined" ? globalThis : window);
