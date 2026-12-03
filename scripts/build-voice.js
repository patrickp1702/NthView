#!/usr/bin/env node
/* NthView — narration voice for a standalone output (AGENTS.md §6.1).
 *
 * Speaks every string a view's validate.narration(data) returns with Kokoro-82M (voice af_heart),
 * on this machine, when the file is built: scripts/build-html.js --voice calls voiceBlock() and puts
 * the result in the page as <script type="application/json" id="nthview-voice">, so the page
 * carries its own voice and plays it offline.
 *
 * Recipe: Kokoro at its own speed (playback speed is the page's business), q8 on the CPU; the
 * silence at both ends of a clip trimmed; ONE gain for the whole set, to -16 LUFS integrated with
 * the true peak under -1.5 dB, so lines keep their level against each other; MP3 through ffmpeg,
 * written into the page as hexadecimal (base64 can spell any word by chance, which trips text scanners).
 * Raw speech is cached by sha1(voice + "\n" + words) in $NTHVIEW_VOICE_CACHE (default
 * <voice home>/voice-cache), so a rebuild speaks only what changed.
 *
 * Nothing is installed in this repository. Kokoro lives in $NTHVIEW_VOICE_HOME (default
 * ~/.cache/nthview-voice); when it is missing, kokoro-js@1.2.1 is installed there from
 * registry.npmjs.org, and the tool says so. The model, about 90 MB, comes from huggingface.co on
 * the first run. ffmpeg must be on the PATH (or in $FFMPEG).
 *
 * As a module: require("./build-voice.js").voiceBlock(texts) resolves { block, clips, fresh, lufs, peak, bytes }.
 */
"use strict";
var fs = require("fs");
var os = require("os");
var path = require("path");
var crypto = require("crypto");
var cp = require("child_process");
var url = require("url");
var Module = require("module");

var VOICE = "af_heart", MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX", KOKORO = "kokoro-js@1.2.1", SR = 24000;
var TARGET = -16, PEAK = -1.5, EDGE = Math.pow(10, -45 / 20), KEEP = Math.round(SR * .04);

function home() { return process.env.NTHVIEW_VOICE_HOME || path.join(os.homedir(), ".cache", "nthview-voice"); }
function ffmpeg(args, input) {
  var r = cp.spawnSync(process.env.FFMPEG || "ffmpeg", ["-hide_banner"].concat(args), { input: input, maxBuffer: 256 << 20 });
  if (r.error) throw new Error("ffmpeg did not run (" + r.error.message + "); install it or set $FFMPEG");
  return r;
}
function keyOf(text) { return crypto.createHash("sha1").update(VOICE + "\n" + text).digest("hex"); }

var tts = null;
async function kokoro() {
  if (tts) return tts;
  var dir = home(), entry = null;
  function find() { try { return Module.createRequire(path.join(dir, "package.json")).resolve("kokoro-js"); } catch (e) { return null; } }
  entry = find();
  if (!entry) {
    console.error("voice: installing " + KOKORO + " into " + dir + " (once; nothing is added to this repository)");
    fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(path.join(dir, "package.json"))) fs.writeFileSync(path.join(dir, "package.json"), '{ "private": true }\n');
    var r = cp.spawnSync("npm", ["install", "--prefix", dir, "--registry=https://registry.npmjs.org/", "--no-audit", "--no-fund", KOKORO], { stdio: ["ignore", 2, 2] });
    entry = r.status === 0 ? find() : null;
    if (!entry) throw new Error("could not install " + KOKORO + " into " + dir + "; install it there by hand or point $NTHVIEW_VOICE_HOME at a folder that has it");
  }
  var mod = await import(url.pathToFileURL(entry).href);
  tts = await mod.KokoroTTS.from_pretrained(MODEL, { dtype: "q8", device: "cpu" });
  return tts;
}

