import { beforeEach, describe, expect, it, vi } from "vitest";

const insert = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/servis", () => ({
  servisIstemcisi: () => ({ schema: () => ({ from: () => ({ insert }) }) }),
}));

import { BASARI_ARALIGI_MS, ekranLogunuYaz } from "./ekran-logu-deposu";

const yaz = (
  kaynak: string,
  ms: number,
  sonuc: "success" | "partial" | "failed" = "success",
) =>
  ekranLogunuYaz(kaynak, {
    baslangic: new Date(ms),
    bitis: new Date(ms),
    sonuc,
    islenen: 1,
    reddedilen: 0,
    hatalar: [],
  });

beforeEach(() => insert.mockReset().mockResolvedValue({ error: null }));

describe("ekranLogunuYaz", () => {
  it("başarılı okumayı kaynak başına 5 dakikada bir yazar", async () => {
    await yaz("a", 0);
    await yaz("a", BASARI_ARALIGI_MS - 1);
    await yaz("b", 1);
    expect(insert).toHaveBeenCalledTimes(2);
    await yaz("a", BASARI_ARALIGI_MS);
    expect(insert).toHaveBeenCalledTimes(3);
  });

  it("hatayı her zaman, ardından gelen ilk başarıyı beklemeden yazar", async () => {
    await yaz("c", 0);
    await yaz("c", 1, "failed");
    await yaz("c", 2, "failed");
    await yaz("c", 3);
    expect(insert).toHaveBeenCalledTimes(4);
  });

  it("yazılamayan satır sonrakini engellemez", async () => {
    insert.mockResolvedValueOnce({ error: { message: "x" } });
    await expect(yaz("d", 0)).rejects.toThrow("x");
    await yaz("d", 1);
    expect(insert).toHaveBeenCalledTimes(2);
  });
});
