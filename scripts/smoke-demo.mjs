import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ baseURL: "http://127.0.0.1:8080" });
  page.setDefaultTimeout(10_000);

  const firstRequest = page.waitForResponse(response =>
    new URL(response.url()).pathname === "/api/payments"
  );
  await page.goto("/");
  const response = await firstRequest;
  assert.equal(response.fromServiceWorker(), true, "Expected a response from MSW");
  assert.equal(response.status(), 200);
  await page.getByRole("cell", { name: "pay_134_1", exact: true }).waitFor();
  assert.equal(await page.getByRole("row").count(), 6);

  await page.getByRole("button", { name: /Next/ }).click();
  await page.getByRole("cell", { name: "pay_456_1", exact: true }).waitFor();
  await page.waitForURL("/?page=2");
  await page.reload();
  await page.getByRole("cell", { name: "pay_456_1", exact: true }).waitFor();

  const search = page.getByRole("searchbox");
  await search.fill("pay_500");
  await search.press("Enter");
  await page.getByRole("alert").filter({ hasText: /Internal server error/ }).waitFor();
  await page.getByRole("button", { name: "Clear Filters" }).click();
  await page.getByRole("cell", { name: "pay_134_1", exact: true }).waitFor();
  console.log("Demo passed MSW, pagination, reload and error recovery checks.");
} finally {
  await browser.close();
}
