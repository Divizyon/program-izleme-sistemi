import { describe, expect, it } from "vitest";

import {
  bicimle,
  EN_COK_SECIM,
  hucre,
  ilkRadarSecimi,
  karsilastir,
  OZELLIKLER,
  programdakiler,
  programEkipSayilari,
  RADAR_EN_AZ,
  radarSeciminiDegistir,
  sayfa,
  sayfaSayisi,
  secimiDegistir,
  suz,
  TUMU,
  VERI_YOK,
} from "./liste-karsilastirma";
import type { TumListeKisisi } from "./tum-liste";

function kisi(
  id: string,
  ad: string,
  ekip: string | null,
  d: Partial<TumListeKisisi> = {},
): TumListeKisisi {
  return {
    id,
    ad,
    ekip,
    etkinlikOrani: 50,
    aktiflik: 50,
    sprintler: [],
    katildigiSprint: 2,
    ortalamaDevam: 50,
    ...d,
  };
}

const ozellik = (anahtar: string) =>
  OZELLIKLER.find((o) => o.anahtar === anahtar)!;

describe("suz", () => {
  const liste = [
    kisi("1", "İpek Işık", "Marketplace"),
    kisi("2", "Oğuz Çelik", "360"),
    kisi("3", "Ali Ekipsiz", null),
  ];

  it("ekibe ve büyük-küçük harfe duyarsız Türkçe aramaya göre süzer", () => {
    expect(suz(liste, TUMU, "ipek").map((k) => k.id)).toEqual(["1"]);
    expect(suz(liste, "360", "").map((k) => k.id)).toEqual(["2"]);
    expect(suz(liste, TUMU, "  ").length).toBe(3);
  });

  it("ekibe değil ada göre Türkçe sıralar", () => {
    const karisik = [
      kisi("1", "Şule Ak", "360"),
      kisi("2", "Selin Ak", "Marketplace"),
      kisi("3", "Çınar Ak", "Marketplace"),
      kisi("4", "Can Ak", null),
    ];
    expect(suz(karisik, TUMU, "").map((k) => k.id)).toEqual([
      "4",
      "3",
      "2",
      "1",
    ]);
  });
});

describe("sayfalama", () => {
  it("sayfa sayısı en az 1, taşan sayfa sona çekilir", () => {
    expect(sayfaSayisi(0, 10)).toBe(1);
    expect(sayfaSayisi(21, 10)).toBe(3);
    expect(sayfa([1, 2, 3], 9, 2)).toEqual([3]);
  });
});

describe("secimiDegistir", () => {
  it("ekler, çıkarır, en çok 4 kişi alır", () => {
    expect(secimiDegistir(["a"], "a")).toEqual([]);
    const dolu = ["a", "b", "c", "d"];
    expect(dolu.length).toBe(EN_COK_SECIM);
    expect(secimiDegistir(dolu, "e")).toEqual(dolu);
  });
});

describe("biçim", () => {
  it("kaynağı olmayan özellik tabloda —, kartta Veri yok", () => {
    const k = kisi("1", "İpek Işık", null);
    expect(hucre(ozellik("task"), k, 6)).toBe("—");
    expect(bicimle(ozellik("task"), k, 6)).toBe(VERI_YOK);
    expect(hucre(ozellik("sprint"), k, 6)).toBe("2 / 6");
  });

  it("değeri olmayan kişi —", () => {
    const k = kisi("1", "İpek Işık", null, { ortalamaDevam: null });
    expect(bicimle(ozellik("devam"), k, 6)).toBe("—");
  });
});

describe("karsilastir", () => {
  it("önde olanı ve farkı yazar; task özelliklerini almaz", () => {
    const a = kisi("a", "Oğuz Çelik", null, { ortalamaDevam: 80 });
    const b = kisi("b", "İpek Işık", null, { ortalamaDevam: 75 });
    const s = karsilastir([a, b]);
    expect(s.map((x) => x.ozellik.anahtar)).toEqual([
      "etkinlik",
      "sprint",
      "devam",
      "sprintKatilimi",
    ]);
    expect(s[0]!.metin).toBe("Eşit");
    expect(s[2]).toMatchObject({ ondeOlanlar: ["a"], metin: "Oğuz +5 puan" });
  });

  it("değeri olan iki kişi yoksa —", () => {
    const a = kisi("a", "Oğuz Çelik", null, { ortalamaDevam: null });
    const b = kisi("b", "İpek Işık", null, { ortalamaDevam: 40 });
    expect(karsilastir([a, b])[2]).toMatchObject({
      ondeOlanlar: [],
      metin: "—",
    });
  });
});

describe("ekrandan kaldırılanlar", () => {
  it("aktiflik skoru ve zamanında teslim gösterilmez", () => {
    const anahtarlar = OZELLIKLER.map((o) => o.anahtar);
    expect(anahtarlar).not.toContain("aktiflik");
    expect(anahtarlar).not.toContain("teslime");
  });
});

describe("İterasyon katılım oranı", () => {
  const o = OZELLIKLER.find((x) => x.anahtar === "sprintKatilimi")!;

  it("tam katıldığı sprintlerin oranı; sprint yoksa —", () => {
    const k = kisi("1", "İpek Işık", null, {
      sprintler: [
        { ad: "S1", oran: 90, durum: "tam" },
        { ad: "S2", oran: 50, durum: "kismen" },
        { ad: "S3", oran: 85, durum: "tam" },
        { ad: "S4", oran: 0, durum: "katilmadi" },
      ],
    });
    expect(o.deger(k)).toBe(50);
    expect(bicimle(o, kisi("2", "Oğuz Çelik", null), 0)).toBe("—");
  });
});

describe("radar seçimi", () => {
  const eksenler = ["a", "b", "c", "d", "e"];

  it("başta tüm eksenler seçili", () => {
    expect(ilkRadarSecimi(eksenler)).toEqual(eksenler);
  });

  it("çıkarır, geri ekler; 3'ün altına düşürmez", () => {
    expect(radarSeciminiDegistir(eksenler, "a")).toEqual(eksenler.slice(1));
    expect(radarSeciminiDegistir(["b", "c", "d"], "a")).toHaveLength(4);
    expect(radarSeciminiDegistir(["a", "b", "c"], "a")).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(RADAR_EN_AZ).toBe(3);
  });
});

describe("program filtresi", () => {
  const liste = [
    kisi("1", "Kişi Bir", "Marketplace"),
    kisi("2", "Kişi İki", "360"),
    kisi("3", "Kişi Üç", "Marketplace"),
    kisi("4", "Kişi Dört", null),
  ];

  it("bugün bütün ekipler Yazılım programında; öteki programlar boş", () => {
    expect(programdakiler(liste, "yazilim").map((k) => k.id)).toEqual([
      "1",
      "2",
      "3",
      "4",
    ]);
    expect(programdakiler(liste, "animasyon")).toEqual([]);
    expect(programdakiler(liste, "yeni_medya")).toEqual([]);
    expect(programdakiler(liste, TUMU)).toHaveLength(4);
  });

  it("programın ekiplerini kişi sayılarıyla ekip sırasında verir", () => {
    expect(
      programEkipSayilari(["Marketplace", "360", "Boş"], liste, "yazilim"),
    ).toEqual([
      { ad: "Marketplace", kisi: 2 },
      { ad: "360", kisi: 1 },
      { ad: "Boş", kisi: 0 },
    ]);
    expect(programEkipSayilari(["Marketplace"], liste, "animasyon")).toEqual(
      [],
    );
  });
});
