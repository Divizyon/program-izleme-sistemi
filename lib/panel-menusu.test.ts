import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  aktifAdres,
  aktifOge,
  MENU_DISI,
  MENU_TANIMI,
  menudekiEkranlar,
  type MenuDisiYer,
  panelMenusu,
  rozetEkle,
  sayfaSekmeleri,
  seciliSekme,
  uyariRozeti,
} from "./panel-menusu";
import { EKRANLAR, type Ekran } from "./yetki";

const sayfasiVar = (adres: string) =>
  existsSync(join(process.cwd(), "app", adres, "page.tsx"));

describe("panelMenusu (195)", () => {
  it("Direktörlük dokuz başlığı görevdeki sırayla görür; adresler EKRANLAR'dan", () => {
    const gruplar = panelMenusu("direktor");
    expect(gruplar.map((g) => g.baslik)).toEqual([
      "Direktörlük Özeti",
      "Katılımcılar",
      "Etkinlikler",
      "Yazılım Programı",
      "Yeni Medya Programı",
      "Animasyon Programı",
      "Ürünler",
      "Raporlar",
      "Talep ve Destek",
    ]);
    for (const oge of gruplar.flatMap((g) => g.ogeler)) {
      // Değerlendirme sayfaları kendi adresinde (23 Ara).
      if (oge.ekran === "degerlendirme_360")
        expect(oge.adres).toMatch(/^\/degerlendirme\/[a-z-]+\/[a-z]+$/);
      else if (oge.ekran) expect(oge.adres).toBe(EKRANLAR[oge.ekran].adres);
      else expect(oge.adres).toBeUndefined();
    }
  });

  it("üç program açılır (oklu); Katılımcılar ve Direktörlük Özeti tek bağlantı (23 Ara)", () => {
    const gruplar = panelMenusu("direktor");
    expect(gruplar.filter((g) => g.acilir).map((g) => g.baslik)).toEqual([
      "Yazılım Programı",
      "Yeni Medya Programı",
      "Animasyon Programı",
    ]);
    const degerlendirme = [
      "Değerlendirme Sonuçları",
      "Envanter Değerlendirmesi",
      "Değerlendirme Detayı",
      "Yetkinlik Seviyeleri",
    ];
    const altlar = Object.fromEntries(
      gruplar
        .filter((g) => g.acilir)
        .map((g) => [g.baslik, g.ogeler.map((o) => o.ad)]),
    );
    expect(altlar).toEqual({
      "Yazılım Programı": [
        "Program Planı",
        "Program İlerlemesi",
        "Program Sonucu",
        "Program Raporu",
        "Ekip Özeti",
        ...degerlendirme,
      ],
      "Yeni Medya Programı": degerlendirme,
      "Animasyon Programı": degerlendirme,
    });
    const katilimcilar = gruplar.find((g) => g.baslik === "Katılımcılar");
    expect(katilimcilar?.ogeler.map((o) => [o.ad, o.adres])).toEqual([
      ["Katılımcılar", "/katilim/liste"],
    ]);
    const yeniMedya = gruplar.find((g) => g.baslik === "Yeni Medya Programı");
    expect(yeniMedya?.ogeler.map((o) => o.adres)).toEqual([
      "/degerlendirme/yeni-medya/sonuclar",
      "/degerlendirme/yeni-medya/envanter",
      "/degerlendirme/yeni-medya/detay",
      "/degerlendirme/yeni-medya/seviyeler",
    ]);
    for (const g of gruplar.filter((g) => !g.acilir)) {
      expect(g.ogeler, g.baslik).toHaveLength(1);
    }
  });

  it("Talep ve Destek açık (V2, 20 Ara); Ürünler tek bağlantı (19 Ara)", () => {
    const gruplar = panelMenusu("direktor");
    expect(gruplar.flatMap((g) => g.ogeler).filter((o) => o.yakinda)).toEqual(
      [],
    );
    const talep = gruplar.find((g) => g.baslik === "Talep ve Destek");
    expect(talep?.ogeler.map((o) => o.adres)).toEqual(["/talep-destek"]);
    const urunler = gruplar.find((g) => g.baslik === "Ürünler");
    expect(urunler?.acilir).toBe(false);
    expect(urunler?.ogeler.map((o) => o.adres)).toEqual(["/uretim"]);
  });

  it("Katılımcı listesi kendi sayfasında seçili (19 Ara)", () => {
    const gruplar = panelMenusu("direktor");
    expect(aktifOge(gruplar, "/katilim/liste")).toBe("katilimci_tum_listesi");
  });

  it("rolü olmayan hesaba menü yok", () => {
    expect(panelMenusu(null)).toEqual([]);
  });

  it("menüdeki her ekranın sayfası var ve parametresiz açılıyor", () => {
    for (const ekran of menudekiEkranlar()) {
      const { adres } = EKRANLAR[ekran];
      expect(adres, ekran).not.toContain("[");
      expect(sayfasiVar(adres), `${adres} sayfası yok`).toBe(true);
    }
  });

  it("sayfası olan her ekran menüde ya da MENU_DISI'nda (yeni ekran unutulmasın)", () => {
    const menude = new Set(menudekiEkranlar());
    const eksik = (Object.keys(EKRANLAR) as Ekran[]).filter(
      (e) =>
        !EKRANLAR[e].adres.includes("[") &&
        sayfasiVar(EKRANLAR[e].adres) &&
        !menude.has(e) &&
        !(e in MENU_DISI),
    );
    expect(eksik).toEqual([]);
  });

  it("menüdeki ekran MENU_DISI'nda değil; üst zinciri menüye varır", () => {
    const menude = new Set(menudekiEkranlar());
    for (const [ekran, yer] of Object.entries(MENU_DISI)) {
      expect(menude.has(ekran as Ekran), ekran).toBe(false);
      if (!yer || !("ust" in yer)) continue;
      let ust: Ekran | null = yer.ust;
      for (let i = 0; ust && !menude.has(ust) && i < 8; i++) {
        const y: MenuDisiYer | undefined = MENU_DISI[ust];
        ust = y && "ust" in y ? y.ust : null;
      }
      expect(ust && menude.has(ust), `${ekran} menüye bağlanmalı`).toBe(true);
    }
  });

  it("uyarılar zilde, veri ekranları Ayarlar'da (Sıla, 18 Ara)", () => {
    expect(MENU_DISI.uyarilar).toEqual({ yer: "zil" });
    for (const e of [
      "kaynak_durumu",
      "eslesmeyen_kayitlar",
      "erisim_kayitlari",
      "uyari_ayarlari",
    ] as const) {
      expect(MENU_DISI[e]).toEqual({ yer: "ayarlar" });
    }
    expect(MENU_TANIMI.length).toBe(9);
  });
});

