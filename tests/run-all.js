// Runs every browser test against a fresh build of the web app.
//   npm test            (all suites)
//   npm test -- stars   (just the suites named)
// Needs Playwright with Chromium (pre-installed in Claude Code cloud sessions;
// elsewhere: npm i -D playwright && npx playwright install chromium).
const { execFileSync, spawn } = require("child_process");
const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const WWW = path.join(ROOT, "www");
const PORT = 8765; // the suites expect http://localhost:8765/
const ALL = ["full", "accounts", "practice", "fromhere", "dotd", "gktest", "stars", "stats", "swipe", "offline", "replay", "statusline", "update"];

execFileSync(process.execPath, [path.join(ROOT, "scripts/build-www.js")], { stdio: "ignore" });

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".png": "image/png", ".svg": "image/svg+xml" };
const server = http.createServer((req, res) => {
  let file = path.join(WWW, decodeURIComponent(req.url.split("?")[0]));
  if (!file.startsWith(WWW)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
  if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

// Suites run one at a time without blocking, so this server can keep answering them.
function run(name, cwd) {
  return new Promise((resolve) => {
    const c = spawn(process.execPath, [path.join(__dirname, name + ".js")], { cwd });
    let out = "";
    c.stdout.on("data", (d) => (out += d));
    c.stderr.on("data", (d) => (out += d));
    const t = setTimeout(() => c.kill(), 600000);
    c.on("close", (status) => { clearTimeout(t); resolve({ status, out }); });
  });
}

server.listen(PORT, async () => {
  // Suites save screenshots and downloads in their working folder: use a temp one.
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "touchtime-tests-"));
  fs.mkdirSync(path.join(work, "new"));
  const names = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
  let failed = 0;
  for (const name of names) {
    const r = await run(name, work);
    const out = r.out;
    const ok = r.status === 0 && /ALL PASSED\s*$/.test(out.trim());
    if (!ok) failed++;
    console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : "\n" + out.split("\n").filter((l) => /FAIL|Error|error/.test(l)).slice(0, 8).join("\n")));
  }
  console.log(failed ? `\n${failed} suite(s) failed` : `\nAll ${names.length} suites passed`);
  server.close();
  fs.rmSync(work, { recursive: true, force: true });
  process.exit(failed ? 1 : 0);
});
