import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { AGAC_METINLERI, KatilimciAgaci, kisiIpucu } from "./KatilimciAgaci";
import { DevamTrendi, noktaX, TREND_METINLERI } from "./DevamTrendi";
import { DevamTrendiKarti } from "./DevamTrendiKarti";
import type { AgacModeli, TrendModeli } from "./agac";

const AGAC: AgacModeli = {
  kisiSayisi: 3,
  ekipSayisi: 2,
  sprintAdi: "Sprint 2",
  ekipler: [
    {
      ad: "Kuzey",
      kisiSayisi: 2,
      ortalama: 66.1,
      kisiler: [
        {
          id: "k1",
          ad: "Ayşe Kaya",
          kod: "S01",
          ekip: "Kuzey",
          fotografAdresi: null,
          oran: 80,
          katildi: 4,
          devamsiz: 1,
          durum: "ustunde",
          sprintOrani: 50,
        },
        {
          id: "k2",
          ad: "Burak Er",
          kod: "S02",
          ekip: "Kuzey",
          fotografAdresi: null,
          oran: null,
          katildi: 0,
          devamsiz: 0,
          durum: "veri_yok",
          sprintOrani: null,
        },
      ],
    },
    { ad: "Güney", kisiSayisi: 1, ortalama: null, kisiler: [] },
  ],
};

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

describe("katılımcı ağacı (ilk çizim)", () => {
  const html = renderToStaticMarkup(
    <KatilimciAgaci agac={AGAC} esik={60} yalnizcaKritik={false} />,
  );

  it("merkez düğümde toplam kişi ve squad sayısı yazar", () => {
    expect(html).toContain("Katılımcılar");
    expect(html).toContain("3 kişi · 2 squad");
  });

  it("her ekip kartında kişi sayısı, ad ve ortalama; başlangıçta dal kapalı ve ipucu var", () => {
    expect(html).toContain("Kuzey");
    expect(html).toContain("ort. %66,1");
    expect(html).toContain("ort. —");
    expect(html.match(/aria-expanded="false"/g)).toHaveLength(2);
    // Kesme işareti HTML'de kaçışlı yazılır.
    expect(html.replaceAll("&#x27;", "'")).toContain(AGAC_METINLERI.ipucu);
    // Kişiler ekip açılana kadar çizilmez.
    expect(html).not.toContain("Ayşe Kaya");
    expect(html).not.toContain("data-katilimcilar-dal");
  });

  it("squad seçili değilken merkez halka sakin: akış sınıfı yok", () => {
    expect(html).toContain("katilimcilar-halka");
    expect(html).not.toContain("katilimcilar-halka-akis");
  });

  it("kişi ipucu devam ve devamsızlık oranını, verisiz kişi 'veri yok' yazar", () => {
    expect(kisiIpucu(AGAC.ekipler[0].kisiler[0])).toBe(
      "S01: %80,0 devam, %20,0 devamsızlık",
    );
    expect(kisiIpucu(AGAC.ekipler[0].kisiler[1])).toBe("S02: veri yok");
  });
});

const TREND: TrendModeli = {
  haftalik: [
    {
      no: 1,
      ad: "1. hafta",
      baslangic: "2026-11-30",
      bitis: "2026-12-06",
      oran: 75,
      devamEdiyor: false,
      esikAltinda: false,
    },
    {
      no: 2,
      ad: "2. hafta",
      baslangic: "2026-12-07",
      bitis: "2026-12-13",
      oran: 40,
      devamEdiyor: false,
      esikAltinda: true,
    },
    {
      no: 3,
      ad: "3. hafta",
      baslangic: "2026-12-14",
      bitis: "2026-12-20",
      oran: null,
      devamEdiyor: true,
      esikAltinda: false,
    },
  ],
  sprint: [],
};

describe("devam trendi (ilk çizim)", () => {
  const html = renderToStaticMarkup(<DevamTrendi trend={TREND} esik={60} />);

  it("kart: üst satırda Haftalık ve Sprint sekmeleri; son güncelleme ve Yenile yok; gerçek veri olduğu için 'Örnek veri' etiketi yok", () => {
    const kart = renderToStaticMarkup(
      <DevamTrendiKarti
        trend={TREND}
        esik={60}
        hata={false}
        sonGuncelleme={{
          durum: "var",
          zamanMetni: "18.12.2026 02:39",
          sonuc: "success",
          sonucMetni: "Başarılı",
        }}
      />,
    );
    expect(kart).toContain(TREND_METINLERI.haftalik);
    expect(kart).toContain(TREND_METINLERI.sprint);
    // Son güncelleme ve Yenile tüm ekranlardan kalktı (19 Ara).
    expect(kart).not.toContain("Son başarılı güncelleme");
    expect(kart).not.toContain("18.12.2026 02:39");
    expect(kart).not.toContain("Yenile");
    expect(kart).toContain("2. hafta");
    expect(kart).not.toContain("Örnek veri");
  });

  it("noktalar tasarımdaki gibi 138 birim aralıkla dizilir; tek nokta ortada", () => {
    expect(noktaX(0, 5)).toBe(64);
    expect(noktaX(1, 5) - noktaX(0, 5)).toBe(138);
    expect(noktaX(0, 1)).toBe(340);
    // Çok nokta grafiğe sığar.
    expect(noktaX(19, 20)).toBeLessThanOrEqual(616);
  });

  it("hafta listesi: sıra, ad, aralık, oran; devam eden haftada 'devam ediyor'", () => {
    expect(html).toContain("2. hafta");
    expect(html).toContain("7–13 Aralık 2026");
    expect(html).toContain("%75,0");
    expect(html).toContain(TREND_METINLERI.devamEdiyor);
  });

  it("eşik altı hafta metinle de işaretli (renk tek başına değil); verisiz hafta 'veri yok'", () => {
    expect(html).toContain("(kritik)");
    expect(html).toContain("veri yok");
  });

  it("grafikte eşik çizgisi çizilmez; eksen etiketleri ve ekran okuyucu açıklaması (eşik) var", () => {
    expect(html).toContain("kritik eşik %60");
    // Yalnızca ızgara çizgileri var; kırmızı eşik çizgisi yok.
    expect(html).not.toMatch(/<line[^>]*stroke-destructive/);
    expect(html).toContain("%100");
    expect(html).toContain("%0");
  });
});
