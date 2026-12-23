import { describe, expect, it } from "vitest";

import {
  EKRANLAR,
  type Ekran,
  ROLLER,
  type Rol,
  ekranBul,
  izlemeRolunuSec,
  ekraniGorebilir,
  erisimDurumu,
  kisiselVeriyiGorebilir,
  programIzlemeyeGirebilir,
  rolCoz,
} from "./yetki";

// docs/kurallar/rol-ve-ekran-yetkileri.md'deki matrisin birebir kopyası.
// Matris değişirse önce belge, sonra bu tablo değişir.
const MATRIS: Record<Ekran, Record<Rol, boolean>> = {
  ozet: { direktor: true },
  raporlar: { direktor: true },
  erisim_kayitlari: { direktor: true },
  ekip_ozeti: { direktor: true },
  katilimci_listesi: { direktor: true },
  katilimci_tum_listesi: { direktor: true },
  katilimci_detayi: { direktor: true },
  direktorluk_ozeti: { direktor: true },
  gunluk_aktiflik: { direktor: true },
  gunluk_talepler: { direktor: true },
  talep_destek: { direktor: true },
  yeni_medya_programi: { direktor: true },
  animasyon_programi: { direktor: true },
  kritik_esik: { direktor: true },
  haftalik_grafik: { direktor: true },
  ekip_haftalik_karsilastirma: { direktor: true },
  etkinlikler: { direktor: true },
  uretim_urunleri: { direktor: true },
  urun_detayi: { direktor: true },
  ekip_haftalik_degisim: { direktor: true },
  katilimci_haftalik_degisim: { direktor: true },
  ekip_listesi: { direktor: true },
  program_ilerlemesi: { direktor: true },
  ekip_360_detayi: { direktor: true },
  tamamlanan_isler: { direktor: true },
  bekleyen_isler: { direktor: true },
  plan_ozeti: { direktor: true },
  ilk_guncel_plan: { direktor: true },
  baslangic_plani: { direktor: true },
  kapanis_sonucu: { direktor: true },
  program_raporu: { direktor: true },
  urun_hedefi: { direktor: true },
  eslesmeyen_kayitlar: { direktor: true },
  kaynak_durumu: { direktor: true },
  degerlendirme_360: { direktor: true },
  ilerleme_esikleri: { direktor: true },
  uyarilar: { direktor: true },
  uyari_ayarlari: { direktor: true },
};

const ekranlar = Object.keys(EKRANLAR) as Ekran[];

describe("rolCoz", () => {
  it.each(ROLLER)("'%s' değerini tanır", (rol) => {
    expect(rolCoz(rol)).toBe(rol);
  });

  it.each([
    null,
    undefined,
    "",
    "katilimci",
    "admin",
    "Direktor",
    " direktor",
    "direktorluk",
    "program_ekibi",
    "mentor",
  ])("%j değerini rol saymaz", (deger) => {
    expect(rolCoz(deger)).toBeNull();
  });
});

describe("programIzlemeyeGirebilir (Kural 2)", () => {
  it("Direktörlük girer", () => {
    expect(programIzlemeyeGirebilir("direktor")).toBe(true);
  });

  it("rolü olmayan kullanıcı giremez", () => {
    expect(programIzlemeyeGirebilir(null)).toBe(false);
  });
});

describe("ekraniGorebilir: rol × ekran matrisi", () => {
  it("matris bütün ekranları kapsıyor", () => {
    expect(Object.keys(MATRIS).sort()).toEqual([...ekranlar].sort());
  });

  for (const rol of ROLLER) {
    describe(rol, () => {
      it.each(ekranlar)("%s", (ekran) => {
        expect(ekraniGorebilir(rol, ekran)).toBe(MATRIS[ekran][rol]);
      });
    });
  }

  it.each(ekranlar)("rolü olmayan kullanıcı %s ekranını göremez", (ekran) => {
    expect(ekraniGorebilir(null, ekran)).toBe(false);
  });

  it("Direktörlük bireysel ekranları da görür (Kural 6 kaldırıldı)", () => {
    const bireysel = ekranlar.filter((e) => EKRANLAR[e].veri === "bireysel");
    expect(bireysel.length).toBeGreaterThan(0);
    for (const ekran of bireysel)
      expect(ekraniGorebilir("direktor", ekran)).toBe(true);
  });
});

describe("kisiselVeriyiGorebilir (Kural 5)", () => {
  it("Direktörlük katılımcıların kişisel verisini görür", () => {
    expect(kisiselVeriyiGorebilir("direktor")).toBe(true);
  });

  it("rolü olmayan kullanıcı kimsenin verisini görmez", () => {
    expect(kisiselVeriyiGorebilir(null)).toBe(false);
  });
});

