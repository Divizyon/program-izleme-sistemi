import { describe, expect, it } from "vitest";

import type { Kaynak, KaynakOkumasi } from "@/lib/kaynak-durumu";
import type { SonGuncellemeVerisi } from "@/lib/son-guncelleme";

import {
  KART_VERI_YOK,
  kartDurumu,
  kartOkumalari,
  type KartVerileri,
  ozetKartlari,
} from "./kart-durumu";

const basarili = (bitis: string): KaynakOkumasi => ({
  durum: "tamam",
  satir: { finished_at: bitis, started_at: bitis, result: "success" },
});
const basarisiz: KaynakOkumasi = {
  durum: "tamam",
  satir: {
    finished_at: "2026-12-15T09:00:00Z",
    started_at: "2026-12-15T09:00:00Z",
    result: "failed",
  },
};
const kayitYok: KaynakOkumasi = { durum: "tamam", satir: null };
const okunamadi: KaynakOkumasi = { durum: "hata" };

const HEPSI_TAMAM: Record<Kaynak, KaynakOkumasi> = {
  gunluk: basarili("2026-12-15T06:30:00Z"),
  degerlendirme: basarili("2026-12-14T07:00:00Z"),
  marketplace: basarili("2026-12-15T05:00:00Z"),
  clickup: basarili("2026-12-15T08:15:00Z"),
};

/** import_log'daki son başarılı okuma (sonBasariliGuncellemeyiOku). */
const SON_BASARILI: SonGuncellemeVerisi = {
  durum: "var",
  zamanMetni: "14.12.2026 08:00",
  sonuc: "partial",
  sonucMetni: "Kısmi başarılı",
  alinamayan: 2,
};
const HIC_YOK: SonGuncellemeVerisi = {
  durum: "yok",
  metin: "Henüz güncelleme kaydı yok",
};
const TIRE: SonGuncellemeVerisi = { durum: "yok", metin: "—" };

describe("kartDurumu (E8-T06)", () => {
  it("kaynak güncelse içerik ve son başarılı güncelleme (Türkiye saati)", () => {
    expect(kartDurumu("gunluk", HEPSI_TAMAM.gunluk, SON_BASARILI)).toEqual({
      tur: "icerik",
      kaynak: "gunluk",
      sonGuncelleme: {
        durum: "var",
        zamanMetni: "15.12.2026 09:30",
        sonuc: "success",
        sonucMetni: "Başarılı",
      },
    });
  });

  it("kaynağa ulaşılamazsa hata; son başarılı okumanın zamanı yazar, kısmi uyarısı çıkmaz (AC-2)", () => {
    for (const okuma of [okunamadi, basarisiz]) {
      expect(kartDurumu("marketplace", okuma, SON_BASARILI)).toEqual({
        tur: "hata",
        kaynak: "marketplace",
        sonGuncelleme: {
          durum: "var",
          zamanMetni: "14.12.2026 08:00",
          sonuc: null,
          sonucMetni: null,
        },
      });
    }
  });

  it("hata ve hiç başarılı okuma yoksa son başarılı güncelleme '—'", () => {
    expect(kartDurumu("gunluk", okunamadi, HIC_YOK).sonGuncelleme).toEqual(
      TIRE,
    );
  });

  it("kartın kendi okuması hata verirse kaynak güncel olsa da hata", () => {
    const d = kartDurumu("gunluk", HEPSI_TAMAM.gunluk, SON_BASARILI, {
      durum: "hata",
    });
    expect(d.tur).toBe("hata");
  });

  it("ClickUp kartında ortak bileşen genel metni yazar (kaynak null)", () => {
    expect(kartDurumu("clickup", okunamadi, HIC_YOK).kaynak).toBeNull();
  });

  it("kaynakta henüz veri yoksa boş durum, son başarılı '—' (AC-3)", () => {
    expect(kartDurumu("clickup", kayitYok, HIC_YOK)).toEqual({
      tur: "bos",
      kaynak: null,
      sonGuncelleme: TIRE,
    });
    expect(
      kartDurumu("gunluk", HEPSI_TAMAM.gunluk, SON_BASARILI, { durum: "bos" })
        .tur,
    ).toBe("bos");
  });

  it("boş durumun metni E4'ün ortak 'Veri yok' sabitidir", () => {
    expect(KART_VERI_YOK).toBe("Veri yok");
  });

  it("kartın verdiği zaman import_log zamanının yerine geçer (360°: içeriğin son değiştiği an)", () => {
    const d = kartDurumu(
      "degerlendirme",
      HEPSI_TAMAM.degerlendirme,
      SON_BASARILI,
      { durum: "var", zaman: new Date("2026-12-10T12:00:00Z") },
    );
    expect(d.sonGuncelleme).toMatchObject({
      durum: "var",
      zamanMetni: "10.12.2026 15:00",
    });
  });

  it("son çalışması henüz bitmemiş kaynak boş sayılmaz; zamanı bilinmez", () => {
    const suruyor: KaynakOkumasi = {
      durum: "tamam",
      satir: {
        finished_at: null,
        started_at: "2026-12-15T09:00:00Z",
        result: null,
      },
    };
    expect(kartDurumu("gunluk", suruyor, SON_BASARILI)).toEqual({
      tur: "icerik",
      kaynak: "gunluk",
      sonGuncelleme: TIRE,
    });
  });

  it("kısmi başarılı çalışmada içerik; sayı verilmez, kartta genel kısmi metni (T-52.2)", () => {
    const kismi: KaynakOkumasi = {
      durum: "tamam",
      satir: {
        finished_at: "2026-12-15T06:30:00Z",
        started_at: "2026-12-15T06:00:00Z",
        result: "partial",
      },
    };
    const d = kartDurumu("marketplace", kismi, SON_BASARILI);
    expect(d.tur).toBe("icerik");
    expect(d.sonGuncelleme).toEqual({
      durum: "var",
      zamanMetni: "15.12.2026 09:30",
      sonuc: "partial",
      sonucMetni: "Kısmi başarılı",
    });
  });
});

