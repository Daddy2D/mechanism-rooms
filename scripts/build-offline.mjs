// Сборка для раздачи: один HTML, который открывается двойным щелчком.
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const OUT_DIR = "dist-offline";
const TOKENS_CSS = "docs/design/tokens.css";
const FONTS_CSS = "src/styles/fonts.css";
const PAGE_CSS = "src/styles/main.css";

function inlineFonts(css) {
  return css.replace(/url\((["']?)([^"')]+\.woff2)\1\)/g, (match, quote, file) => {
    const fontPath = path.resolve(path.dirname(FONTS_CSS), file);
    const data = fs.readFileSync(fontPath).toString("base64");

    return `url(data:font/woff2;base64,${data})`;
  });
}

async function bundle() {
  const result = await build({
    entryPoints: ["src/main.js"],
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

  let script = await bundle();
  script = script.replace(/<\/script/gi, "<\\/script");

  const tokens = fs.readFileSync(TOKENS_CSS, "utf8");
  const fonts = inlineFonts(fs.readFileSync(FONTS_CSS, "utf8"));
  const css = fs
    .readFileSync(PAGE_CSS, "utf8")
    .replace(/@import\s+["'][^"']*tokens\.css["'];?\s*/g, "")
    .replace(/@import\s+["'][^"']*fonts\.css["'];?\s*/g, "");

  let html = fs.readFileSync("index.html", "utf8");
  const before = html;

  html = html.replace(
    /<script type="module" src="[^"]+"><\/script>/,
    `<script>\n${script}\n</script>`
  );

  if (html === before) {
    throw new Error("Не нашёл точку входа в index.html.");
  }

  html = html.replace(
    "</head>",
    `  <style>\n${tokens}\n${fonts}\n${css}\n</style>\n</head>`
  );

  if (!html.includes('id="roomCanvas"')) {
    throw new Error("В index.html пропала комната.");
  }

  fs.writeFileSync(path.join(OUT_DIR, "index.html"), html, "utf8");
  fs.writeFileSync(
    path.join(OUT_DIR, "README.txt"),
    [
      "Комнаты",
      "",
      "1. Распакуй папку целиком.",
      "2. Открой index.html двойным щелчком.",
      "3. Стрелки или WASD — шаг, R — заново.",
      ""
    ].join("\r\n"),
    "utf8"
  );

  console.log(`Готово: ${OUT_DIR}`);
  console.log(`index.html — ${Math.round(html.length / 1024)} КБ`);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