/* raw Kokoro speech for TEXT as 24 kHz mono float PCM, from the cache or freshly spoken */
async function speak(text, stats) {
  var dir = process.env.NTHVIEW_VOICE_CACHE || path.join(home(), "voice-cache"), file = path.join(dir, keyOf(text) + ".f32");
  if (fs.existsSync(file)) { var b = fs.readFileSync(file); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }
  var audio = await (await kokoro()).generate(text, { voice: VOICE });
  if (audio.sampling_rate !== SR) throw new Error("unexpected sample rate " + audio.sampling_rate);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, Buffer.from(audio.audio.buffer, audio.audio.byteOffset, audio.audio.length * 4));
  stats.fresh++;
  return audio.audio;
}
function trim(f32) {
  var a = 0, b = f32.length - 1;
  while (a < b && Math.abs(f32[a]) < EDGE) a++;
  while (b > a && Math.abs(f32[b]) < EDGE) b--;
  return f32.subarray(Math.max(0, a - KEEP), Math.min(f32.length, b + 1 + KEEP));
}
function s16(list, gapSeconds) {
  var gap = Math.round(SR * (gapSeconds || 0)), n = 0;
  list.forEach(function (c) { n += c.length + gap; });
  var out = Buffer.alloc(n * 2), o = 0;
  list.forEach(function (c) { for (var i = 0; i < c.length; i++) { out.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(c[i] * 32767))), o); o += 2; } o += gap * 2; });
  return out;
}
/* EBU R128 integrated loudness and true peak of what ffmpeg reads from INPUT */
function measure(inArgs, input) {
  var r = ffmpeg(inArgs.concat(["-af", "loudnorm=I=" + TARGET + ":TP=" + PEAK + ":LRA=11:print_format=json", "-f", "null", "-"]), input), log = String(r.stderr);
  var m = JSON.parse(log.slice(log.lastIndexOf("{"), log.lastIndexOf("}") + 1));
  return { lufs: parseFloat(m.input_i), peak: parseFloat(m.input_tp) };
}
var RAW = ["-f", "s16le", "-ar", String(SR), "-ac", "1", "-i", "pipe:0"];

async function voiceBlock(texts) {
  if (!Array.isArray(texts) || !texts.length || texts.some(function (t) { return typeof t !== "string" || !t.trim(); })) throw new Error("narration must be a non-empty list of non-empty strings");
  var stats = { fresh: 0 }, pcm = [];
  for (var i = 0; i < texts.length; i++) { pcm.push(trim(await speak(texts[i], stats))); if (stats.fresh) process.stderr.write("."); }
  if (stats.fresh) process.stderr.write("\n");
  /* one gain for every clip; a limiter only if that gain would push the peak over the ceiling */
  var before = measure(RAW, s16(pcm, .4)), gain = TARGET - before.lufs, ceiling = PEAK - .5, mp3 = [], after = null;
  for (var round = 0; round < 4; round++) {
    var chain = "volume=" + gain.toFixed(2) + "dB" + (before.peak + gain > ceiling ? ",aresample=96000,alimiter=limit=" + Math.pow(10, ceiling / 20).toFixed(4) + ":attack=1:release=40:level=disabled,aresample=" + SR : "");
    mp3 = pcm.map(function (c) {
      var r = ffmpeg(["-loglevel", "error"].concat(RAW, ["-af", chain, "-ar", String(SR), "-b:a", "32k", "-f", "mp3", "pipe:1"]), s16([c]));
      if (r.status !== 0) throw new Error("ffmpeg failed: " + String(r.stderr).trim());
      return r.stdout;
    });
    /* measure what the page will really play: the encoded clips, decoded again */
    var dec = mp3.map(function (m) { var r = ffmpeg(["-loglevel", "error", "-f", "mp3", "-i", "pipe:0", "-f", "s16le", "-ar", String(SR), "-ac", "1", "pipe:1"], m); return new Int16Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + (r.stdout.length & ~1))); });
    var n = 0, gapN = Math.round(SR * .4); dec.forEach(function (d) { n += d.length + gapN; });
    var joined = Buffer.alloc(n * 2), o = 0; dec.forEach(function (d) { Buffer.from(d.buffer, d.byteOffset, d.length * 2).copy(joined, o); o += (d.length + gapN) * 2; });
    after = measure(RAW, joined);
    if (after.peak <= PEAK && Math.abs(after.lufs - TARGET) <= .5) break;
    if (after.peak > PEAK) ceiling -= after.peak - PEAK + .3;
    gain += TARGET - after.lufs;
  }
  var bytes = 0;
  var rows = texts.map(function (t, k) {
    bytes += mp3[k].length;
    return JSON.stringify({ key: keyOf(t), text: t, seconds: Math.round(pcm[k].length / SR * 1000) / 1000, mp3: mp3[k].toString("hex") }).replace(/</g, "\\u003c");
  });
  var head = JSON.stringify({ voice: VOICE, model: MODEL, format: "mp3 as hexadecimal", lufs: after.lufs, peak: after.peak }).replace(/</g, "\\u003c");
  var block = '  <script type="application/json" id="nthview-voice">\n' + head.slice(0, -1) + ',"clips":[\n' + rows.join(",\n") + "\n]}\n  </script>";
  return { block: block, clips: rows.length, fresh: stats.fresh, lufs: after.lufs, peak: after.peak, bytes: bytes, seconds: pcm.reduce(function (s, c) { return s + c.length / SR; }, 0) };
}

module.exports = { voiceBlock: voiceBlock, keyOf: keyOf, VOICE: VOICE, MODEL: MODEL };
