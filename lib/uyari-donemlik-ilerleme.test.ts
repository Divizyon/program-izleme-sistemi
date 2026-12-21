import { describe, expect, it, vi } from "vitest";

import {
  DONEMLIK_ILERLEME_YOK,
  DONEMLIK_ILERLEME_YOK_KAYNAK,
  type UyariDurumu as DonemlikDurum,
} from "./donemlik-ilerleme-uyarisi";
import type { YetkinlikIsareti } from "./ilerleme-isareti";
import { uyarilariUzlastir, type KayitliUyari } from "./uyari";
import {
  donemlikDurumlariniCevir,
  donemlikIlerlemeYokKurali,
  type EkipKimligi,
} from "./uyari-donemlik-ilerleme";

const EKIPLER: EkipKimligi[] = [
  { id: 7, ad: "Ekip A" },
  { id: 9, ad: "Ekip B" },
];

const durum = (ek: Partial<DonemlikDurum> = {}): DonemlikDurum => ({
  tur: DONEMLIK_ILERLEME_YOK,
  konuTuru: "ekip",
  konuId: "Ekip A",
  konuAdi: "Ekip A",
  ekipAdi: "Ekip A",
  aciklama:
    "En az 2 dönemdir üst üste ilerleme yok ya da geriledi: İletişim (3 dönem)",
  deger: 3,
  esik: 2,
  kaynak: DONEMLIK_ILERLEME_YOK_KAYNAK,
  yetkinlikler: [{ yetkinlikId: "y1", ad: "İletişim", donem: 3 }],
  ...ek,
});

const katilimciDurumu = (ek: Partial<DonemlikDurum> = {}) =>
  durum({ konuTuru: "katilimci", konuId: "u1", konuAdi: "Ayşe", ...ek });

describe("donemlikDurumlariniCevir · E7-T03 adaptörü", () => {
  it("ekip uyarısında konu ve squad_ref ekip kimliği olur", () => {
    expect(donemlikDurumlariniCevir([durum()], EKIPLER)).toEqual({
      durumlar: [
        {
          tur: DONEMLIK_ILERLEME_YOK,
          konu: { tur: "ekip", id: "7" },
          ekipRef: "7",
          aciklama:
            "En az 2 dönemdir üst üste ilerleme yok ya da geriledi: İletişim (3 dönem)",
          deger: 3,
          esik: 2,
          baglanti: "/degerlendirme",
        },
      ],
      eslesmeyenEkip: 0,
    });
  });

  it("katılımcı uyarısında konu kişi, squad_ref ekibinin kimliği", () => {
    const [d] = donemlikDurumlariniCevir(
      [katilimciDurumu({ ekipAdi: "Ekip B" })],
      EKIPLER,
    ).durumlar;
    expect(d.konu).toEqual({ tur: "katilimci", id: "u1" });
    expect(d.ekipRef).toBe("9");
  });

  it("kişi adı kayda geçmez", () => {
    const [d] = donemlikDurumlariniCevir([katilimciDurumu()], EKIPLER).durumlar;
    expect(JSON.stringify(d)).not.toContain("Ayşe");
  });

  it("ad boşlukları kırpılarak eşleşir", () => {
    const sonuc = donemlikDurumlariniCevir(
      [durum({ ekipAdi: "  Ekip A " })],
      [{ id: 7, ad: "Ekip A  " }],
    );
    expect(sonuc.durumlar[0].ekipRef).toBe("7");
    expect(sonuc.eslesmeyenEkip).toBe(0);
  });

  it("eşleşmeyen ekip uyarısı açılmaz ve sayılır", () => {
    expect(
      donemlikDurumlariniCevir([durum({ ekipAdi: "Ekip Z" })], EKIPLER),
    ).toEqual({ durumlar: [], eslesmeyenEkip: 1 });
  });

  it("ekibi eşleşmeyen katılımcının uyarısı squad_ref boş açılır", () => {
    const sonuc = donemlikDurumlariniCevir(
      [katilimciDurumu({ ekipAdi: "Ekip Z" })],
      EKIPLER,
    );
    expect(sonuc.durumlar).toHaveLength(1);
    expect(sonuc.durumlar[0].ekipRef).toBeNull();
    expect(sonuc.eslesmeyenEkip).toBe(1);
  });

  it("ekibi olmayan katılımcı eşleşmeyen sayılmaz", () => {
    const sonuc = donemlikDurumlariniCevir(
      [katilimciDurumu({ ekipAdi: null })],
      EKIPLER,
    );
    expect(sonuc.durumlar[0].ekipRef).toBeNull();
    expect(sonuc.eslesmeyenEkip).toBe(0);
  });

  it("aynı adı taşıyan iki ekip varsa ad eşleşmemiş sayılır", () => {
    const sonuc = donemlikDurumlariniCevir(
      [durum()],
      [...EKIPLER, { id: 8, ad: "Ekip A" }],
    );
    expect(sonuc).toEqual({ durumlar: [], eslesmeyenEkip: 1 });
  });

  it("eşleşmeyen adlar tekil sayılır", () => {
    const sonuc = donemlikDurumlariniCevir(
      [
        durum({ ekipAdi: "Ekip Z", konuId: "Ekip Z" }),
        katilimciDurumu({ ekipAdi: "Ekip Z" }),
        katilimciDurumu({ konuId: "u2", ekipAdi: "Ekip Y" }),
      ],
      EKIPLER,
    );
    expect(sonuc.eslesmeyenEkip).toBe(2);
  });

  it("E7-T01'in ekip filtresiyle aynı anahtarı üretir: süren uyarı güncellenir", () => {
    const kayitli: KayitliUyari = {
      id: "1",
      tur: DONEMLIK_ILERLEME_YOK,
      konu: { tur: "ekip", id: "7" },
      ekipRef: "7",
      aciklama: "eski",
      deger: 2,
      esik: 2,
      baglanti: "/degerlendirme",
      ilkGorulme: "2026-12-14T10:00:00.000Z",
      sonGorulme: "2026-12-14T10:00:00.000Z",
      durum: "acik",
      kapanma: null,
      kapanmaNedeni: null,
    };
    const degisiklik = uyarilariUzlastir(
      [kayitli],
      donemlikDurumlariniCevir([durum()], EKIPLER).durumlar,
      {
        simdi: new Date("2026-12-15T10:00:00Z"),
        hesaplananTurler: new Set([DONEMLIK_ILERLEME_YOK]),
        devreDisiKatilimcilar: new Set(),
      },
    );
    expect(degisiklik.acilacak).toEqual([]);
    expect(degisiklik.kapanacak).toEqual([]);
    expect(degisiklik.guncellenecek).toMatchObject([
      { id: "1", deger: 3, ekipRef: "7" },
    ]);
  });
});

