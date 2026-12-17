import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = "http://127.0.0.1:8080";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ baseURL });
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
  await page.context().setOffline(true);
  await search.fill("pay_205_17");
  await search.press("Enter");
  await page.getByRole("status").filter({ hasText: /offline/ }).waitFor();
  await page.context().setOffline(false);
  await page.getByRole("cell", { name: "pay_205_17", exact: true }).waitFor();

  // A fresh context has no worker left over from the successful startup.
  const blocked = await browser.newPage({ baseURL });
  blocked.setDefaultTimeout(10_000);
  await blocked.addInitScript(() => {
    navigator.serviceWorker.register = async () => {
      throw new Error("Worker registration blocked");
    };
  });
  let paymentRequests = 0;
  blocked.on("request", request => {
    if (new URL(request.url()).pathname === "/api/payments") paymentRequests++;
  });
  const failure = blocked.waitForEvent("console", message => message.text() === "mock.start.failed");
  await blocked.goto("/");
  await failure;
  await blocked.getByRole("alert").filter({ hasText: /Something went wrong/ }).waitFor();
  assert.equal(await blocked.getByRole("searchbox").count(), 0);
  assert.equal(paymentRequests, 0);
  console.log("Demo passed startup, pagination, reload, offline and failure recovery checks.");
} finally {
  await browser.close();
}
