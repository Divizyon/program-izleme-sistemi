import { describe, expect, it } from "vitest";

import type { OkunanUyari, UyariOkumaSonucu } from "@/lib/uyari-kayit";

import { kontrolListesi } from "./kontrol-listesi";

const uyari = (o: Partial<OkunanUyari>): OkunanUyari =>
  ({
    id: "1",
    tur: "ilerleme_yok",
    konu: { tur: "ekip", id: "11" },
    ekipRef: "11",
    aciklama: "İletişimde ilerleme yok",
    deger: 0,
    esik: 0.2,
    baglanti: "/degerlendirme",
    ilkGorulme: "2026-12-16T10:00:00Z",
    sonGorulme: "2026-12-16T10:00:00Z",
    durum: "acik",
    kapanma: null,
    kapanmaNedeni: null,
    kararDurumu: "pending",
    kararNotu: null,
    ...o,
  }) as OkunanUyari;

const okuma = (acik: OkunanUyari[], turAcik = true): UyariOkumaSonucu => ({
  durum: "tamam",
  acik,
  gecmis: [],
  turler: [{ kod: "ilerleme_yok", ad: "İlerleme yok", acik: turAcik }],
  sonHesaplama: null,
  sonBasarili: {},
});

const ADLAR = new Map([["11", "Seed 360 Ekibi"]]);

describe("kontrolListesi (E6-T06)", () => {
  it("yalnız açık İlerleme yok uyarıları; ekip adı ve karar notundan Kontrol edildi", () => {
    const liste = kontrolListesi(
      okuma([
        uyari({}),
        uyari({
          id: "2",
          konu: { tur: "program", id: "1" },
          kararDurumu: "decided",
          kararNotu: {
            metin: "Mentorla görüşüldü",
            yazanId: null,
            zaman: "2026-12-16T11:00:00Z",
          },
        }),
        uyari({ id: "3", tur: "ekip_dikkat" }),
        uyari({ id: "4", konu: { tur: "katilimci", id: "k" } }),
      ]),
      ADLAR,
    );
    expect(liste).toEqual({
      durum: "liste",
      satirlar: [
        expect.objectContaining({
          id: "1",
          konu: "Seed 360 Ekibi",
          kontrolEdildi: false,
          not: null,
          uyarilarAdresi: "/uyarilar?tur=ilerleme_yok&ekip=11",
        }),
        expect.objectContaining({
          id: "2",
          konu: "Program",
          kontrolEdildi: true,
          not: "Mentorla görüşüldü",
          uyarilarAdresi: "/uyarilar?tur=ilerleme_yok",
        }),
      ],
    });
  });

  it("tür kapalıysa 'İlerleme yok uyarısı kapalı', izin yoksa gizli, okunamazsa hata", () => {
    expect(kontrolListesi(okuma([uyari({})], false), ADLAR)).toEqual({
      durum: "tur_kapali",
    });
    expect(kontrolListesi({ durum: "yetkisiz" }, ADLAR)).toEqual({
      durum: "gizli",
    });
    expect(kontrolListesi({ durum: "hata" }, ADLAR)).toEqual({ durum: "hata" });
    expect(kontrolListesi(okuma([]), ADLAR)).toEqual({
      durum: "liste",
      satirlar: [],
    });
  });
});
