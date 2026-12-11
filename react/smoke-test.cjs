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
  await p.click('[aria-label="More"]'); await p.waitForTimeout(800);
  check((await p.innerText("body")).includes("isn't in the React version yet"), "More lists the pages still coming next");
  // Loans: add, partly repay, delete
  await p.click('button:has-text("Loans")'); await p.waitForTimeout(500);
  await p.click('button:has-text("Add a loan")'); await p.waitForTimeout(400);
  await p.click('button:has-text("Save loan")'); await p.waitForTimeout(300);
  check((await p.innerText("body")).includes("Enter the amount."), "a loan without an amount is refused");
  await p.fill('input[placeholder="Amount"]', "1000"); await p.click('button:has-text("Save loan")'); await p.waitForTimeout(300);
  check((await p.innerText("body")).includes("Who is it with?"), "a loan without a name is refused");
  await p.fill('input[placeholder^="Who did you"]', "Zed Test"); await p.click('button:has-text("Save loan")'); await p.waitForTimeout(900);
  check((await p.innerText("body")).includes("Lent to Zed Test"), "new loan shows in Loans");
  await p.locator('xpath=//b[contains(., "Zed Test")]/ancestor::div[contains(@class,"px-4")][1]//button[contains(., "paid some back")]').click(); await p.waitForTimeout(300);
  await p.fill('input[aria-label="Amount paid back"]', "400");
  await p.click('button:has-text("Save"):not([aria-label])'); await p.waitForTimeout(900);
  { const t = await p.innerText("body"); check(t.includes("600.00 left"), "repayment reduces what is left", t.replace(/\n/g," | ").slice(0,500)); }
  await p.locator('xpath=//b[contains(., "Zed Test")]/ancestor::div[contains(@class,"px-4")][1]//button[@aria-label="Delete this loan"]').click(); await p.waitForTimeout(800);
  { const t = await p.innerText("body"); check(!t.includes("Lent to Zed Test"), "deleting the loan removes it", t.slice(0, 600)); }
  await p.click('button[aria-label="Back"]'); await p.waitForTimeout(300);
  // Goals: create, add money toward it, delete
  await p.click('button:has-text("Goals")'); await p.waitForTimeout(500);
  await p.click('button:has-text("New goal")'); await p.waitForTimeout(400);
  await p.click('button:has-text("Create goal")'); await p.waitForTimeout(300);
  check((await p.innerText("body")).includes("Give the goal a name."), "a goal without a name is refused");
  await p.fill('input[placeholder^="Goal name"]', "Zed Phone"); await p.fill('input[placeholder="Target amount"]', "1000");
  await p.click('button:has-text("Create goal")'); await p.waitForTimeout(900);
  check((await p.innerText("body")).includes("Zed Phone"), "new goal shows in Goals");
  const card = p.locator('div:has(> div > b:has-text("Zed Phone"))').last();
  await p.locator('button:has-text("Add money")').last().click(); await p.waitForTimeout(500);
  await p.fill('input[placeholder="Amount"]', "250"); await p.click('button.w-full:has-text("Add")'); await p.waitForTimeout(900);
  check((await p.innerText("body")).includes("25%"), "money added toward the goal shows as 25%");
  await p.locator('button[aria-label="Delete goal"]').last().click(); await p.waitForTimeout(800);
  check(!(await p.innerText("body")).includes("Zed Phone"), "deleting the goal removes it");
  await p.click('button[aria-label="Back"]'); await p.waitForTimeout(300);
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
  // Bills: add a reminder, pay it, undo it, delete it
  await p.click('[aria-label="Bills"]'); await p.waitForTimeout(800);
  await p.click('button:has-text("Add a bill")'); await p.waitForTimeout(500);
  await p.click('button:has-text("Save reminder")'); await p.waitForTimeout(300);
  check((await p.innerText("body")).includes("Give it a name"), "a bill without a name is refused");
  await p.fill('input[placeholder^="Name"]', "React test internet"); await p.fill('input[placeholder="Usual amount"]', "450");
  await p.fill('input[placeholder^="Day of the month"]', String(new Date().getDate()));
  await p.click('button:has-text("Save reminder")'); await p.waitForTimeout(800);
  check((await p.innerText("body")).includes("React test internet"), "the new bill shows in Bills");
  await p.click('button:has-text("Paid")'); await p.waitForTimeout(500);
  await p.click('button:has-text("Save"):not(:has-text("reminder"))'); await p.waitForTimeout(800);
  db = await T.db(); check(Object.values(db).some(v => JSON.stringify(v).includes("recurringId") && JSON.stringify(v).includes("React test internet")), "Paid adds the entry");
  await p.click('button:has-text("Undo")'); await p.waitForTimeout(800);
  check((await p.locator('button:has-text("Undo")').count()) === 0, "Undo puts it back to still to pay");
  await p.click('button:has-text("Delete")'); await p.waitForTimeout(800);
  check(!(await p.innerText("body")).includes("React test internet"), "deleting the bill removes it");
  await p.screenshot({ path: "/tmp/r-mesh.png" });
  T.errs.splice(0, T.errs.length, ...T.errs.filter(e => !/GL Driver Message/.test(e)));
  await T.end();
})();
