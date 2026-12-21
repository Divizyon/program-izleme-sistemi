import { afterEach, describe, expect, it, vi } from "vitest";

import { loguDene, OKUMA_HATA_KODU, okumaHatasiKaydi } from "./okuma-logu";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("okumaHatasiKaydi", () => {
  it("veritabanı kodu varsa nedenin başına yazar", () => {
    const hata = Object.assign(new Error("bağlantı koptu"), {
      code: "PGRST301",
    });
    expect(okumaHatasiKaydi("okuma", hata)).toEqual({
      kod: OKUMA_HATA_KODU,
      asama: "okuma",
      neden: "PGRST301: bağlantı koptu",
    });
  });

  it("kod yoksa yalnızca mesaj; Error olmayan değer metne çevrilir", () => {
    expect(okumaHatasiKaydi("okuma", new Error("zaman aşımı")).neden).toBe(
      "zaman aşımı",
    );
    expect(okumaHatasiKaydi("okuma", "beklenmedik").neden).toBe("beklenmedik");
  });
});

describe("loguDene · istek dışında (after kullanılamaz, hemen yazılır)", () => {
  it("yazma başarılıysa sessizce biter", async () => {
    const yaz = vi.fn(async () => {});
    await loguDene("gunluk", yaz);
    expect(yaz).toHaveBeenCalledTimes(1);
  });

  it("yazma hata verirse fırlatmaz, sunucu log'una kaynakla not düşer", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(
      loguDene("marketplace", async () => {
        throw new Error("Aktarım log'u yazılamadı: x");
      }),
    ).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledWith("[import-log] satır yazılamadı", {
      kaynak: "marketplace",
      mesaj: "Aktarım log'u yazılamadı: x",
    });
  });
});
