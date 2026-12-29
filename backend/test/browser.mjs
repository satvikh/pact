import { chromium } from "playwright";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";

const base = process.env.PACT_BROWSER_ORIGIN ?? "http://localhost:8081";
assert.equal(new URL(base).hostname, "localhost");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const text = (page, label) => page.getByText(label, { exact: true }).last();
async function click(page, label) {
  console.log("Click", label);
  await text(page, label).click();
}
async function signup(name) {
  const page = await browser.newPage({ viewport: { width: 430, height: 920 } });
  page.setDefaultTimeout(30000);
  page.on("pageerror", (err) => console.error(err.name, err.message.slice(0, 120)));
  await page.goto(base);
  await click(page, "New here? Create an account");
  for (const [field, value] of [
    ["Name", name],
    ["Email", randomUUID() + "@example.com"],
    ["Password", randomUUID()],
  ]) {
    await page.getByPlaceholder(field, { exact: true }).fill(value);
  }
  await click(page, "CREATE ACCOUNT");
  await text(page, "$100.00").waitFor();
  return page;
}
try {
  const owner = await signup("Demo Creator");
  const friend = await signup("Demo Friend");
  await click(owner, "SETTINGS");
  await click(owner, "New Circle");
  await owner.getByPlaceholder("Circle name").fill("Demo Circle");
  await click(owner, "CREATE CIRCLE");
  await click(owner, "GET INVITE CODE");
  const code = await owner
    .getByText(/^PACT-[A-Z0-9]{12}$/)
    .first()
    .innerText();
  await friend.goto(base + "/invite/" + code);
  await click(friend, "JOIN CIRCLE");
  await friend.waitForURL("**/circle/*");
  for (const [decision, result, amount] of [
    ["APPROVE", "released", "$100.00"],
    ["REJECT", "forfeited", "$90.00"],
    ["CANCEL", "released", "$90.00"],
  ]) {
    await owner.goto(base);
    await click(owner, "+");
    await owner.getByPlaceholder("Title", { exact: true }).fill("Demo " + decision);
    await owner.getByPlaceholder("Amount", { exact: true }).fill("10");
    for (const label of [
      ">",
      "12",
      "HH",
      "09",
      "MM",
      "45",
      "STAKE $10.00 · CREATE PACT",
    ])
      await click(owner, label);
    if (decision === "CANCEL") {
      await click(owner, "EDIT DETAILS");
      await owner.getByPlaceholder("Commitment title").fill("Edited demo");
      await click(owner, "SAVE CHANGES");
      await text(owner, "Edited demo").waitFor();
      await click(owner, "CANCEL PACT & REFUND");
      await click(owner, "CONFIRM CANCELLATION");
      await text(owner, "Demo escrow · released").waitFor();
      await owner.goto(base);
      await text(owner, amount).waitFor();
      console.log("cancelled", amount);
      continue;
    }
    await click(owner, "SUBMIT PROOF");
    const chooser = owner.waitForEvent("filechooser");
    await click(owner, "CHOOSE PHOTO");
    await (
      await chooser
    ).setFiles({
      name: "proof.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
        "base64",
      ),
    });
    await click(owner, "SUBMIT FOR REVIEW");
    await text(owner, "Photo evidence submitted").waitFor();
    const path = owner.url();
    await friend.goto(base);
    await click(friend, "Demo " + decision);
    await click(friend, "REVIEW PROOF");
    await click(friend, decision);
    await text(friend, "Demo escrow · " + result).waitFor();
    await owner.goto(path);
    await text(owner, "Demo escrow · " + result).waitFor();
    await owner.goto(base);
    await text(owner, amount).waitFor();
    assert.equal(await text(owner, amount).innerText(), amount);
    console.log(result, amount);
  }
} finally {
  await browser.close();
}
