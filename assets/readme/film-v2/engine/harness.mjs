/**
 * harness.mjs — static server + headless Chrome + CDP, in one place.
 * サーバ・Chrome・CDP をまとめた共通部品。
 *
 * Native ESM needs an http origin, so the module graph is served from
 * assets/readme. Chrome is driven over the DevTools Protocol with Node's own
 * WebSocket — no Puppeteer, no npm.
 *
 * The important detail is `seek()`: it waits two animation frames after
 * writing styles, because Chrome composites asynchronously. Screenshot without
 * that wait and every frame is one behind, which reads as judder.
 * （合成を待ってから撮る。ここが滑らかさの分かれ目）
 */

import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import {
  createReadStream,
  existsSync,
  mkdtempSync,
  rmSync,
  statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** film-v2/engine — where this file lives. */
export const ENGINE = dirname(fileURLToPath(import.meta.url));
/** film-v2 — where output/ and the scripts live. */
export const HERE = resolve(ENGINE, "..");
/** assets/readme — the server root, so ../portrait-lg.jpg resolves. */
export const ROOT = resolve(HERE, "..");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve: res, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(msg.error.message)) : res(msg.result);
      }
    });
  }

  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((res, rej) => {
      // A dead target would otherwise leave this promise pending forever and
      // stall the whole render with no error to report.
      // （応答のない接続で永久に待たない）
      const timer = setTimeout(() => rej(new Error(`CDP connect timeout: ${url}`)), 30000);
      ws.addEventListener("open", () => {
        clearTimeout(timer);
        res();
      }, { once: true });
      ws.addEventListener("error", (e) => {
        clearTimeout(timer);
        rej(e);
      }, { once: true });
    });
    return new CDP(ws);
  }

  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((res, rej) => {
      this.pending.set(id, { resolve: res, reject: rej });
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          rej(new Error(`CDP timeout: ${method}`));
        }
      }, 120000);
    });
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const defaultChrome = () =>
  join(
    process.env.USERPROFILE || process.env.HOME || "",
    "AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe",
  );

/**
 * Boot the whole rig and open the film.
 * @returns {Promise<{duration:number, seek:Function, jpeg:Function, png:Function,
 *                    errors:string[], close:Function}>}
 */
export async function openFilm(opt = {}) {
  const port = opt.port ?? 9361;
  const scale = opt.scale ?? 1;
  const chromePath = opt.chrome ?? defaultChrome();
  const pagePath = opt.page ?? "/film-v2/film.html?render=1";

  if (!existsSync(chromePath)) {
    throw new Error(`chrome not found: ${chromePath}\npass --chrome <path>`);
  }

  const server = createServer((req, res) => {
    const url = decodeURIComponent((req.url || "/").split("?")[0]);
    // Chrome asks for a favicon on every navigation; answer it so the page
    // error list only carries real problems.
    if (url === "/favicon.ico") {
      res.writeHead(204);
      res.end();
      return;
    }
    const rel = normalize(url).replace(/^([/\\])+/, "");
    const file = resolve(ROOT, rel);
    if (!file.startsWith(ROOT) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404, { "content-type": "text/plain" });
      res.end("not found: " + rel);
      return;
    }
    res.writeHead(200, {
      "content-type": MIME[extname(file).toLowerCase()] || "application/octet-stream",
      "cache-control": "no-store",
    });
    createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(port, "127.0.0.1", r));

  const profile = mkdtempSync(join(tmpdir(), "ningx-film-"));
  const chrome = spawn(
    chromePath,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-extensions",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--force-device-scale-factor=1",
      "--window-size=1920,1080",
      "--font-render-hinting=none",
      "--disable-lcd-text",
      `--user-data-dir=${profile}`,
      `--remote-debugging-port=${port + 1}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    // `child.kill()` only terminates the browser process. Chromium's renderer,
    // GPU and utility children survive it on Windows, so a run that restarts the
    // browser accumulates orphaned trees until the machine is out of memory.
    // taskkill /T takes the whole tree. （子プロセスごと確実に終了させる）
    if (process.platform === "win32" && chrome.pid) {
      try {
        spawnSync("taskkill", ["/PID", String(chrome.pid), "/T", "/F"], { stdio: "ignore" });
      } catch {
        /* gone */
      }
    } else {
      try {
        chrome.kill("SIGKILL");
      } catch {
        /* gone */
      }
    }
    try {
      server.close();
    } catch {
      /* gone */
    }
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {
      /* locked, harmless */
    }
  };

  // ── wait for the debugger ──
  let target = null;
  for (let i = 0; i < 120 && !target; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port + 1}/json/list`)).json();
      target = list.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
    } catch {
      /* not up yet */
    }
    if (!target) await sleep(250);
  }
  if (!target) {
    close();
    throw new Error("chrome never opened a debugging port");
  }

  const cdp = await CDP.connect(target.webSocketDebuggerUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Log.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1920,
    height: 1080,
    deviceScaleFactor: scale,
    mobile: false,
  });

  const errors = [];
  cdp.ws.addEventListener("message", (ev) => {
    const m = JSON.parse(ev.data);
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error") {
      errors.push(m.params.entry.text);
    }
    if (m.method === "Runtime.exceptionThrown") {
      errors.push(m.params.exceptionDetails.text || "exception");
    }
  });

  await cdp.send("Page.navigate", { url: `http://127.0.0.1:${port}${pagePath}` });

  let duration = 0;
  for (let i = 0; i < 150; i++) {
    await sleep(200);
    const r = await cdp.send("Runtime.evaluate", {
      expression:
        "({ ready: !!window.__ready, err: window.__error || null, dur: window.__DUR || 0, stack: window.__stack || '' })",
      returnByValue: true,
    });
    const v = r.result.value || {};
    if (v.err && !opt.soft) {
      close();
      throw new Error("page error: " + v.err + (v.stack ? "\n" + v.stack : ""));
    }
    if (v.ready && v.dur) {
      duration = v.dur;
      break;
    }
  }
  if (!duration && !opt.soft) {
    close();
    throw new Error("film never became ready" + (errors.length ? "\n" + errors.join("\n") : ""));
  }

  await sleep(700); // one settled paint

  return {
    duration,
    scale,
    errors,
    close,

    /** Seek and wait for a composited paint. */
    async seek(t) {
      await cdp.send("Runtime.evaluate", {
        expression: `(async () => {
          window.seek(${Number(t).toFixed(4)});
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          return true;
        })()`,
        awaitPromise: true,
        returnByValue: true,
      });
    },

    async jpeg(quality = 96) {
      const s = await cdp.send("Page.captureScreenshot", {
        format: "jpeg",
        quality,
        fromSurface: true,
        captureBeyondViewport: false,
      });
      return Buffer.from(s.data, "base64");
    },

    async png() {
      const s = await cdp.send("Page.captureScreenshot", {
        format: "png",
        fromSurface: true,
        captureBeyondViewport: false,
      });
      return Buffer.from(s.data, "base64");
    },

    /** Evaluate in the page and return the value. */
    async eval(expression) {
      const r = await cdp.send("Runtime.evaluate", {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      return r.result.value;
    },
  };
}
