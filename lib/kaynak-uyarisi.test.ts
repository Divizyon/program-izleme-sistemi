import { describe, expect, it } from "vitest";

import {
  alinamayanKayitMetni,
  KAYNAK_ULASILAMIYOR,
  OKUNAN_KAYNAK_ADLARI,
  VERI_YOK,
} from "./kaynak-uyarisi";
import {
  okumaAnindanGuncelleme,
  sonGuncellemeyiBicimle,
} from "./son-guncelleme";

describe("kaynak uyarı alanı (E4-T07)", () => {
  it("her kaynağın başarısız okuma metni kaynağın adını taşır", () => {
    for (const kaynak of ["gunluk", "marketplace", "degerlendirme"] as const) {
      expect(KAYNAK_ULASILAMIYOR[kaynak]).toContain(
        OKUNAN_KAYNAK_ADLARI[kaynak],
      );
      expect(KAYNAK_ULASILAMIYOR[kaynak]).toMatch(/şu an ulaşılamıyor\.$/);
    }
  });

  it("ortak boş metni 'Veri yok'", () => {
    expect(VERI_YOK).toBe("Veri yok");
  });

  it("kısmi metni sayıyı söyler; sayı bilinmiyorsa null", () => {
    expect(alinamayanKayitMetni(4)).toBe("4 kayıt alınamadı.");
    expect(alinamayanKayitMetni(0)).toBeNull();
    expect(alinamayanKayitMetni(null)).toBeNull();
  });

  it("alınamayan sayısı import_log.rejected'tan, yalnızca kısmi okumada gelir", () => {
    const satir = {
      finished_at: "2026-12-16T06:40:00Z",
      started_at: "2026-12-16T06:39:58Z",
    };
    expect(
      sonGuncellemeyiBicimle({ ...satir, result: "partial", rejected: 2 }),
    ).toMatchObject({ durum: "var", sonuc: "partial", alinamayan: 2 });
    expect(
      sonGuncellemeyiBicimle({ ...satir, result: "success", rejected: 0 }),
    ).not.toHaveProperty("alinamayan");
  });

  it("bu istekteki kısmi okumanın sayısı ekrana taşınır", () => {
    expect(
      okumaAnindanGuncelleme({
        sonuc: "partial",
        bitis: new Date("2026-12-16T06:40:00Z"),
        reddedilen: 5,
      }),
    ).toMatchObject({ sonuc: "partial", alinamayan: 5 });
  });
});
