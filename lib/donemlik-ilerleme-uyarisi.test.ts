import { describe, expect, it } from "vitest";

import {
  DONEMLIK_ILERLEME_YOK,
  DONEMLIK_ILERLEME_YOK_ILK_KURULUMDA_ACIK,
  donemlikIlerlemeYokDurumlari,
  gecerliDonemSayisi,
  VARSAYILAN_DONEM_SAYISI,
  type DonemlikIlerlemeGirdisi,
} from "./donemlik-ilerleme-uyarisi";
import type { IsaretTuru, YetkinlikIsareti } from "./ilerleme-isareti";

const DONEMLER = ["d1", "d2", "d3"];

function katilimci(
  donem: string,
  yetkinlik: string,
  tur: IsaretTuru = "ilerleme_yok",
  id = "k1",
): YetkinlikIsareti {
  return {
    donem,
    yetkinlikId: yetkinlik,
    yetkinlikAdi: yetkinlik,
    duzey: "katilimci",
    ekipId: "Ekip A",
    ekipAdi: "Ekip A",
    katilimciId: id,
    katilimciAdi: id === "k1" ? "Ayşe" : "Mehmet",
    tur,
    kaynak: "iki_donem",
    esik: 0.2,
    varsayilanEsik: false,
    degisim: tur === "geriledi" ? -0.1 : 0.1,
  };
}

function ekip(donem: string, yetkinlik: string): YetkinlikIsareti {
  return {
    ...katilimci(donem, yetkinlik),
    duzey: "ekip",
    katilimciId: null,
    katilimciAdi: null,
  };
}

function durumlar(
  isaretler: YetkinlikIsareti[],
  ek: Partial<DonemlikIlerlemeGirdisi> = {},
) {
  return donemlikIlerlemeYokDurumlari({
    donemler: DONEMLER,
    isaretler,
    turAcik: true,
    donemSayisi: VARSAYILAN_DONEM_SAYISI,
    ...ek,
  });
}

