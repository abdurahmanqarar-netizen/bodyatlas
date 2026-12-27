// Renders the same cases as ShotsTest from the web tools, for side-by-side checks.
import puppeteer from "puppeteer";
import fs from "fs";
const OUT = "native/app/build/shots";
fs.mkdirSync(OUT, { recursive: true });
const PHOTO = "native/app/src/test/resources/photo.jpg";
const H = "د *کابل* ښار کې نن ورځ د ژمي لومړۍ واوره ووریده";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ args: ["--no-sandbox", "--font-render-hinting=none"] });
const p = await b.newPage();
await p.setViewport({ width: 411, height: 891, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
await p.setRequestInterception(true);
p.on("request", (r) => (r.url().startsWith("http://localhost") ? r.continue() : r.abort()));
async function setv(sel, v) {
  await p.evaluate((s, v) => { const e = document.querySelector(s); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); }, sel, v);
}
async function click(sel) { await p.evaluate((s) => document.querySelector(s).click(), sel); await sleep(250); }
async function snap(name) {
  await sleep(600);
  const d = await p.evaluate(() => document.getElementById("poster").toDataURL("image/png"));
  fs.writeFileSync(`${OUT}/web-${name}.png`, Buffer.from(d.split(",")[1], "base64"));
}
async function fresh(url) {
  await p.goto(url, { waitUntil: "networkidle0" });
  await p.evaluate(() => { localStorage.clear(); try { indexedDB.deleteDatabase("nibras-poster"); } catch (e) {} });
  await p.goto(url, { waitUntil: "networkidle0" });
  await p.evaluate(() => document.fonts.ready);
  await sleep(800);
}
// home
await fresh("http://localhost:8080/nibras/");
await p.screenshot({ path: `${OUT}/web-ui-home.png` });
// poster
await fresh("http://localhost:8080/nibras/poster/");
await p.screenshot({ path: `${OUT}/web-ui-poster-text-empty.png` });
await setv("#headline", H); await setv("#place", "کابل"); await setv("#date", "2026-12-27");
await click("#logo-brand");
await (await p.$("#photo-0")).uploadFile(PHOTO); await sleep(1200);
for (const t of ["classic", "half", "breaking", "banner", "flame"]) { await click(`button[data-template="${t}"]`); await snap(`poster-${t}`); }
await click('button[data-template="classic"]');
await click("#slot-0 button[data-clear]");
await click('button[data-size="portrait"]'); await snap("poster-classic-portrait-nophoto");
await click('button[data-layout="2"]'); await click('button[data-split="v"]');
await (await p.$("#photo-0")).uploadFile(PHOTO); await sleep(800);
await (await p.$("#photo-1")).uploadFile(PHOTO); await sleep(1200);
await click('button[data-size="story"]'); await snap("poster-classic-story-two");
await click('button[data-template="banner"]'); await click('button[data-size="square"]'); await snap("poster-banner-two");
for (const t of ["design", "type", "photo", "date"]) { await click(`button[data-tool="${t}"]`); await sleep(400); await p.screenshot({ path: `${OUT}/web-ui-poster-${t}.png` }); }
await click('button[data-tool="text"]'); await sleep(400); await p.screenshot({ path: `${OUT}/web-ui-poster-text.png` });
// rates (network blocked except localhost: same bundled rates.json, no weather)
await fresh("http://localhost:8080/nibras/rates/");
await sleep(2500);
await p.screenshot({ path: `${OUT}/web-ui-rates.png` });
await snap("rates-both-sq");
await click('#typeSeg button[data-v="fx"]'); await click('#sizeSeg button[data-v="post"]'); await snap("rates-fx-post");
await click('#typeSeg button[data-v="wx"]'); await click('#sizeSeg button[data-v="story"]'); await snap("rates-wx-story");
await click('#typeSeg button[data-v="date"]'); await click('#sizeSeg button[data-v="sq"]'); await snap("rates-date-sq");
await b.close();
console.log(fs.readdirSync(OUT).join("\n"));