describe("ozetKartlari (E8-T06)", () => {
  const SON: Partial<Record<Kaynak, SonGuncellemeVerisi>> = {
    gunluk: SON_BASARILI,
    marketplace: SON_BASARILI,
  };

  it("bir kaynağın hatası yalnız kendi kartını etkiler (AC-1)", () => {
    const kartlar = ozetKartlari(
      { ...HEPSI_TAMAM, marketplace: okunamadi },
      SON,
    );
    expect(kartlar.map((k) => [k.kod, k.durum.tur])).toEqual([
      ["katilim", "icerik"],
      ["uretim", "icerik"],
      ["gelisim", "icerik"],
      ["destek", "icerik"],
      ["urun_hedefi", "hata"],
    ]);
  });

  it("her kartta son güncelleme var (AC-5)", () => {
    for (const k of ozetKartlari(HEPSI_TAMAM, SON)) {
      expect(k.durum.sonGuncelleme.durum).toBe("var");
    }
  });

  it("son başarılı okuması verilmeyen kaynak hatada '—' gösterir", () => {
    const kartlar = ozetKartlari({ ...HEPSI_TAMAM, clickup: okunamadi }, SON);
    expect(
      kartlar.find((k) => k.kod === "uretim")?.durum.sonGuncelleme,
    ).toEqual(TIRE);
  });

  it("kartın kendi okuması yalnız o kartı değiştirir", () => {
    const kartlar = ozetKartlari(HEPSI_TAMAM, SON, {
      destek: { durum: "hata" },
    });
    expect(kartlar.find((k) => k.kod === "destek")?.durum.tur).toBe("hata");
    expect(kartlar.find((k) => k.kod === "katilim")?.durum.tur).toBe("icerik");
  });

  it("kişi verisi taşımaz: yalnız kod, başlık ve durum", () => {
    for (const k of ozetKartlari(HEPSI_TAMAM, SON)) {
      expect(Object.keys(k).sort()).toEqual(["baslik", "durum", "kod"]);
      expect(Object.keys(k.durum).sort()).toEqual([
        "kaynak",
        "sonGuncelleme",
        "tur",
      ]);
    }
  });
});

describe("kartOkumalari (E8-T02…T05 okumaları)", () => {
  const hata = {
    katilim: { durum: "hata" },
    uretim: { durum: "hata" },
    gelisim: { durum: "hata" },
    destek: { durum: "hata" },
    hedef: { durum: "hata" },
  } as unknown as KartVerileri;

  it("okuması hata veren her kart hata durumuna geçer", () => {
    expect(kartOkumalari(hata)).toEqual({
      katilim: { durum: "hata" },
      uretim: { durum: "hata" },
      gelisim: { durum: "hata" },
      destek: { durum: "hata" },
      urun_hedefi: { durum: "hata" },
    });
  });

  it("bir kartın hatası ötekileri etkilemez (AC-1)", () => {
    const v = {
      ...hata,
      uretim: { durum: "tamam" },
      gelisim: { durum: "okundu", sonuc: { durum: "gorunum_yok" } },
    } as unknown as KartVerileri;
    const o = kartOkumalari(v);
    expect(o.katilim).toEqual({ durum: "hata" });
    expect(o.uretim).toEqual({ durum: "var" });
    expect(o.gelisim).toEqual({ durum: "var", zaman: null });
  });

  it("Gelişim kartının zamanı 360° sonucunun en son değiştiği an", () => {
    const v = {
      ...hata,
      gelisim: {
        durum: "okundu",
        sonuc: {
          durum: "tamam",
          satirlar: [
            { source_updated_at: "2026-12-10T09:00:00Z" },
            { source_updated_at: "2026-12-12T15:30:00Z" },
            {},
          ],
        },
      },
    } as unknown as KartVerileri;
    expect(kartOkumalari(v).gelisim).toEqual({
      durum: "var",
      zaman: new Date("2026-12-12T15:30:00Z"),
    });
  });

  it("program yoksa ürün hedefinin durumu kaynağından çıkar", () => {
    const v = { ...hata, hedef: { durum: "program_yok" } } as KartVerileri;
    expect(kartOkumalari(v)).not.toHaveProperty("urun_hedefi");
  });
});
