import { beforeEach, describe, expect, it, vi } from "vitest";

const signOut = vi.fn(async () => ({ error: null }));
const redirect = vi.fn((adres: string) => {
  throw new Error(`redirect:${adres}`);
});

vi.mock("next/navigation", () => ({ redirect: (a: string) => redirect(a) }));
vi.mock("@/lib/supabase/sunucu", () => ({
  sunucuIstemcisi: async () => ({ auth: { signOut } }),
}));

import { cikisYap } from "./actions";

describe("cikisYap (T-0.12)", () => {
  beforeEach(() => {
    signOut.mockClear();
    redirect.mockClear();
  });

  it("oturumu yalnızca bu cihazda kapatır (scope: local)", async () => {
    await expect(cikisYap()).rejects.toThrow("redirect:/giris");
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("çıkıştan sonra girişe döner", async () => {
    await expect(cikisYap()).rejects.toThrow();
    expect(redirect).toHaveBeenCalledWith("/giris");
  });
});
