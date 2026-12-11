// Сборка для раздачи: два HTML, которые открываются двойным щелчком.
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import { syncOffline } from "./sync-offline.mjs";

const OUT_DIR = "dist-offline";
const TOKENS_CSS = "docs/design/tokens.css";
const FONTS_CSS = "src/styles/fonts.css";

const PAGES = [
  { html: "index.html", entry: "src/main.js", css: "src/styles/main.css" },
  { html: "menu.html", entry: "src/menu-main.js", css: "src/styles/menu.css" },
  { html: "editor.html", entry: "src/editor-main.js", css: "src/styles/editor.css" }
];

function inlineFonts(css) {
  return css.replace(/url\((["']?)([^"')]+\.woff2)\1\)/g, (match, quote, file) => {
    const fontPath = path.resolve(path.dirname(FONTS_CSS), file);
    const data = fs.readFileSync(fontPath).toString("base64");

    return `url(data:font/woff2;base64,${data})`;
  });
}

async function bundle(entry) {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    format: "iife",
    target: ["es2020"],
    minify: true,
    legalComments: "none",
    charset: "utf8",
    outdir: OUT_DIR,
    write: false,
    plugins: [
      {
        name: "skip-css",
        setup(build) {
          build.onResolve({ filter: /\.css$/ }, args => ({
            path: args.path,
            namespace: "skip-css"
          }));
          build.onLoad(
            { filter: /.*/, namespace: "skip-css" },
            () => ({ contents: "", loader: "js" })
          );
        }
      }
    ]
  });

  return result.outputFiles.find(file => file.path.endsWith(".js")).text;
}

async function main() {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const tokens = fs.readFileSync(TOKENS_CSS, "utf8");
  const fonts = inlineFonts(fs.readFileSync(FONTS_CSS, "utf8"));
  const report = [];

  for (const page of PAGES) {
    let script = await bundle(page.entry);
    script = script.replace(/<\/script/gi, "<\\/script");

    const css = fs
      .readFileSync(page.css, "utf8")
      .replace(/@import\s+["'][^"']*tokens\.css["'];?\s*/g, "")
      .replace(/@import\s+["'][^"']*fonts\.css["'];?\s*/g, "");

    let html = fs.readFileSync(page.html, "utf8");
    const before = html;

    // Замена функцией, а не строкой: в бандле встречаются `$&`, `$'` и другие
    // последовательности, которые String.replace принял бы за шаблон подстановки.
    html = html.replace(
      /<script type="module" src="[^"]+"><\/script>/,
      () => `<script>\n${script}\n</script>`
    );

    if (html === before) {
      throw new Error(`Не нашёл точку входа в ${page.html}.`);
    }

    if (html.includes('<script type="module"')) {
      throw new Error(`В ${page.html} остался внешний module-скрипт.`);
    }

    if ((html.match(/<script/gi) || []).length !== 1) {
      throw new Error(`В ${page.html} должен остаться ровно один скрипт.`);
    }

    html = html.replace(
      "</head>",
      () => `  <style>\n${tokens}\n${fonts}\n${css}\n</style>\n</head>`
    );

    fs.writeFileSync(path.join(OUT_DIR, page.html), html, "utf8");
    report.push(`${page.html} — ${Math.round(html.length / 1024)} КБ`);
  }

  fs.writeFileSync(
    path.join(OUT_DIR, "README.txt"),
    [
      "Комнаты",
      "",
      "1. Распакуй папку целиком.",
      "2. Открой menu.html двойным щелчком.",
      "3. Стрелки или WASD — шаг, R — заново.",
      "4. editor.html — редактор комнат.",
      ""
    ].join("\r\n"),
    "utf8"
  );

  console.log(`Готово: ${OUT_DIR}`);
  console.log(report.join("\n"));
  syncOffline(OUT_DIR);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
