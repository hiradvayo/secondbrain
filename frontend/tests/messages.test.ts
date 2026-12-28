import { describe, expect, it } from "vitest";

import en from "../messages/en.json";
import fa from "../messages/fa.json";

/** Flattens nested messages into "a.b.c" -> text. */
function flatten(node: object, prefix = ""): [string, string][] {
  return Object.entries(node).flatMap(([key, value]) =>
    typeof value === "string" ? [[prefix + key, value]] : flatten(value, `${prefix}${key}.`),
  );
}

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe("translations", () => {
  const english = new Map(flatten(en));
  const persian = new Map(flatten(fa));

  it("have the same keys in both languages", () => {
    expect([...persian.keys()].sort()).toEqual([...english.keys()].sort());
  });

  it("use the same placeholders", () => {
    for (const [key, text] of english) {
      expect(placeholders(persian.get(key) ?? ""), key).toEqual(placeholders(text));
    }
  });

  it("are never empty", () => {
    for (const [key, text] of [...english, ...persian]) expect(text.trim(), key).not.toBe("");
  });
});
