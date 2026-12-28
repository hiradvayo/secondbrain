import { describe, expect, it } from "vitest";

import { isReadiness } from "@/features/system/readiness";

describe("isReadiness", () => {
  it("accepts a health response", () => {
    expect(isReadiness({ status: "ok", database: "ok", queue: "ok", ai: "unavailable" })).toBe(true);
  });

  it.each([null, "ok", {}, { status: "ok" }, { status: "ok", database: 1, queue: "ok", ai: "ok" }])(
    "rejects %j",
    (value) => {
      expect(isReadiness(value)).toBe(false);
    },
  );
});
