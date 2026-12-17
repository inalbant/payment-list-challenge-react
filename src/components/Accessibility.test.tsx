import "@testing-library/jest-dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { afterAll, beforeAll, expect, it } from "vitest";
import App from "../App";
import { I18N } from "../constants/i18n";
import { server } from "../mocks/node";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());

it("supports keyboard search, clearing and pagination without losing focus", async () => {
  const user = userEvent.setup();
  render(<App />);
  await screen.findByText("pay_134_1");
  const input = screen.getByRole("searchbox", { name: I18N.SEARCH_LABEL });
  const currency = screen.getByRole("combobox", { name: I18N.CURRENCY_FILTER_LABEL });
  expect(screen.getByLabelText(I18N.SEARCH_LABEL)).toBe(input);
  expect(screen.getByLabelText(I18N.CURRENCY_FILTER_LABEL)).toBe(currency);
  await user.tab();
  expect(input).toHaveFocus();
  await user.keyboard("pay_134_2{Enter}");
  expect(screen.getByText(I18N.SEARCH_LABEL)).toBeVisible();
  expect(screen.getByText(I18N.CURRENCY_FILTER_LABEL)).toBeVisible();
  await waitFor(() => expect(screen.getAllByRole("row")).toHaveLength(2));
  expect(input).toHaveFocus();

  await user.tab();
  await user.tab();
  expect(screen.getByRole("combobox")).toHaveFocus();
  await user.tab();
  expect(screen.getByRole("button", { name: I18N.CLEAR_FILTERS })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(input).toHaveFocus();
  await screen.findByText("pay_134_1");

  const next = screen.getByRole("button", { name: I18N.NEXT_BUTTON });
  await user.tab();
  await user.tab();
  await user.tab();
  expect(screen.getByRole("group", { name: I18N.TABLE_SCROLL_LABEL })).toHaveFocus();
  await user.tab();
  expect(next).toHaveFocus();
  await user.keyboard("{Enter}");
  await screen.findByText("pay_456_1");
  expect(screen.getByRole("region", { name: I18N.PAGE_TITLE })).toHaveFocus();
  await waitFor(() => expect(window.location.search).toBe("?page=2"));

  // JSDOM has no layout engine for colour contrast checks.
  const result = await axe.run(document.body, {
    rules: { "color-contrast": { enabled: false } },
  });
  expect(result.violations).toEqual([]);
});