describe("donemlikIlerlemeYokDurumlari", () => {
  it("2 dönem üst üste ilerleme yok olan katılımcıda durum döner", () => {
    const [d, ...geri] = durumlar([
      katilimci("d2", "İletişim"),
      katilimci("d3", "İletişim"),
    ]);
    expect(geri).toEqual([]);
    expect(d).toMatchObject({
      tur: DONEMLIK_ILERLEME_YOK,
      konuTuru: "katilimci",
      konuId: "k1",
      konuAdi: "Ayşe",
      ekipAdi: "Ekip A",
      deger: 2,
      esik: 2,
      kaynak: "/degerlendirme",
    });
    expect(d.aciklama).toBe(
      "En az 2 dönemdir üst üste ilerleme yok ya da geriledi: İletişim (2 dönem)",
    );
  });

  it("açıklamada yetkinlik ekrandaki adıyla yazar (PO, 23 Aralık)", () => {
    const [d] = durumlar([
      katilimci("d2", "Kendi işin"),
      katilimci("d3", "Kendi işin"),
    ]);
    expect(d.aciklama).toContain("Sahiplik (2 dönem)");
    expect(d.yetkinlikler[0].yetkinlikId).toBe("Kendi işin");
  });

  it("yalnızca son dönemde ilerleme yoksa durum dönmez", () => {
    expect(durumlar([katilimci("d3", "İletişim")])).toEqual([]);
  });

  it("sonraki dönemde ilerleme olunca (işaret yok) seri kırılır, durum dönmez", () => {
    // d1 ve d2'de ilerleme yok, d3'te işaret yok: E7-T01 açık uyarıyı kapatır.
    expect(
      durumlar([katilimci("d1", "İletişim"), katilimci("d2", "İletişim")]),
    ).toEqual([]);
  });

  it("araya giren 'geriledi' seriye sayılır, seriyi kesmez (PO, 14.12)", () => {
    // İlerleme yok → Geriledi → İlerleme yok = 3 dönemlik seri.
    const [d, ...geri] = durumlar([
      katilimci("d1", "İletişim"),
      katilimci("d2", "İletişim", "geriledi"),
      katilimci("d3", "İletişim"),
    ]);
    expect(geri).toEqual([]);
    expect(d.deger).toBe(3);
    expect(d.yetkinlikler.map((y) => [y.ad, y.donem])).toEqual([
      ["İletişim", 3],
    ]);
  });

  it("güncel dönemde 'geriledi' olan seri de sayılır", () => {
    const [d] = durumlar([
      katilimci("d2", "İletişim"),
      katilimci("d3", "İletişim", "geriledi"),
    ]);
    expect(d.deger).toBe(2);
  });

  it("üst üste iki 'geriledi' de seri sayılır", () => {
    const [d] = durumlar([
      katilimci("d2", "İletişim", "geriledi"),
      katilimci("d3", "İletişim", "geriledi"),
    ]);
    expect(d.deger).toBe(2);
  });

  it("'geriledi' sonrası işaretsiz dönem seriyi keser", () => {
    expect(
      durumlar([
        katilimci("d1", "İletişim"),
        katilimci("d2", "İletişim", "geriledi"),
      ]),
    ).toEqual([]);
  });

  it("seri aynı yetkinlikte sayılır; farklı yetkinliklerin dönemleri birleşmez", () => {
    expect(
      durumlar([katilimci("d2", "İletişim"), katilimci("d3", "Takım")]),
    ).toEqual([]);
  });

  it("tür kapalıyken durum dönmez", () => {
    expect(
      durumlar([katilimci("d2", "İletişim"), katilimci("d3", "İletişim")], {
        turAcik: false,
      }),
    ).toEqual([]);
  });

  it("ilk kurulumda tür kapalıdır", () => {
    expect(DONEMLIK_ILERLEME_YOK_ILK_KURULUMDA_ACIK).toBe(false);
  });

  it("bir konuya tek durum: değer en uzun seri, yetkinlikler uzun seri önce", () => {
    const [d, ...geri] = durumlar([
      katilimci("d2", "Takım"),
      katilimci("d3", "Takım"),
      katilimci("d1", "İletişim"),
      katilimci("d2", "İletişim"),
      katilimci("d3", "İletişim"),
    ]);
    expect(geri).toEqual([]);
    expect(d.deger).toBe(3);
    expect(d.yetkinlikler.map((y) => [y.ad, y.donem])).toEqual([
      ["İletişim", 3],
      ["Takım", 2],
    ]);
    expect(d.aciklama).toBe(
      "En az 2 dönemdir üst üste ilerleme yok ya da geriledi: İletişim (3 dönem), Takım (2 dönem)",
    );
  });

  it("aynı dönemde iki kaynaktan gelen işaret seriyi iki kez saymaz", () => {
    const [d] = durumlar([
      katilimci("d2", "İletişim"),
      { ...katilimci("d2", "İletişim"), kaynak: "donem_ici_envanter" },
      katilimci("d3", "İletişim"),
    ]);
    expect(d.deger).toBe(2);
  });

  it("ekip için de durum döner; program düzeyi durum üretmez", () => {
    const sonuc = durumlar([
      ekip("d2", "İletişim"),
      ekip("d3", "İletişim"),
      { ...ekip("d2", "İletişim"), duzey: "program", ekipId: null },
      { ...ekip("d3", "İletişim"), duzey: "program", ekipId: null },
    ]);
    expect(sonuc).toHaveLength(1);
    expect(sonuc[0]).toMatchObject({
      konuTuru: "ekip",
      konuId: "Ekip A",
      konuAdi: "Ekip A",
    });
  });

  it("katılımcılar ayrı konulardır; ekipler önce, sonra ada göre", () => {
    const sonuc = durumlar([
      katilimci("d2", "İletişim", "ilerleme_yok", "k2"),
      katilimci("d3", "İletişim", "ilerleme_yok", "k2"),
      katilimci("d2", "İletişim"),
      katilimci("d3", "İletişim"),
      ekip("d2", "İletişim"),
      ekip("d3", "İletişim"),
    ]);
    expect(sonuc.map((d) => d.konuAdi)).toEqual(["Ekip A", "Ayşe", "Mehmet"]);
  });

  it("dönem sayısı eşiği değişince yeni eşikle hesaplanır", () => {
    const isaretler = [
      katilimci("d2", "İletişim"),
      katilimci("d3", "İletişim"),
    ];
    expect(durumlar(isaretler, { donemSayisi: 3 })).toEqual([]);
    expect(durumlar(isaretler, { donemSayisi: 1 })[0].esik).toBe(1);
  });

  it("listede olmayan dönemin işareti sayılmaz; dönem yoksa boş", () => {
    expect(
      durumlar([katilimci("d0", "İletişim"), katilimci("d3", "İletişim")]),
    ).toEqual([]);
    expect(durumlar([katilimci("d3", "İletişim")], { donemler: [] })).toEqual(
      [],
    );
  });
});

describe("gecerliDonemSayisi", () => {
  it("tam sayı ve en az 1 kabul; değilse varsayılan", () => {
    expect(gecerliDonemSayisi(3)).toBe(3);
    expect(gecerliDonemSayisi(1)).toBe(1);
    expect(gecerliDonemSayisi(0)).toBe(VARSAYILAN_DONEM_SAYISI);
    expect(gecerliDonemSayisi(1.5)).toBe(VARSAYILAN_DONEM_SAYISI);
    expect(gecerliDonemSayisi(Number.NaN)).toBe(VARSAYILAN_DONEM_SAYISI);
  });
});
