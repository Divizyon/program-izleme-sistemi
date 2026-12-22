import { createClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OKUMA_SURESI_MS, sureliFetch } from "./sureli-fetch";

// Hiç yanıt vermeyen sunucu: yalnız iptal edilince reddeder.
const askida = vi.fn(
  (_adres: unknown, s?: RequestInit) =>
    new Promise<Response>((_, reddet) => {
      s?.signal?.addEventListener("abort", () => reddet(s.signal!.reason));
    }),
);

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", askida);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  askida.mockClear();
});

describe("sureliFetch", () => {
  it("yanıtsız okumayı süre dolunca keser, yeniden denemez, hata döner", async () => {
    const istemci = createClient("http://localhost:1", "anahtar", {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: sureliFetch },
    });
    const sonuc = istemci
      .from("t")
      .select("id")
      .then((s) => s);
    await vi.advanceTimersByTimeAsync(OKUMA_SURESI_MS * 5);
    expect((await sonuc).error).not.toBeNull();
    expect(askida).toHaveBeenCalledTimes(1);
  });

  it("dosya isteğine süre koymaz", () => {
    void sureliFetch("http://localhost:1/storage/v1/object/x", {});
    expect(askida.mock.calls[0]?.[1]?.signal).toBeUndefined();
  });
});
