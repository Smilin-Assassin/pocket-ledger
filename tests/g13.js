// g13 (v50): Coral Dusk, the app's one look. Light by default on every device (no Automatic, no Apple-only
// theme), Dark chosen by hand and remembered, older theme choices land on light, the calm white
// Left to spend card, the spending ring on phones, the coral + beside the bar, and the new icon set.
const { start, loadState, URL0 } = require("./lib");
const fs = require("fs"), path = require("path");
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";

(async () => {
  // an iPhone whose own setting is dark: the app still starts light (manual only)
  const T = await start({ seed: loadState("2"), users: { "adam@x.com": "secret12" }, context: { userAgent: IPHONE, colorScheme: "dark", viewport: { width: 393, height: 852 } } }), { p, check } = T;
  console.log("g13: Coral Dusk light and dark");
  await T.login("adam@x.com", "#home");
  const attr = n => p.evaluate(n => document.documentElement.getAttribute(n), n);
  const bg = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const reopen = async () => { await p.goto("about:blank"); await p.goto(URL0 + "#home"); await p.waitForTimeout(1300); };

  check(await attr("data-preset") === "coral" && await attr("data-theme") === "light", "iPhone in dark mode still starts on Coral Dusk light", [await attr("data-preset"), await attr("data-theme")]);
  check(await bg() === "rgb(238, 242, 249)", "cool mist page (Liquid Glass light)", await bg());
  check(await p.evaluate(() => document.querySelector('meta[name="theme-color"]').content) === "rgb(238, 242, 249)", "the phone's status bar takes the page colour");

  // v52: Nunito everywhere, loaded from Google Fonts
  const fonts = await p.evaluate(() => ({ body: getComputedStyle(document.body).fontFamily, h: getComputedStyle(document.querySelector("h1, h2")).fontFamily, link: [...document.querySelectorAll('link[rel="stylesheet"]')].map(l => l.href).find(h => /fonts\.googleapis/.test(h)) || "" }));
  check(/^"?Nunito/.test(fonts.body) && /^"?Nunito/.test(fonts.h) && /family=Nunito/.test(fonts.link) && !/Bricolage|Figtree/.test(fonts.link), "Nunito for headings and text, the old fonts no longer loaded", fonts);
  // older choices (Glass, Palm, Sunset, Automatic, pure black) all land on light Coral Dusk
  await p.evaluate(() => { localStorage.setItem("pl-preset", "glass"); localStorage.setItem("pl-mode", "auto"); localStorage.setItem("pl-amoled", "1"); window.plApplyTheme(); });
  check(await attr("data-preset") === "coral" && await attr("data-theme") === "light" && !(await p.evaluate(() => document.documentElement.hasAttribute("data-amoled"))), "an old Glass / Automatic / pure black choice becomes Coral Dusk light");
  await p.evaluate(() => { localStorage.setItem("pl-preset", "palm"); localStorage.setItem("pl-mode", ""); window.plApplyTheme(); });
  check(await attr("data-preset") === "coral", "an old Palm choice becomes Coral Dusk");

  // the calm card and the coral + (after the opening and the rolling number have finished)
  await p.waitForFunction(() => !document.querySelector(".odo, #splash"), null, { timeout: 5000 });
  const look = await p.evaluate(() => { const cs = s => getComputedStyle(document.querySelector(s));
    return { heroTone: getComputedStyle(document.documentElement).getPropertyValue("--hero").trim().toLowerCase(), big: cs("#leftBig").color, add: cs('.hero-panel [data-go-add]').backgroundColor, plus: getComputedStyle(document.querySelector("#dkPlus"), "::before").backgroundColor, bubble: cs("#dock .dk-tab.on").backgroundColor }; });
  check(/^rgba\(255, 255, 255, \.55\)$/.test(look.heroTone), "the top of the Dashboard is a frosted-glass layer", look.heroTone);
  check(look.big === "rgb(15, 20, 36)", "the amount is dark navy ink on the glass", look.big);
  check(look.add === "rgba(110, 145, 255, 0.35)" && look.plus === "rgba(110, 145, 255, 0.35)", "Add and the + disc are tinted crystal pills", look);
  check(look.bubble === "rgba(110, 145, 255, 0.35)", "the current tab is a crystal chip", look.bubble);
  const geo = await p.evaluate(() => { const i = [...document.querySelectorAll("#dock .dk-isl")].map(e => e.getBoundingClientRect()), b = document.getElementById("dkPlus").getBoundingClientRect(); return { iR: i[0].right, jL: i[1].left, bL: b.left, bR: b.right, mid: Math.abs((b.left + b.right) / 2 - innerWidth / 2) }; });
  check(geo.bL >= geo.iR - 2 && geo.bR <= geo.jL + 2 && geo.mid < 2, "the + sits in the middle, between the two islands", geo);
  // the spending ring shows on phones too, in the icon's colours
  const ring = await p.evaluate(() => { const r = document.getElementById("catRing"); return { shown: !!r.querySelector("svg") && getComputedStyle(r).display !== "none", strokes: [...r.querySelectorAll("path.seg")].slice(0, 2).map(c => getComputedStyle(c).fill) }; });
  check(ring.shown, "the spending ring shows on the phone Dashboard", ring);
  check(ring.strokes[0] === "rgb(111, 147, 255)", "the biggest category is the first ring colour", ring.strokes);
  check(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), "no sideways scrolling");

  // Settings › Appearance: just Light and Dark
  await T.nav("settings/look");
  const opts = await p.$$eval("#modeSeg button", b => b.map(x => x.textContent.trim()));
  check(JSON.stringify(opts) === '["Light","Dark"]', "Appearance offers Light and Dark only", opts);
  check(!(await p.$(".theme-sw")) && !(await p.$("#setAmoled")) && !(await p.$("#glassNote")), "no theme list, no pure black option, no Glass note");
  check(await p.$eval('#modeSeg [data-mode="light"]', b => b.getAttribute("aria-pressed")) === "true", "Light is marked as chosen");
  await p.click('#modeSeg [data-mode="dark"]'); await p.waitForTimeout(800);
  check(await attr("data-theme") === "dark" && await bg() === "rgb(9, 11, 18)" && await p.evaluate(() => localStorage.getItem("pl-mode")) === "dark", "Dark: midnight page, saved on this device", await bg());
  check(await p.$eval('#modeSeg [data-mode="dark"]', b => b.getAttribute("aria-pressed")) === "true", "Dark is marked as chosen");
  await p.emulateMedia({ colorScheme: "light" }); await p.waitForTimeout(200);
  check(await attr("data-theme") === "dark", "the phone's own setting doesn't change it");
  await reopen();
  check(await attr("data-theme") === "dark", "Dark stays after reopening");
  const dark = await p.evaluate(() => { const cs = s => getComputedStyle(document.querySelector(s)); return { card: cs("#pg-home .panel").backgroundColor, plus: getComputedStyle(document.querySelector("#dkPlus"), "::before").backgroundColor }; });
  check(dark.card === "rgba(255, 255, 255, 0.06)" && dark.plus === "rgba(110, 145, 255, 0.35)", "dark cards are nearly clear glass, the + a crystal pill", dark);
  await T.nav("settings/look"); await p.click('#modeSeg [data-mode="light"]'); await p.waitForTimeout(800);
  check(await attr("data-theme") === "light" && !(await p.evaluate(() => localStorage.getItem("pl-mode"))), "back to Light");

  // the icon set and the manifest
  const root = path.join(__dirname, ".."), man = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));
  check(man.background_color === "#2B1B3D" && man.theme_color === "#FBF7F3", "manifest: plum splash, warm theme colour", [man.background_color, man.theme_color]);
  const png = f => { const b = fs.readFileSync(path.join(root, "icons", f)); return b.readUInt32BE(16) + "x" + b.readUInt32BE(20); };
  check(png("icon-512.png") === "512x512" && png("icon-192.png") === "192x192" && png("maskable-512.png") === "512x512" && png("apple-touch-icon.png") === "180x180" && png("favicon-32.png") === "32x32", "every icon size is there");
  check(!fs.existsSync(path.join(root, "js", "glass.js")), "the Glass extras are gone");
  await T.end();
})();
