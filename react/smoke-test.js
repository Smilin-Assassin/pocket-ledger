const { start, loadState } = require("../tests/lib");
(async () => {
  const T = await start({ seed: loadState("2"), users: { "adam@x.com": "secret12" }, context: { viewport: { width: 393, height: 852 } } }), { p, check } = T;
  await p.evaluate(e => localStorage.setItem("mock-cur", e), "adam@x.com");
  await p.goto("about:blank"); await p.goto("http://localhost:8766/"); await p.waitForTimeout(2500);
  const info = await p.evaluate(() => ({ canvases: document.querySelectorAll("canvas").length, bg: getComputedStyle(document.body, "::before").backgroundImage.slice(0, 40), nums: document.body.innerText.includes("19,700.00") }));
  check(info.nums, "Dashboard shows the made-up month's numbers", info);
  check(info.bg.startsWith("radial-gradient"), "gold mesh is behind the page", info.bg);
  await p.click('button[aria-label="Previous month"]'); await p.waitForTimeout(600);
  check(!(await p.innerText("body")).includes("19,700.00"), "month switch changes the numbers");
  await p.click('button[aria-label="Next month"]'); await p.waitForTimeout(600);
  check((await p.innerText("body")).includes("19,700.00"), "and back again");
  await p.click('[role=radio][aria-label="Entries"], [aria-label="Entries"]'); await p.waitForTimeout(800);
  check((await p.innerText("body")).includes("isn't in the React version yet"), "other pages show a 'coming next' note");
  await p.screenshot({ path: "/tmp/r-mesh.png" });
  T.errs.splice(0, T.errs.length, ...T.errs.filter(e => !/GL Driver Message/.test(e)));
  await T.end();
})();
