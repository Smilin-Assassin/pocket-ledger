const { start, loadState } = require("../tests/lib");
(async () => {
  const T = await start({ seed: loadState("2"), users: { "adam@x.com": "secret12" }, context: { viewport: { width: 393, height: 852 } } }), { p, check } = T;
  await p.evaluate(e => localStorage.setItem("mock-cur", e), "adam@x.com");
  await p.goto("about:blank"); await p.goto("http://localhost:8766/"); await p.waitForTimeout(2500);
  const info = await p.evaluate(() => ({ canvases: document.querySelectorAll("canvas").length, bg: getComputedStyle(document.querySelector(".pl-backdrop")).backgroundImage.slice(0, 40), nums: document.body.innerText.includes("19,700.00") }));
  check(info.nums, "Dashboard shows the made-up month's numbers", info);
  check(info.bg.startsWith("linear-gradient"), "line-grid backdrop (a real element) is behind the page", info.bg);
  await p.click('button[aria-label="Previous month"]'); await p.waitForTimeout(600);
  check(!(await p.innerText("body")).includes("19,700.00"), "month switch changes the numbers");
  await p.click('button[aria-label="Next month"]'); await p.waitForTimeout(600);
  check((await p.innerText("body")).includes("19,700.00"), "and back again");
  await p.click('[role=radio][aria-label="Bills"], [aria-label="Bills"]'); await p.waitForTimeout(800);
  check((await p.innerText("body")).includes("isn't in the React version yet"), "other pages show a 'coming next' note");
  // Add, see, edit and delete an entry
  await p.click('button[aria-label="Add entry"]'); await p.waitForTimeout(500);
  await p.fill('input[placeholder="Amount"]', "0"); await p.click('button:has-text("Add"):not([aria-label])'); await p.waitForTimeout(300);
  check((await p.innerText("body")).includes("Enter an amount greater than zero"), "a zero amount is refused");
  await p.fill('input[placeholder="Amount"]', "123.45"); await p.fill('input[placeholder="Note (optional)"]', "react test coffee");
  await p.selectOption("select", { label: "Eating out" });
  await p.click('button:has-text("Add"):not([aria-label])'); await p.waitForTimeout(800);
  let db = await T.db(); const hit = () => Object.values(db).some(v => JSON.stringify(v).includes("react test coffee"));
  check(hit(), "the new entry is saved in the database");
  await p.click('[aria-label="Entries"]'); await p.waitForTimeout(700);
  check((await p.innerText("body")).includes("react test coffee"), "and shows in Entries");
  await p.fill('input[placeholder^="Search"]', "react test"); await p.waitForTimeout(300);
  await p.click('button:has-text("Eating out")'); await p.waitForTimeout(300);
  await p.click('button:has-text("Edit")'); await p.waitForTimeout(400);
  await p.fill('input[placeholder="Amount"]', "99"); await p.click('button:has-text("Update")'); await p.waitForTimeout(700);
  check((await p.innerText("body")).includes("99.00"), "editing changes the amount");
  if (!(await p.locator('button:has-text("Delete")').count())) { await p.click('button:has-text("Eating out")'); await p.waitForTimeout(300); }
  await p.click('button:has-text("Delete")'); await p.waitForTimeout(700);
  check(!(await p.innerText("body")).includes("react test coffee"), "deleting removes it from the list");
  await p.screenshot({ path: "/tmp/r-mesh.png" });
  T.errs.splice(0, T.errs.length, ...T.errs.filter(e => !/GL Driver Message/.test(e)));
  await T.end();
})();