describe("ekranBul", () => {
  it.each([
    // Selçuk, 20 Ara: açılış panosu Direktörlük Özeti.
    ["/", "ozet"],
    ["/katilim", "ekip_ozeti"],
    ["/katilim/", "ekip_ozeti"],
    ["/katilim/katilimcilar", "katilimci_listesi"],
    ["/katilim/liste", "katilimci_tum_listesi"],
    ["/katilim/katilimcilar/3f2b-uuid", "katilimci_detayi"],
    ["/katilim/katilimcilar/3f2b-uuid?hafta=12", "katilimci_detayi"],
    ["/katilim/toplu", "direktorluk_ozeti"],
    ["/katilim/haftalik", "haftalik_grafik"],
    ["/katilim/haftalik/ekipler", "ekip_haftalik_karsilastirma"],
    ["/etkinlikler", "etkinlikler"],
    ["/uretim", "uretim_urunleri"],
    ["/uretim/7c1e-uuid", "urun_detayi"],
    ["/katilim/kritik-esik", "kritik_esik"],
    ["/katilim/degisim", "ekip_haftalik_degisim"],
    ["/katilim/degisim/katilimcilar", "katilimci_haftalik_degisim"],
    ["/eslesmeyen-kayitlar", "eslesmeyen_kayitlar"],
    ["/eslesmeyen-kayitlar?kaynak=gunluk", "eslesmeyen_kayitlar"],
    ["/kaynak-durumu", "kaynak_durumu"],
    ["/degerlendirme", "degerlendirme_360"],
    ["/degerlendirme/esikler", "ilerleme_esikleri"],
    ["/program/tamamlanan", "tamamlanan_isler"],
    ["/program/bekleyen", "bekleyen_isler"],
    ["/program/urun-hedefi", "urun_hedefi"],
    ["/uyarilar", "uyarilar"],
    ["/uyari-ayarlari", "uyari_ayarlari"],
    ["/program/urun-hedefi?donem=3", "urun_hedefi"],
  ] as const)("%s → %s", (adres, ekran) => {
    expect(ekranBul(adres)).toBe(ekran);
  });

  it.each([
    "/ozet",
    "/baska",
    "/katilim/katilimcilar/a/b",
    "/katilimxyz",
    // Kapatılan CSV yükleme ekranı (Selçuk, 7 Aralık).
    "/katilim/csv-yukleme",
    // Kritik devamsızlar ayrı ekran değil; katılımcı listesinde etiket ve
    // filtre (T-27.1, T-28.1).
    "/katilim/kritik",
  ])("%s bir ekran değil", (adres) => {
    expect(ekranBul(adres)).toBeNull();
  });
});

describe("erisimDurumu (tamamlanma koşulları)", () => {
  const katilimciAdresi = "/katilim/katilimcilar/3f2b-uuid";

  it("Direktörlük bireysel katılımcı adreslerini açar", () => {
    expect(erisimDurumu({ rol: "direktor" }, katilimciAdresi)).toBe(200);
    expect(erisimDurumu({ rol: "direktor" }, "/katilim/katilimcilar")).toBe(
      200,
    );
    expect(
      erisimDurumu({ rol: "direktor" }, "/katilim/degisim/katilimcilar"),
    ).toBe(200);
  });

  it("Direktörlük toplu ekranları açar", () => {
    expect(erisimDurumu({ rol: "direktor" }, "/katilim/toplu")).toBe(200);
    expect(erisimDurumu({ rol: "direktor" }, "/katilim/haftalik")).toBe(200);
  });

  it("yetkisiz roller Program İzleme'yi açamıyor", () => {
    for (const { adres } of Object.values(EKRANLAR)) {
      expect(erisimDurumu({ rol: null }, adres.replace("[id]", "x"))).toBe(403);
    }
  });

  it("rolü olmayan kullanıcı var olmayan adreste de 403 alır", () => {
    expect(erisimDurumu({ rol: null }, "/yok")).toBe(403);
  });

  it("oturum yoksa 401 döner", () => {
    expect(erisimDurumu(null, katilimciAdresi)).toBe(401);
  });

  it("yetkili rol bilinmeyen adreste 404 alır", () => {
    expect(erisimDurumu({ rol: "direktor" }, "/yok")).toBe(404);
  });
});

describe("izlemeRolunuSec", () => {
  const simdi = new Date("2026-12-06T10:00:00Z");

  it("direktor atamasını rol olarak verir", () => {
    expect(izlemeRolunuSec([{ anahtar: "direktor", bitis: null }], simdi)).toBe(
      "direktor",
    );
  });

  it("ataması olmayan kullanıcının rolü yok", () => {
    expect(izlemeRolunuSec([], simdi)).toBeNull();
  });

  it("süresi dolmuş atama sayılmaz", () => {
    expect(
      izlemeRolunuSec(
        [{ anahtar: "direktor", bitis: "2026-12-06T09:59:59Z" }],
        simdi,
      ),
    ).toBeNull();
  });

  it("süresi henüz dolmamış atama sayılır", () => {
    expect(
      izlemeRolunuSec(
        [{ anahtar: "direktor", bitis: "2026-12-07T00:00:00Z" }],
        simdi,
      ),
    ).toBe("direktor");
  });

  it("tanınmayan anahtar atlanır, geçerli olan seçilir", () => {
    expect(
      izlemeRolunuSec(
        [
          { anahtar: "program_ekibi", bitis: null },
          { anahtar: "direktor", bitis: null },
        ],
        simdi,
      ),
    ).toBe("direktor");
  });
});

describe("kişi düzeyi ekranlar (E8-T12 · IZL-US8.3.3)", () => {
  const bireysel = Object.values(EKRANLAR).filter((e) => e.veri === "bireysel");
  const adres = (a: string) =>
    a.replace("[id]", "00000000-0000-4000-8000-000000000001");

  it("listede en az katılımcı detayı ve uyarılar var", () => {
    expect(bireysel.map((e) => e.adres)).toEqual(
      expect.arrayContaining(["/katilim/katilimcilar/[id]", "/uyarilar"]),
    );
  });

  it.each(bireysel.map((e) => [e.adres] as const))(
    "%s: oturumsuz 401, rolsüz 403, Direktörlük 200",
    (a) => {
      expect(erisimDurumu(null, adres(a))).toBe(401);
      expect(erisimDurumu({ rol: null }, adres(a))).toBe(403);
      expect(erisimDurumu({ rol: "direktor" }, adres(a))).toBe(200);
    },
  );
});
