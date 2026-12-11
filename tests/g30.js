// g30 (v81): Liquid Glass, the app's one look (it replaced Coral Dusk and Arcade). Light and Dark; the colour mesh behind the page; frosted glass on the
// dock, cards, month switcher and buttons; the Look choice is gone and a saved Arcade choice is ignored; blur and reduced-transparency fallbacks exist.
const fs = require("fs"), path = require("path");
const { start, loadState, URL0 } = require("./lib");

(async () => {
  const T = await start({ seed: loadState("2"), users: { "adam@x.com": "secret12" }, context: { viewport: { width: 393, height: 852 } } }), { p, check } = T;
  console.log("g30: Liquid Glass");
  await T.login("adam@x.com", "#home");
  const attr = n => p.evaluate(n => document.documentElement.getAttribute(n), n);
  const cs = (sel, prop) => p.evaluate(([s, q]) => getComputedStyle(document.querySelector(s))[q], [sel, prop]);
  const reopen = async () => { await p.goto("about:blank"); await p.goto(URL0 + "#home"); await p.waitForTimeout(1800); };

  // an old saved Arcade choice no longer does anything
  await p.evaluate(() => { localStorage.setItem("pl-look", "arcade"); localStorage.setItem("pl-mode", "light"); });
  await reopen();
  check(await attr("data-look") === "coral" && await attr("data-theme") === "light", "a saved Arcade choice is ignored: Light glass", [await attr("data-look"), await attr("data-theme")]);
  const bgLight = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  check(bgLight === "rgb(251, 246, 236)", "Light: warm pearl page", bgLight);

  // the colour mesh and the glass
  const mesh = await p.evaluate(() => { const b = getComputedStyle(document.body, "::before"); return { pos: b.position, bg: b.backgroundImage.slice(0, 15), pe: b.pointerEvents }; });
  check(mesh.pos === "fixed" && /radial-gradient/.test(mesh.bg) && mesh.pe === "none", "a fixed colour mesh sits behind the page and never takes a tap", mesh);
  const dock = await cs(".dk-isl", "backdropFilter");
  check(/blur\(24px\)/.test(dock) && /saturate\(1\.9\)/.test(dock), "the dock is frosted glass (blur 24px, saturation 190%)", dock);
  const card = await p.evaluate(() => { const c = getComputedStyle(document.querySelector("#pg-home .panel")); return { bg: c.backgroundColor, bf: c.backdropFilter }; });
  check(card.bg === "rgba(255, 255, 255, 0.45)" && /blur\(24px\)/.test(card.bf), "Dashboard cards are see-through frosted glass", card);
  check(/blur/.test(await cs(".monthnav", "backdropFilter")), "the month switcher is glass");
  check(/inset/.test(await cs(".dk-isl", "boxShadow")) && /inset/.test(await cs(".monthnav", "boxShadow")), "glass has the light-catching inset rim and layered shadows");
  const addBg = await cs('.hero-panel [data-go-add]', "backgroundColor");
  check(addBg === "rgba(245, 175, 60, 0.38)", "Add is a tinted crystal pill", addBg);

  // no glow: the buttons carry no coloured halo (only a small neutral shadow)
  const halo = await p.evaluate(() => [".hero-panel [data-go-add]", ".primary"].map(q => { const e = document.querySelector(q); return e ? getComputedStyle(e).boxShadow : ""; }).join(" | "));
  check(!/rgba?\(45, 85, 240/.test(halo) && !/color\(srgb/.test(halo), "no coloured glow under the Add and primary buttons", halo);


  // v85: the glass lens glides to the tab you tap (phone) and the old chip steps aside
  const lensTest = async () => {
    const q = () => p.evaluate(() => { const l = document.querySelector("#dock .dk-lens"), on = document.querySelector("#dock .dk-tab.on"); if (!l || !on) return null; const a = l.getBoundingClientRect(), b = on.getBoundingClientRect(); return { dx: Math.round(Math.abs((a.left + a.right) / 2 - (b.left + b.right) / 2)), dw: Math.round(Math.abs(a.width - b.width)), chip: getComputedStyle(on).backgroundColor, inside: l.parentElement === on.parentElement }; });
    let r = await q();
    check(r && r.dx <= 1 && r.dw <= 1 && r.inside && r.chip === "rgba(0, 0, 0, 0)", "the lens sits exactly behind the current tab", r);
    await p.click("#dock [data-p=entries]"); await p.waitForTimeout(120);
    const mid = await q();
    await p.waitForTimeout(1200); r = await q();
    check(r && r.dx <= 1 && r.dw <= 1 && r.inside, "after tapping Entries the lens settles behind Entries", r);
    check(mid && (mid.dx > 1 || mid.dw > 1), "...having glided there (it was still moving 120 ms in)", mid);
    await p.click("#dock [data-p=home]"); await p.waitForTimeout(1200); r = await q();
    check(r && r.dx <= 1 && r.dw <= 1, "and back to the Dashboard", r);
  };
  await lensTest();


  // v86: changing page slides but never fades (a fading page makes the glass cards flash dark, then pop back)
  await p.click("#dock [data-p=bills]");
  const fades = await p.evaluate(() => { const out = []; for (let i = 0; i < 6; i++) out.push(0); return document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.classList && a.effect.target.classList.contains("page")).map(a => a.effect.getKeyframes().some(k => k.opacity !== undefined && k.opacity !== "")); });
  check(!fades.some(Boolean), "changing page slides without fading (no dark flash on the glass cards)", fades);
  await p.waitForTimeout(700); await p.click("#dock [data-p=home]"); await p.waitForTimeout(700);

  // Settings › Appearance › Glass: Full glass (default) or Light glass
  await T.nav("settings/look");
  check(await attr("data-glass") === "full", "Full glass is the default", await attr("data-glass"));
  await p.click('#lookSeg [data-glass="light"]'); await p.waitForTimeout(300);
  check(await attr("data-glass") === "light" && await p.$eval('#lookSeg [data-glass="light"]', e => e.getAttribute("aria-pressed")) === "true", "tapping Light glass switches it on");
  const lt = await p.evaluate(() => ({ card: getComputedStyle(document.querySelector(".panel")).backgroundColor, dock: getComputedStyle(document.querySelector(".dk-isl")).backdropFilter }));
  check(lt.card === "rgba(255, 255, 255, 0.9)" && /blur\(10px\)/.test(lt.dock), "Light glass: more solid cards and a lighter blur", lt);
  await reopen();
  check(await attr("data-glass") === "light", "Light glass is remembered");
  await p.evaluate(() => localStorage.removeItem("pl-glass")); await reopen();
  check(await attr("data-glass") === "full", "back to Full glass");

  // Dark
  await p.evaluate(() => localStorage.setItem("pl-mode", "dark")); await reopen();
  const bgDark = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  check(await attr("data-theme") === "dark" && bgDark === "rgb(13, 10, 6)", "Dark: warm black page", bgDark);
  const cardD = await p.evaluate(() => getComputedStyle(document.querySelector("#pg-home .panel")).backgroundColor);
  check(cardD === "rgba(255, 255, 255, 0.06)", "Dark cards are nearly clear glass", cardD);

  // the fallbacks are in the stylesheet (blur not supported, and the phone asks for reduced transparency)
  const css = fs.readFileSync(path.join(__dirname, "..", "css", "app.css"), "utf8");
  check(/@supports not \(\(backdrop-filter: blur\(1px\)\) or \(-webkit-backdrop-filter: blur\(1px\)\)\)/.test(css) && /@media \(prefers-reduced-transparency: reduce\)/.test(css), "fallbacks for no blur and for reduced transparency are there");
  check(/-webkit-backdrop-filter/.test(css), "the -webkit- prefix is used for Android WebView");

  await T.end();
})();
