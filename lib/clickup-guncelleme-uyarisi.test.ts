import { describe, expect, it } from "vitest";

import {
  CLICKUP_GUNCELLENEMEDI,
  clickupUyarisi,
} from "@/lib/clickup-guncelleme-uyarisi";
import { YENILEME_METINLERI } from "@/lib/yenileme";

describe("clickupUyarisi", () => {
  it("log yoksa uyarı yok", () => {
    expect(clickupUyarisi(null)).toEqual({ tur: "yok" });
  });

  it("son senkron başarısızsa 'ClickUp verisi güncellenemedi' der", () => {
    expect(clickupUyarisi({ result: "failed", rejected: 0 })).toEqual({
      tur: "basarisiz",
      metin: CLICKUP_GUNCELLENEMEDI,
    });
  });

  it("kısmi başarılıysa alınamayan görev sayısını yazar", () => {
    expect(clickupUyarisi({ result: "partial", rejected: 3 })).toEqual({
      tur: "kismi",
      alinamayan: 3,
      metin: "3 görev alınamadı.",
    });
  });

  it("kısmi ama sayı yoksa genel kısmi metnini yazar", () => {
    const u = clickupUyarisi({ result: "partial", rejected: 0 });
    expect(u).toEqual({
      tur: "kismi",
      alinamayan: 0,
      metin: YENILEME_METINLERI.kismi,
    });
  });

  it("sonraki başarılı güncellemede uyarı kalkar", () => {
    expect(clickupUyarisi({ result: "success", rejected: 0 })).toEqual({
      tur: "yok",
    });
  });

  it("bilinmeyen sonuçta uyarı göstermez", () => {
    expect(clickupUyarisi({ result: "running", rejected: 0 })).toEqual({
      tur: "yok",
    });
  });
});
