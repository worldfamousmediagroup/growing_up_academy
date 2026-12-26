/**
 * Lays out finished book pages from the manuscript and the painted art. Text
 * and titles stay live text over or under the art (never painted in), so
 * wording can change without a new picture.
 *   node scripts/books/layout.mjs <book-slug> <art-dir> <out-dir> cover 4 15 29
 * Art files are cover.png and page-NN.png. Output is one PNG a page, at the
 * 8.5 x 8.5 inch trim size.
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [slug, artDir, outDir, ...wanted] = process.argv.slice(2);
const BOOKS = { "the-first-class": { title: "The First Class", number: "Book One" } };
const book = BOOKS[slug];
if (!book || wanted.length === 0) throw new Error("usage: layout.mjs <book-slug> <art-dir> <out-dir> cover|<page>...");

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** Straight quotes to printed (curly) quotes. */
const curl = (s) => s.replace(/(^|[\s(])"/g, "$1\u201c").replace(/"/g, "\u201d").replace(/(^|[\s(\u201c])'/g, "$1\u2018").replace(/'/g, "\u2019");
/** Page number -> { title, paragraphs, shows } with the speaker marks removed. */
export function readManuscript(file) {
  const pages = {};
  for (const chunk of readFileSync(file, "utf8").split(/^== /m).slice(1)) {
    const [head, ...rest] = chunk.split("\n");
    const [number, title, kind] = head.split(" | ");
    const body = rest.join("\n");
    const at = body.search(/^SHOWS \| /m);
    pages[Number(number)] = {
      title, kind,
      paragraphs: body.slice(0, at).replace(/\{[a-z-]+\}(?=")/g, "").trim().split(/\n\n+/),
      shows: body.slice(at).split("\n")[0].replace("SHOWS | ", ""),
    };
  }
  return pages;
}

const url = (p) => pathToFileURL(resolve(p)).href;
const font = (n) => url(`node_modules/@fontsource-variable/${n}/files/${n}-latin-wght-normal.woff2`);
const CSS = `
@font-face{font-family:Fredoka;src:url(${font("fredoka")});font-weight:300 700}
@font-face{font-family:Nunito;src:url(${font("nunito")});font-weight:200 1000}
*{box-sizing:border-box;margin:0}
body{width:816px;height:816px;font-family:Nunito;color:#102D80;background:#FFFDF6;overflow:hidden}
.page{height:816px;display:grid;grid-template-rows:minmax(0,1fr) auto}
.art{position:relative;overflow:hidden}
.art img{width:100%;height:100%;object-fit:cover;display:block}
.art svg{position:absolute;left:0;right:0;bottom:-1px;width:100%;height:34px}
.text{padding:4px 80px 34px;font-size:18px;font-weight:600;line-height:1.38;position:relative}
.text p+p{margin-top:7px}
.text .boom{font:700 34px/1 Fredoka;color:#E0453A;letter-spacing:2px;margin:9px 0 10px}
.num{position:absolute;right:30px;bottom:22px;width:38px;height:38px;border-radius:50%;background:#FFD629;font:600 17px/38px Fredoka;text-align:center}
.cover{position:relative;height:816px}
.cover>img.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.cover .series{position:absolute;top:30px;width:100%;text-align:center;font:600 25px Fredoka;letter-spacing:.5px;color:#102D80}
.cover h1{position:absolute;top:58px;width:100%;text-align:center;font:700 104px/1 Fredoka;color:#fff;-webkit-text-stroke:14px #102D80;paint-order:stroke fill;filter:drop-shadow(0 6px 0 #0b1f5a55)}
.cover .sub{position:absolute;top:174px;width:100%;text-align:center}
.cover .sub span{display:inline-block;background:#FFD629;color:#102D80;border-radius:99px;padding:7px 24px;font:600 21px Fredoka}
.cover .logo{position:absolute;right:20px;bottom:16px;width:128px}`;

const pages = readManuscript(`design/books/${slug}/manuscript.txt`);
const html = (inner) => `<!doctype html><meta charset="utf-8"><style>${CSS}</style>${inner}`;
function render(name) {
  const file = name === "cover" ? "cover.png" : `page-${String(name).padStart(2, "0")}.png`;
  const art = join(artDir, file);
  if (!existsSync(art)) throw new Error(`missing art: ${art}`);
  if (name === "cover") {
    return html(`<div class="cover"><img class="bg" src="${url(art)}"><div class="series">Charm School Kids: The Art of Growing Up</div><h1>${esc(book.title)}</h1><div class="sub"><span>${book.number}</span></div><img class="logo" src="${url("public/brand/growing-up-academy-logo-sticker.png")}"></div>`);
  }
  const p = pages[Number(name)];
  return html(`<div class="page"><div class="art"><img src="${url(art)}"><svg viewBox="0 0 816 34" preserveAspectRatio="none"><path d="M0 34V20Q204 -6 408 16T816 12V34Z" fill="#FFFDF6"/></svg></div><div class="text">${p.paragraphs.map((t) => `<p${/^[A-Z]{3,}\.$/.test(t) ? ' class="boom"' : ""}>${esc(curl(t))}</p>`).join("")}<div class="num">${name}</div></div></div>`);
}

mkdirSync(outDir, { recursive: true });
const { writeFileSync, rmSync } = await import("node:fs");
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {});
const tab = await browser.newPage({ viewport: { width: 816, height: 816 }, deviceScaleFactor: 2 });
for (const name of wanted) {
  const tmp = join(outDir, `.${name}.html`);
  writeFileSync(tmp, render(name));
  await tab.goto(url(tmp));
  await tab.evaluate(() => document.fonts.ready);
  // Long pages step the type down (never below 12 pt) until the whole picture shows.
  await tab.evaluate(() => {
    const text = document.querySelector(".text");
    for (let size = 18; text && size >= 16; size -= 0.5) {
      Object.assign(text.style, { fontSize: `${size}px`, paddingLeft: `${size * 4.4}px`, paddingRight: `${size * 4.4}px`, paddingBottom: size < 18 ? "24px" : "" });
      if (document.querySelector(".art").offsetHeight >= 540) break;
    }
  });
  const over = await tab.evaluate(() => { const t = document.querySelector(".text"); return t ? t.getBoundingClientRect().bottom > 817 || document.querySelector(".art").offsetHeight < 380 : false; });
  if (over) console.log(`page ${name}: text is long, art area is small`);
  await tab.screenshot({ path: join(outDir, `${name === "cover" ? "cover" : `page-${String(name).padStart(2, "0")}`}.png`) });
  rmSync(tmp);
}
await browser.close();