describe("aktifOge", () => {
  const gruplar = panelMenusu("direktor");

  it("menüdeki ekranın kendi adresi ve altındaki sayfalar", () => {
    expect(aktifOge(gruplar, "/")).toBe("ozet");
    expect(aktifOge(gruplar, "/katilim")).toBe("ekip_ozeti");
    expect(aktifOge(gruplar, "/program/plan")).toBe("baslangic_plani");
    expect(aktifOge(gruplar, "/program/ilerleme")).toBe("program_ilerlemesi");
    expect(aktifOge(gruplar, "/program/ilerleme/ekip/7")).toBe(
      "program_ilerlemesi",
    );
    expect(aktifOge(gruplar, "/program/rapor")).toBe("program_raporu");
    expect(aktifOge(gruplar, "/uretim/42")).toBe("uretim_urunleri");
  });

  it("menü dışı ekranda bağlı olduğu öğe seçili (zincir izlenir)", () => {
    expect(aktifOge(gruplar, "/katilim/katilimcilar")).toBe(
      "katilimci_tum_listesi",
    );
    expect(aktifOge(gruplar, "/katilim/katilimcilar/abc")).toBe(
      "katilimci_tum_listesi",
    );
    expect(aktifOge(gruplar, "/katilim/haftalik/ekipler")).toBe("ekip_ozeti");
    expect(aktifOge(gruplar, "/program")).toBe("program_ilerlemesi");
    expect(aktifOge(gruplar, "/program/bekleyen")).toBe("program_ilerlemesi");
    expect(aktifOge(gruplar, "/program/urun-hedefi")).toBe("baslangic_plani");
    expect(aktifOge(gruplar, "/program/ozet/plan-degisimi")).toBe(
      "baslangic_plani",
    );
    expect(aktifOge(gruplar, "/degerlendirme/esikler")).toBe(
      "degerlendirme_360",
    );
  });

  it("zil ve Ayarlar ekranlarında, menü dışı adreste seçili öğe yok", () => {
    expect(aktifOge(gruplar, "/uyarilar")).toBeNull();
    expect(aktifOge(gruplar, "/kaynak-durumu")).toBeNull();
    expect(aktifOge(gruplar, "/programlar")).toBeNull();
  });
});

