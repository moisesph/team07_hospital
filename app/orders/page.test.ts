import { describe, expect, it, vi } from "vitest";

const { redirect } = vi.hoisted(() => ({
  redirect: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect,
  usePathname: () => "/",
}));
vi.mock("next/link", () => ({
  default: "a",
}));

import OrdersPage from "./page";
import { navigationItems } from "../../components/layout/Navigation";

describe("Orders navigation", () => {
  it("points the Orders link to delivery tracking", () => {
    expect(
      navigationItems.find((item) => item.label === "Orders")?.href,
    ).toBe("/delivery-tracking");
  });

  it("redirects the legacy Orders route to delivery tracking", () => {
    OrdersPage();

    expect(redirect).toHaveBeenCalledWith("/delivery-tracking");
  });
});
