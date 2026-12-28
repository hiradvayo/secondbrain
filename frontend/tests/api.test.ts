import { afterEach, describe, expect, it, vi } from "vitest";

import { describeDevice } from "@/features/account/device";
import { api, readCookie } from "@/lib/api";

afterEach(() => vi.unstubAllGlobals());

function stub(response: Response) {
  const fetch = vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("document", { cookie: "a=1; sb_csrf=token123" });
  return fetch;
}

describe("api", () => {
  it("sends the CSRF token on changing requests only", async () => {
    const fetch = stub(new Response(null, { status: 204 }));
    await api("/auth/logout", { method: "POST" });
    expect(fetch.mock.calls[0][1].headers).toEqual({ "X-CSRF-Token": "token123" });

    stub(Response.json({ ok: true }));
    await api("/auth/me");
    expect(vi.mocked(globalThis.fetch).mock.calls[0][1]?.headers).toEqual({});
  });

  it("keeps the server's error code", async () => {
    stub(Response.json({ code: "bad_credentials" }, { status: 401 }));
    await expect(api("/auth/me")).rejects.toMatchObject({ status: 401, code: "bad_credentials" });
  });

  it("reads a cookie by its exact name", () => {
    expect(readCookie("xsb_csrf=no; sb_csrf=yes", "sb_csrf")).toBe("yes");
    expect(readCookie("", "sb_csrf")).toBe("");
  });
});

describe("describeDevice", () => {
  it("names the browser and system", () => {
    const chrome = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) Chrome/140.0 Safari/537.36";
    expect(describeDevice(chrome)).toBe("Chrome · macOS");
    expect(describeDevice("Mozilla/5.0 (Linux; Android 15) SecondBrainApp/1")).toBe(
      "SecondBrain Android app · Android",
    );
  });
});