function isaret(donem: string): YetkinlikIsareti {
  return {
    donem,
    yetkinlikId: "y1",
    yetkinlikAdi: "İletişim",
    duzey: "ekip",
    ekipId: "Ekip A",
    ekipAdi: "Ekip A",
    katilimciId: null,
    katilimciAdi: null,
    tur: "ilerleme_yok",
    kaynak: "iki_donem",
    esik: 0.2,
    varsayilanEsik: false,
    degisim: 0.1,
  };
}

const VERI = {
  donemler: ["d1", "d2", "d3"],
  isaretler: [isaret("d2"), isaret("d3")],
};

describe("donemlikIlerlemeYokKurali · E7-T03", () => {
  it("işaretleri kimlikli uyarı durumlarına çevirir", async () => {
    const kural = donemlikIlerlemeYokKurali({
      isaretler: async () => VERI,
      ekipler: async () => EKIPLER,
      esik: async () => null,
    });
    expect(kural.tur).toBe(DONEMLIK_ILERLEME_YOK);
    const durumlar = await kural.hesapla();
    expect(durumlar).toHaveLength(1);
    expect(durumlar[0]).toMatchObject({
      konu: { tur: "ekip", id: "7" },
      ekipRef: "7",
      deger: 2,
      esik: 2,
    });
  });

  it("tablodaki eşiği kullanır", async () => {
    const durumlar = await donemlikIlerlemeYokKurali({
      isaretler: async () => VERI,
      ekipler: async () => EKIPLER,
      esik: async () => 3,
    }).hesapla();
    expect(durumlar).toEqual([]);
  });

  it("işaret verisi yoksa hata verir (tür hesaplanmadı sayılır)", async () => {
    await expect(
      donemlikIlerlemeYokKurali({
        isaretler: async () => null,
        ekipler: async () => EKIPLER,
        esik: async () => null,
      }).hesapla(),
    ).rejects.toThrow();
  });

  it("eşleşmeyen ekip sayısını loglatır", async () => {
    const logla = vi.fn();
    const durumlar = await donemlikIlerlemeYokKurali({
      isaretler: async () => VERI,
      ekipler: async () => [{ id: 9, ad: "Ekip B" }],
      esik: async () => null,
      eslesmeyeniLogla: logla,
    }).hesapla();
    expect(durumlar).toEqual([]);
    expect(logla).toHaveBeenCalledWith(1);
  });
});
