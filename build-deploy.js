/**
 * MUC-COMPUTER-STUDENT Production Build & Deploy Pipeline (esbuild Minify + Mangle + Strip Console + Addon Bundling)
 * - Keeps your VS Code source files (js/, assets/, index.html, sw.js) 100% clean & editable!
 * - Builds obfuscated/minified production bundle into %TEMP%\muc-student-dist and deploys to Cloudflare Pages.
 * Usage: node build-deploy.js
 */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { execSync } = require("child_process");

const ROOT = __dirname;
const DIST = path.join(os.tmpdir(), "muc-student-dist");
const API_NODE_MODULES = "C:\\Users\\AM\\Desktop\\MUC-COMPUTER\\api\\node_modules";

// Secondary add-on scripts safely bundled into 1 single minified file (js/addons.min.js) inside dist/ ONLY
const ADDON_SCRIPTS = [
  "./js/csai-console-shield.js",
  "./js/csai-file-viewer.js",
  "./js/csai-footer-legal.js",
  "./js/csai-app-experience.js",
  "./js/csai-native-polish.js",
  "./js/csai-offline-batch.js",
  "./js/csai-app-ux.js",
  "./js/csai-storage-manager.js",
  "./js/csai-push-client.js",
  "./js/csai-swipe-nav.js",
  "./js/csai-force-updater.js"
];

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, ent.name);
    const d = path.join(dst, ent.name);
    if (ent.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function loadEsbuild() {
  try { return require("esbuild"); } catch {}
  try { return require(path.join(API_NODE_MODULES, "esbuild")); } catch {}
  console.log("Installing esbuild in MUC-COMPUTER/api (one-time fast setup)...");
  execSync("npm install --no-save esbuild", { cwd: path.dirname(API_NODE_MODULES), stdio: "inherit" });
  return require(path.join(API_NODE_MODULES, "esbuild"));
}

async function main() {
  const esbuild = loadEsbuild();
  if (fs.existsSync(DIST)) fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  for (const ent of fs.readdirSync(ROOT, { withFileTypes: true })) {
    if (!ent.isFile()) continue;
    if ([".gitignore", "README.md", "build-deploy.js"].includes(ent.name) || /^(upgrade_|fix_)/i.test(ent.name)) continue;
    fs.copyFileSync(path.join(ROOT, ent.name), path.join(DIST, ent.name));
  }
  for (const dir of ["assets", "js", "functions"]) {
    if (fs.existsSync(path.join(ROOT, dir))) copyDir(path.join(ROOT, dir), path.join(DIST, dir));
  }

  // 1) Bundle all 8 secondary add-on scripts into 1 compact minified file: dist/js/addons.min.js
  const existingAddons = ADDON_SCRIPTS.filter((rel) => fs.existsSync(path.join(DIST, rel)));
  if (existingAddons.length > 0) {
    // Concatenate cleanly preserving execution order & IIFE isolation, then minify+mangle+strip console!
    const combined = existingAddons
      .map((rel) => fs.readFileSync(path.join(DIST, rel), "utf8").replace(/^\uFEFF/, ""))
      .join("\n;\n");
    const out = await esbuild.transform(combined, {
      loader: "js",
      minify: true,
      legalComments: "none",
      drop: ["console", "debugger"],
      target: ["es2020"]
    });
    fs.writeFileSync(path.join(DIST, "js", "addons.min.js"), out.code, "utf8");

    for (const rel of existingAddons) {
      const p = path.join(DIST, rel);
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }

    // Rewrite dist/index.html to load ./js/addons.min.js
    let html = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
    for (const rel of existingAddons) {
      const name = path.basename(rel).replace(".", "\\.");
      html = html.replace(new RegExp(`\\s*<script[^>]+src=["']\\.?\\/?(?:js\\/)?${name}[^"']*["'][^>]*><\\/script>`, "gi"), "");
    }
    const BUILD_STAMP = Date.now().toString(36);
    html = html.replace("</body>", `  <script src="./js/addons.min.js?v=${BUILD_STAMP}"></script>\n</body>`);
    html = html.replace(/\.\/js\/csai-student-hub\.js(?:\?v=[^"']+)?/g, `./js/csai-student-hub.js?v=${BUILD_STAMP}`);
    html = html.replace(/\.\/assets\/css\/styles\.css(?:\?v=[^"']+)?/g, `./assets/css/styles.css?v=${BUILD_STAMP}`);
    fs.writeFileSync(path.join(DIST, "index.html"), html, "utf8");

    // Rewrite dist/sw.js so offline cache list matches dist/js/addons.min.js (100% offline safe!)
    let sw = fs.readFileSync(path.join(DIST, "sw.js"), "utf8");
    for (const rel of existingAddons) {
      const name = path.basename(rel).replace(".", "\\.");
      sw = sw.replace(new RegExp(`\\s*["']\\.?\\/?(?:js\\/)?${name}["'],?`, "gi"), "");
    }
    sw = sw.replace('"./js/csai-student-hub.js",', '"./js/csai-student-hub.js",\n  "./js/addons.min.js",');
    fs.writeFileSync(path.join(DIST, "sw.js"), sw, "utf8");
    console.log(`OK: Bundled ${existingAddons.length} secondary add-ons -> dist/js/addons.min.js`);
  }

  // 2) Minify + Mangle + Strip Console on remaining JS files (csai-student-hub.js, config.js, sw.js)
  const jsFiles = fs.readdirSync(path.join(DIST, "js"))
    .filter((f) => f.endsWith(".js") && f !== "addons.min.js")
    .map((f) => path.join(DIST, "js", f));
  jsFiles.push(path.join(DIST, "sw.js"));

  for (const jf of jsFiles) {
    const out = await esbuild.transform(fs.readFileSync(jf, "utf8").replace(/^\uFEFF/, ""), {
      loader: "js",
      minify: true,
      legalComments: "none",
      drop: ["console", "debugger"],
      target: ["es2020"]
    });
    fs.writeFileSync(jf, out.code, "utf8");
  }

  // 3) Minify CSS in dist/assets/css/
  const cssDir = path.join(DIST, "assets", "css");
  if (fs.existsSync(cssDir)) {
    for (const cf of fs.readdirSync(cssDir).filter((f) => f.endsWith(".css"))) {
      const full = path.join(cssDir, cf);
      const out = await esbuild.transform(fs.readFileSync(full, "utf8"), { loader: "css", minify: true, legalComments: "none" });
      fs.writeFileSync(full, out.code, "utf8");
    }
  }

  console.log(`OK: Minified & stripped console from ${jsFiles.length} JS files + CSS in dist/`);
  console.log("Deploying dist/ to Cloudflare Pages (muc-csai-student)...");
  execSync(`node "${path.join(API_NODE_MODULES, "wrangler", "bin", "wrangler.js")}" pages deploy "${DIST}" --project-name=muc-csai-student --branch=main`, {
    cwd: ROOT,
    stdio: "inherit"
  });
}

main().catch((e) => { console.error("BUILD FAILED:", e); process.exit(1); });