describe("aktifAdres (23 Ara)", () => {
  const gruplar = panelMenusu("direktor");

  it("aynı ekranı açan öğelerden adresi eşleşen seçili", () => {
    expect(aktifAdres(gruplar, "/degerlendirme/animasyon/detay")).toBe(
      "/degerlendirme/animasyon/detay",
    );
    expect(aktifAdres(gruplar, "/degerlendirme/yazilim/envanter")).toBe(
      "/degerlendirme/yazilim/envanter",
    );
  });

  it("eşleşen öğe yoksa ekranın ilk öğesi; öteki ekranlar eskisi gibi", () => {
    expect(aktifAdres(gruplar, "/degerlendirme")).toBe(
      "/degerlendirme/yazilim/sonuclar",
    );
    expect(aktifAdres(gruplar, "/degerlendirme/esikler")).toBe(
      "/degerlendirme/yazilim/sonuclar",
    );
    expect(aktifAdres(gruplar, "/")).toBe("/");
    expect(aktifAdres(gruplar, "/katilim/katilimcilar/abc")).toBe(
      "/katilim/liste",
    );
    expect(aktifAdres(gruplar, "/uyarilar")).toBeNull();
  });
});

describe("uyarı rozeti (E7-T04)", () => {
  it('açık uyarı sayısını yazar; sıfırsa "Açık uyarı yok"', () => {
    expect(uyariRozeti(3)).toBe("3");
    expect(uyariRozeti(0)).toBe("Açık uyarı yok");
  });

  it("sayı okunamadıysa rozet yok", () => {
    expect(uyariRozeti(null)).toBeUndefined();
  });

  it("rozet yalnızca verilen öğeye eklenir", () => {
    const gruplar = rozetEkle(panelMenusu("direktor"), "raporlar", "4");
    const rozetliler = gruplar
      .flatMap((g) => g.ogeler)
      .filter((o) => o.rozet !== undefined);
    expect(rozetliler.map((o) => [o.ekran, o.rozet])).toEqual([
      ["raporlar", "4"],
    ]);
  });
});

describe("sayfaSekmeleri (195)", () => {
  const gruplar = panelMenusu("direktor");
  const sekmeler = sayfaSekmeleri("direktor", gruplar);
  const adlar = (e: Ekran) => sekmeler[e]?.map((s) => s.ad);

  it("menüden çıkan ekranlar bağlı oldukları öğenin sekmelerinde", () => {
    expect(adlar("degerlendirme_360")).toEqual([
      "Değerlendirme Sonuçları",
      "İlerleme Yok Eşikleri",
    ]);
    // Ekip Özeti ve Program Planı'nın sekmeleri 22 Aralık'ta kalktı.
    expect(adlar("ekip_ozeti")).toBeUndefined();
    expect(adlar("baslangic_plani")).toBeUndefined();
    // Sprint ilerlemesi tuvalinde sekme yok (20 Aralık): tek sekme kalmaz.
    expect(adlar("program_ilerlemesi")).toBeUndefined();
    expect(sekmeler.raporlar).toBeUndefined();
  });

  it("sayfası olan, parametresiz her menü dışı ekrana bir yoldan ulaşılır", () => {
    // Sekmesi olmayanlar üst sayfanın içinden açılır.
    const icinden = new Set<Ekran>([
      "bekleyen_isler", // Ekipler · ListeGecisi
      "tamamlanan_isler", // Ekipler · ListeGecisi
      "ilk_guncel_plan", // Plan ve gerçekleşme · PlanSekmeleri
      "katilimci_listesi", // kalktı; adresi katılımcı listesine yönlenir
      "ekip_listesi", // tuvalde sekmesi yok (20 Aralık); adresle açılır
      // Sekmeleri kalktı (22 Aralık); adresle ya da bağlantıyla açılır.
      "direktorluk_ozeti",
      "gunluk_aktiflik",
      "gunluk_talepler",
      "kritik_esik",
      "haftalik_grafik",
      "ekip_haftalik_karsilastirma",
      "urun_hedefi",
      "plan_ozeti",
      // Ayrı sayfaları yok; adresleri değerlendirme sonuçlarına yönlenir (23 Ara).
      "yeni_medya_programi",
      "animasyon_programi",
    ]);
    const sekmede = new Set(
      Object.values(sekmeler).flatMap((l) => l.map((s) => s.ekran)),
    );
    for (const [ekran, yer] of Object.entries(MENU_DISI) as [
      Ekran,
      MenuDisiYer,
    ][]) {
      const { adres } = EKRANLAR[ekran];
      if (!("ust" in yer) || adres.includes("[") || !sayfasiVar(adres))
        continue;
      expect(sekmede.has(ekran) || icinden.has(ekran), ekran).toBe(true);
    }
  });

  it("seçili sekme en uzun eşleşen adres", () => {
    const liste = sekmeler.degerlendirme_360 ?? [];
    expect(seciliSekme(liste, "/degerlendirme/yazilim/sonuclar")).toBe(
      "degerlendirme_360",
    );
    expect(seciliSekme(liste, "/degerlendirme/esikler")).toBe(
      "ilerleme_esikleri",
    );
  });

  it("rolü olmayana sekme yok", () => {
    expect(sayfaSekmeleri(null, panelMenusu(null))).toEqual({});
  });
});
