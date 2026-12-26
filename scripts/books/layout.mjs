/**
 * Lays out a finished book from the manuscript and the painted art. Text and
 * titles stay live text over or under the art (never painted in), so wording
 * can change without a new picture.
 *   node scripts/books/layout.mjs <book-slug> <art-dir> <out-dir> all
 *   node scripts/books/layout.mjs <book-slug> <art-dir> <out-dir> cover 4 15 back
 * Art files are cover, back-cover, page-NN and pNN-x (.jpg or .png). Output is
 * one PNG a page at the 8.5 x 8.5 inch trim size; "all" also writes a tagged
 * reading PDF with the picture descriptions in it.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [slug, artDir, outDir, ...args] = process.argv.slice(2);
const BOOKS = {
  "the-first-class": {
    title: "The First Class",
    number: "Book One",
    coverAlt: "Elijah, Cameron, Jordan, Sofia, Maya and Kai run laughing through the golden gates of Growing Up Academy while Ms. Grace welcomes them with open arms.",
    backAlt: "A cart of lemons and a sketchbook with a friendly blue dragon beside the path up to the academy.",
    back: [
      "The letter said, “Bring your charm.”",
      "Jordan brought his trophies. Cameron brought his lucky spoon. Sofia brought herself, which she felt was plenty. And Elijah looked in every pocket he owned and found no charm at all.",
      "Now somebody very important is coming at three o’clock, the lemonade tastes like the sea, and nobody will let Kai finish his joke.",
      "Six new friends are about to find out what charm really is, and who has been showing it to them all day long.",
    ],
    backNote: "Includes five activities, a real-world mission and a certificate.",
    // Words shown on props in the pictures, placed over the art so they stay editable.
    // data-at is left, top, width and height as shares of the whole picture.
    overlays: { 21: '<div class="sign" data-at="0.074 0.512 0.402 0.122"><small>Welcome</small><span>Prepared by the Team of</span><b>JORDAN</b></div>' },
    // The printed order of the shuffled steps on an "order_steps" page.
    shuffle: [3, 1, 4, 2],
    draw: { 33: "Draw somebody you noticed and thanked.", 36: "Draw how you like to say hello." },
  },
};
const book = BOOKS[slug];
if (!book || args.length === 0) throw new Error("usage: layout.mjs <book-slug> <art-dir> <out-dir> all | cover|back|<page>...");

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Straight quotes to printed (curly) quotes. */
const curl = (s) => s.replace(/(^|[\s(])"/g, "$1\u201c").replace(/"/g, "\u201d").replace(/(^|[\s(\u201c])'/g, "$1\u2018").replace(/'/g, "\u2019");
const say = (s) => esc(curl(s));
/** Page number -> { title, kind, activity, paragraphs, lines, shows } with the speaker marks removed. */
export function readManuscript(file) {
  const pages = {};
  for (const chunk of readFileSync(file, "utf8").split(/^== /m).slice(1)) {
    const [head, ...rest] = chunk.split("\n");
    const [number, title, kind, activity] = head.split(" | ").map((s) => s.trim());
    const body = rest.join("\n");
    const at = body.search(/^SHOWS \| /m);
    const text = body.slice(0, at).replace(/\{[a-z-]+\}(?=")/g, "").trim();
    pages[Number(number)] = {
      title, kind, activity,
      paragraphs: text.split(/\n\n+/),
      lines: text.split("\n").filter(Boolean),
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
@page{size:8.5in 8.5in;margin:0}
*{box-sizing:border-box;margin:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{width:816px;font-family:Nunito;color:#102D80}
.sheet{position:relative;width:816px;height:816px;overflow:hidden;background:#FFFDF6;break-after:page}
.sheet:last-child{break-after:auto}
.page{height:816px;display:grid;grid-template-rows:minmax(0,1fr) auto}
.art{position:relative;overflow:hidden}
.art img{width:100%;height:100%;object-fit:cover;display:block}
.art svg{position:absolute;left:0;right:0;bottom:-1px;width:100%;height:34px}
.text{padding:4px 80px 34px;font-size:18px;font-weight:600;line-height:1.38;position:relative}
.text p+p{margin-top:.39em}
.text .letter{white-space:pre-line}
.text .boom{font:700 34px/1 Fredoka;color:#D63A30;letter-spacing:2px;margin:9px 0 10px}
.num{position:absolute;right:30px;bottom:22px;width:38px;height:38px;border-radius:50%;background:#FFD629;font:600 17px/38px Fredoka;text-align:center}
.sign{position:absolute;text-align:center;font-family:Fredoka;color:#1D5FC4;line-height:1;display:flex;flex-direction:column;justify-content:center;overflow:hidden}
.sign small{font-size:8px}.sign span{font-size:8px;margin:1px 0}.sign b{font-size:48px;line-height:.86;letter-spacing:5px}
.cover{height:816px}
.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.cover .series{position:absolute;top:30px;width:100%;text-align:center;font:600 25px Fredoka;letter-spacing:.5px}
.cover h1{position:absolute;top:58px;width:100%;text-align:center;font:700 104px/1 Fredoka;color:#fff;-webkit-text-stroke:14px #102D80;paint-order:stroke fill}
.cover .sub{position:absolute;top:174px;width:100%;text-align:center}
.cover .sub span{display:inline-block;background:#FFD629;border-radius:99px;padding:7px 24px;font:600 21px Fredoka}
.cover .logo{position:absolute;right:20px;bottom:16px;width:128px}
.back .blurb{position:absolute;top:44px;left:62px;right:62px;padding:22px 30px 20px;border-radius:26px;background:#FFFDF6EB;text-align:center;font-size:18.5px;font-weight:700;line-height:1.38}
.back .blurb p+p{margin-top:9px}.back .blurb p:first-child{font:600 34px/1.2 Fredoka}
.back .blurb .note{font-size:16px}
.back .logo{position:absolute;left:24px;bottom:18px;width:128px}
.act{height:816px;padding:34px 46px 30px;background:#EAF5FF;display:flex;flex-direction:column}
.act .kicker{align-self:flex-start;background:#FFD629;border-radius:99px;padding:5px 18px;font:600 16px Fredoka}
.act h2{font:600 38px/1.1 Fredoka;margin:10px 0 6px}
.act .ask{font-size:19px;font-weight:700;line-height:1.35}
.act .big{flex:1;min-height:0;margin:14px 0;border-radius:22px;overflow:hidden}
.act .big img{width:100%;height:100%;object-fit:cover;object-position:50% 0;display:block}
.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:26px}
.card{background:#fff;border-radius:20px;overflow:hidden;border:3px solid #BFDDF8;font-size:17px;font-weight:700;line-height:1.35}
.card img{width:100%;aspect-ratio:1;object-fit:cover;display:block}
.card div{padding:12px 14px 16px}
.card b,.opts b{display:inline-block;width:30px;height:30px;border-radius:50%;background:#102D80;color:#fff;font:600 17px/30px Fredoka;text-align:center;margin-right:7px}
.cards.four{grid-template-columns:repeat(2,1fr);gap:14px 18px;margin-top:14px}
.four .card{display:grid;grid-template-rows:auto 1fr}
.four .card img{aspect-ratio:1.75;object-position:50% 0}
.four .card div{display:flex;align-items:center;gap:12px}
.four .card .blank{flex:none;width:48px;height:48px;border-radius:14px;border:3px dashed #102D80;background:#FFFDF6;padding:0}
.draw{flex:1;margin:18px 0 14px;border:3px dashed #8FBFEA;border-radius:20px;background:#fff;padding:10px 16px;font:500 17px Fredoka}
.foot{margin-top:auto;padding-right:60px;font-size:16px;font-weight:700}
.opts{list-style:none;padding:0;display:grid;gap:7px;font-size:17px;font-weight:700;line-height:1.3}
.opts li{display:flex;align-items:center}.opts b{flex:none}
.opts .find{display:none}
.finds{display:flex;gap:12px;align-items:center;font:600 18px Fredoka}
.finds i{width:36px;height:36px;border-radius:50%;border:3px dashed #102D80;background:#fff}
.act .think{margin-top:10px;font-size:16px;font-weight:700;padding-right:60px;line-height:1.35}
.recap{background:#FFFDF6;padding:30px 46px}
.recap .big{flex:none;height:322px;margin:0 0 14px}
.recap .cols{display:grid;grid-template-columns:1fr 1fr;gap:26px;font-size:15.5px;font-weight:600;line-height:1.36}
.recap h2{font-size:23px;margin:0 0 5px}.recap .cols p+p{margin-top:4px}
.recap .quote{margin:12px 60px 0 0;font:500 17px/1.35 Fredoka}
.cert{height:816px;text-align:center}
.cert .in{position:absolute;left:110px;right:110px;top:92px}
.cert h2{font:600 40px/1.1 Fredoka}.cert .in p{font-size:19px;font-weight:700;margin-top:12px;line-height:1.35}
.cert .line{border-bottom:3px solid #102D80;height:46px;margin:0 40px}
.cert .small{font-size:15px!important}
.cert .ready{font:600 18px Fredoka!important}`;

const pages = readManuscript(`design/books/${slug}/manuscript.txt`);
const pad = (n) => String(n).padStart(2, "0");
const logo = `<img class="logo" alt="Growing Up Academy. Ready for Life." src="${url("public/brand/growing-up-academy-logo-sticker.png")}">`;
function art(name, alt, cls = "") {
  const file = ["jpg", "png"].map((x) => join(artDir, `${name}.${x}`)).find((f) => existsSync(f));
  if (!file) throw new Error(`missing art: ${name}`);
  return `<img${cls && ` class="${cls}"`} src="${url(file)}" alt="${esc(alt)}">`;
}
const activityPages = Object.keys(pages).filter((n) => pages[n].kind === "activity");
const num = (n) => `<div class="num">${n}</div>`;

function activity(n, p) {
  const kicker = `<div class="kicker">Activity ${activityPages.indexOf(String(n)) + 1} of ${activityPages.length}</div><h2>${say(p.title)}</h2>`;
  const [ask, ...rest] = p.lines;
  const options = rest.filter((l) => / \| /.test(l)).map((l) => l.split(" | "));
  const extra = rest.filter((l) => !/ \| /.test(l));
  const open = `<section class="act">${kicker}<p class="ask">${say(ask)}</p>`;
  if (p.activity === "choose_illustration") {
    return `${open}<div class="cards">${options.map(([k, t]) => `<div class="card">${art(`p${n}-${k.toLowerCase()}`, `Picture ${k}. ${t}`)}<div><b>${k}</b>${say(t)}</div></div>`).join("")}</div><div class="draw">${esc(book.draw[n])}</div><p class="foot">Talk about it: how does each person in the picture feel? Answers are on page 39.</p>${num(n)}</section>`;
  }
  if (p.activity === "spot_the_mistake") {
    return `${open}<div class="big">${art(`page-${pad(n)}`, p.shows)}</div><div class="finds">Color a circle for each one you find: ${options.map(() => "<i></i>").join("")}</div><p class="think">Then choose one, and say what would be kinder. Answers are on page 39.</p>${num(n)}</section>`;
  }
  if (p.activity === "order_steps") {
    const steps = book.shuffle.map((i) => options[i - 1]);
    return `${open}<div class="cards four">${steps.map(([k, t]) => `<div class="card">${art(`p${n}-${k}`, t)}<div><span class="blank"></span>${say(t)}</div></div>`).join("")}</div><p class="foot">Write 1, 2, 3 or 4 in each box. Answers are on page 39.</p>${num(n)}</section>`;
  }
  return `${open}<div class="big">${art(`page-${pad(n)}`, p.shows)}</div><ul class="opts">${options.map(([k, t]) => `<li><b>${k}</b><span>${say(t)}</span></li>`).join("")}</ul>${extra.map((t) => `<p class="think">${say(t)}</p>`).join("")}${num(n)}</section>`;
}

function render(name) {
  if (name === "cover") {
    return `<section class="cover">${art("cover", book.coverAlt, "bg")}<p class="series">Charm School Kids: The Art of Growing Up</p><h1>${esc(book.title)}</h1><div class="sub"><span>${book.number}</span></div>${logo}</section>`;
  }
  if (name === "back") {
    return `<section class="cover back">${art("back-cover", book.backAlt, "bg")}<div class="blurb">${book.back.map((t) => `<p>${esc(t)}</p>`).join("")}<p class="note">${esc(book.backNote)}</p></div>${logo}</section>`;
  }
  const n = Number(name);
  const p = pages[n];
  const picture = p.kind === "activity" ? "" : art(`page-${pad(n)}`, p.shows, p.kind === "certificate" ? "bg" : "");
  if (p.kind === "activity") return activity(n, p);
  if (p.kind === "challenge") {
    const steps = p.lines.filter((l) => /^\d\. /.test(l));
    const [first, ...after] = p.lines.filter((l) => !/^\d\. /.test(l));
    return `<section class="act"><div class="kicker">Real-world challenge</div><h2>${say(p.title)}</h2><p class="ask">${say(first)}</p><div class="big">${picture}</div><ul class="opts">${steps.map((s) => `<li><b>${s[0]}</b><span>${say(s.slice(3))}</span></li>`).join("")}</ul>${after.map((t) => `<p class="think">${say(t)}</p>`).join("")}${num(n)}</section>`;
  }
  if (p.kind === "recap") {
    const [answers, found, quote] = p.paragraphs;
    const [head, ...learned] = found.split("\n");
    const list = (ls) => ls.map((l) => `<p><strong>${say(l.split(": ")[0])}:</strong> ${say(l.split(": ").slice(1).join(": "))}</p>`).join("");
    const [words, who] = quote.split(/(?<=") /);
    return `<section class="act recap"><div class="big">${picture}</div><div class="cols"><div><h2>Answers</h2>${list(answers.split("\n"))}</div><div><h2>${say(head.replace(/:$/, ""))}</h2>${list(learned)}</div></div><p class="quote">${say(words)} ${say(who)}</p>${num(n)}</section>`;
  }
  if (p.kind === "certificate") {
    const reason = p.lines.find((l) => l.startsWith("for "));
    return `<section class="cert">${picture}<div class="in"><h2>${say(p.title)}</h2><p>${say(p.lines[0])}</p><div class="line"></div><p>${say(reason)}</p><p class="small">Date ______________________</p><p class="ready">Growing Up Academy. Ready for Life.</p></div></section>`;
  }
  const text = p.paragraphs.map((t) => `<p${/^[A-Z]{3,}\.$/.test(t) ? ' class="boom"' : t.includes("\n") ? ' class="letter"' : ""}>${say(t)}</p>`).join("");
  return `<section class="page"><div class="art">${picture}<svg aria-hidden="true" viewBox="0 0 816 34" preserveAspectRatio="none"><path d="M0 34V20Q204 -6 408 16T816 12V34Z" fill="#FFFDF6"/></svg>${book.overlays[n] ?? ""}</div><div class="text">${text}${num(n)}</div></section>`;
}

mkdirSync(outDir, { recursive: true });
const all = args[0] === "all";
const wanted = all ? ["cover", ...Object.keys(pages), "back"] : args;
const file = (name) => (/^\d+$/.test(name) ? `page-${pad(name)}` : name === "back" ? "back-cover" : name);
const tmp = join(outDir, ".book.html");
writeFileSync(tmp, `<!doctype html><html lang="en"><meta charset="utf-8"><title>${esc(book.title)}</title><style>${CSS}</style><body>${wanted.map((n) => `<div class="sheet" id="${file(n)}">${render(n)}</div>`).join("")}</body></html>`);
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {});
const tab = await browser.newPage({ viewport: { width: 816, height: 816 }, deviceScaleFactor: 2 });
await tab.goto(url(tmp));
await tab.evaluate(() => document.fonts.ready);
// Long pages step the type down (never below 12 pt) until the whole picture shows.
const tight = await tab.evaluate(() => {
  const out = [];
  for (const sheet of document.querySelectorAll(".sheet")) {
    const text = sheet.querySelector(".text");
    const pic = sheet.querySelector(".art");
    for (let size = 18; text && size >= 16; size -= 0.5) {
      Object.assign(text.style, { fontSize: `${size}px`, paddingLeft: `${size * 4.4}px`, paddingRight: `${size * 4.4}px`, paddingBottom: size < 18 ? "24px" : "" });
      if (pic.offsetHeight >= 540) break;
    }
    const sign = sheet.querySelector(".sign");
    if (sign) {
      const img = pic.querySelector("img");
      const scale = Math.max(pic.offsetWidth / img.naturalWidth, pic.offsetHeight / img.naturalHeight);
      const [w, h] = [img.naturalWidth * scale, img.naturalHeight * scale];
      const [x, y, sw, sh] = sign.dataset.at.split(" ").map(Number);
      Object.assign(sign.style, { left: `${(pic.offsetWidth - w) / 2 + x * w}px`, top: `${(pic.offsetHeight - h) / 2 + y * h}px`, width: `${sw * w}px`, height: `${sh * h}px` });
    }
    const inner = sheet.firstElementChild;
    if ((pic && pic.offsetHeight < 400) || inner.scrollHeight > 817) out.push(`${sheet.id}: art ${pic?.offsetHeight ?? "-"} px, content ${inner.scrollHeight} px`);
  }
  return out;
});
if (tight.length) console.log(`check these pages:\n${tight.join("\n")}`);
for (const n of wanted) await tab.locator(`#${file(n)}`).screenshot({ path: join(outDir, `${file(n)}.png`) });
if (all) await tab.pdf({ path: join(outDir, `${slug}.pdf`), preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
rmSync(tmp);
await browser.close();
