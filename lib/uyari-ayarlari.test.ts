import { describe, expect, it, vi } from "vitest";

import { VARSAYILAN_KRITIK_ESIK } from "./kritik-esik";
import { uyarilariUzlastir, UYARI_TURLERI, type KayitliUyari } from "./uyari";
import {
  AYAR_GECERSIZ,
  AYAR_KAYDEDILEMEDI,
  DEVAM_ESIGI_UYARISI,
  epic7EsikDogrula,
  esikMetni,
  turAyarlari,
  uyariAyariniKaydet,
  type AyarKaydetBagimliliklari,
  type TurAyariSatiri,
} from "./uyari-ayarlari";
import {
  TALEP_YANIT_BEKLIYOR,
  talepYanitBekliyorDurumlari,
} from "./uyari-talep-yanit-bekliyor";

// İlk kurulum (divizyon-veri 20261215010010): 12 tür, üç Epic 7 eşiği.
const ESIKLI: Record<string, [TurAyariSatiri["threshold_unit"], number]> = {
  talep_yanit_bekliyor: ["days", 10],
  donemlik_ilerleme_yok: ["periods", 2],
  urun_hedefi_gerisinde: ["percent", 50],
};
const KAYIT: TurAyariSatiri[] = UYARI_TURLERI.map((t) => ({
  key: t.kod,
  name: t.ad,
  is_enabled: t.ilkKurulumAcik,
  threshold_unit: ESIKLI[t.kod]?.[0] ?? null,
  // numeric PostgREST'ten metin gelebilir.
  threshold_value: ESIKLI[t.kod] ? String(ESIKLI[t.kod][1]) : null,
  threshold_default: ESIKLI[t.kod]?.[1] ?? null,
}));

const DIREKTOR = { kullaniciId: "u-1", rol: "direktor" };

function bagimliliklar(ek: Partial<AyarKaydetBagimliliklari> = {}) {
  const b = {
    guncellemeIzniVar: vi.fn(async () => true),
    turuOku: vi.fn(
      async (tur: string) => KAYIT.find((s) => s.key === tur) ?? null,
    ),
    turuGuncelle: vi.fn(async () => {}),
    devamEsigiEkle: vi.fn(async () => {}),
    ...ek,
  };
  return b;
}

const kaydet = (
  form: Record<string, unknown>,
  b = bagimliliklar(),
  oturum: { kullaniciId: string; rol: string | null } | null = DIREKTOR,
) => uyariAyariniKaydet({ oturum, form, bagimliliklar: b });

describe("turAyarlari · E7-T06 liste", () => {
  const liste = turAyarlari(KAYIT, 75);

  it("12 tür UYARI_TURLERI sırasıyla, aç / kapat ve kuralıyla listeleniyor", () => {
    expect(liste.map((t) => t.kod)).toEqual(UYARI_TURLERI.map((t) => t.kod));
    expect(liste.every((t) => t.kural.length > 0)).toBe(true);
    expect(liste.find((t) => t.kod === "ekip_dikkat")?.acik).toBe(false);
    expect(liste.find((t) => t.kod === "ekip_kritik")?.acik).toBe(true);
  });

  it("Epic 7 eşikleri kayıttan, devam eşiği critical_thresholds'tan geliyor", () => {
    expect(
      liste.find((t) => t.kod === "talep_yanit_bekliyor")?.esik,
    ).toMatchObject({ tur: "epic7", birim: "days", deger: 10, varsayilan: 10 });
    expect(liste.find((t) => t.kod === "ekip_kritik")?.esik).toMatchObject({
      tur: "devam",
      deger: 75,
      varsayilan: VARSAYILAN_KRITIK_ESIK,
    });
  });

  it("sabit eşikler görünür ama düzenlenebilir değil; İlerleme yok yetkinlik başına", () => {
    expect(
      liste.find((t) => t.kod === "dusuk_katilimli_etkinlik")?.esik,
    ).toEqual({ tur: "sabit", ad: "Katılım oranı", deger: "%20" });
    expect(liste.find((t) => t.kod === "ilerleme_yok")?.esik.tur).toBe(
      "yetkinlik",
    );
  });

  it("kayıtta satırı olmayan tür listeye girmiyor", () => {
    expect(
      turAyarlari(
        KAYIT.filter((s) => s.key !== "geriledi"),
        80,
      ).some((t) => t.kod === "geriledi"),
    ).toBe(false);
  });
});

describe("epic7EsikDogrula · AC-07.4", () => {
  it.each([
    ["percent", "0", 0],
    ["percent", " 100 ", 100],
    ["days", "15", 15],
    ["periods", "1", 1],
  ] as const)("%s · %s geçerli", (birim, girdi, deger) => {
    expect(epic7EsikDogrula(birim, girdi)).toEqual({ basarili: true, deger });
  });

  it.each([
    ["percent", "101"],
    ["percent", "-1"],
    ["percent", "%50"],
    ["days", "0"],
    ["days", "12,5"],
    ["days", "12.5"],
    ["periods", ""],
    ["periods", "1e2"],
    ["days", undefined],
  ] as const)("%s · %s geçersiz", (birim, girdi) => {
    expect(epic7EsikDogrula(birim, girdi).basarili).toBe(false);
  });

  it("eşik yazısı birimle", () => {
    expect(esikMetni("percent", 50)).toBe("%50");
    expect(esikMetni("days", 10)).toBe("10 gün");
    expect(esikMetni("periods", 2)).toBe("2 dönem");
  });
});

describe("uyariAyariniKaydet · yetki", () => {
  it("oturum yoksa 401, rol yoksa 403; hiçbir şey okunmuyor ya da yazılmıyor", async () => {
    const b = bagimliliklar();
    expect(await kaydet({ islem: "varsayilan" }, b, null)).toEqual({
      durum: 401,
    });
    expect(
      await kaydet({ islem: "varsayilan" }, b, { kullaniciId: "u", rol: null }),
    ).toEqual({ durum: 403 });
    expect(b.guncellemeIzniVar).not.toHaveBeenCalled();
    expect(b.turuGuncelle).not.toHaveBeenCalled();
  });

  it("güncelleme izni yoksa 403; izin okunamazsa hata", async () => {
    const yok = bagimliliklar({ guncellemeIzniVar: vi.fn(async () => false) });
    expect(
      await kaydet({ islem: "ac_kapat", tur: "geriledi", acik: "false" }, yok),
    ).toEqual({ durum: 403 });
    expect(yok.turuGuncelle).not.toHaveBeenCalled();

    const hata = bagimliliklar({
      guncellemeIzniVar: vi.fn(async () => {
        throw new Error("ağ");
      }),
    });
    expect(await kaydet({ islem: "devam_varsayilan" }, hata)).toEqual({
      durum: "hata",
      mesaj: AYAR_KAYDEDILEMEDI,
    });
  });

  it("bilinmeyen tür ya da işlem geçersiz istek", async () => {
    const b = bagimliliklar();
    expect(
      await kaydet({ islem: "ac_kapat", tur: "yok_boyle", acik: "true" }, b),
    ).toEqual({ durum: "hata", mesaj: AYAR_GECERSIZ });
    expect(await kaydet({ islem: "sil" }, b)).toEqual({
      durum: "hata",
      mesaj: AYAR_GECERSIZ,
    });
    expect(b.turuGuncelle).not.toHaveBeenCalled();
  });
});

describe("uyariAyariniKaydet · aç / kapat (AC-06.2, 06.3)", () => {
  it("kapatma is_enabled=false ve updated_by ile yazılıyor (geçmişi tetikleyici tutar)", async () => {
    const b = bagimliliklar();
    const sonuc = await kaydet(
      { islem: "ac_kapat", tur: "geriledi", acik: "false" },
      b,
    );
    expect(b.turuGuncelle).toHaveBeenCalledWith("geriledi", {
      is_enabled: false,
      updated_by: "u-1",
    });
    expect(sonuc).toEqual({
      durum: "kaydedildi",
      mesaj: "Geriledi kapatıldı. Açık uyarıları Geçmiş uyarılar'a taşındı.",
    });
  });

  it("açma is_enabled=true yazıyor; süren durum bir sonraki hesaplamada yeni uyarı olarak geliyor", async () => {
    const b = bagimliliklar();
    await kaydet({ islem: "ac_kapat", tur: "ekip_dikkat", acik: "true" }, b);
    expect(b.turuGuncelle).toHaveBeenCalledWith("ekip_dikkat", {
      is_enabled: true,
      updated_by: "u-1",
    });

    // Kapatılırken tetikleyicinin kapattığı eski uyarı yeniden açılmaz;
    // hesaplama süren durum için yeni uyarı açar (E7-T01).
    const eski: KayitliUyari = {
      id: "7",
      tur: "ekip_dikkat",
      konu: { tur: "ekip", id: "3" },
      ekipRef: "3",
      aciklama: "Kritik",
      deger: 1,
      esik: null,
      baglanti: "/program/ilerleme",
      ilkGorulme: "2026-12-10T10:00:00Z",
      sonGorulme: "2026-12-10T10:00:00Z",
      durum: "kapali",
      kapanma: "2026-12-11T10:00:00Z",
      kapanmaNedeni: "type_disabled",
    };
    const fark = uyarilariUzlastir(
      [eski],
      [
        {
          tur: "ekip_dikkat",
          konu: { tur: "ekip", id: "3" },
          ekipRef: "3",
          aciklama: "Kritik",
          deger: 1,
          esik: null,
          baglanti: "/program/ilerleme",
        },
      ],
      {
        simdi: new Date("2026-12-16T10:00:00Z"),
        hesaplananTurler: new Set(["ekip_dikkat"]),
        devreDisiKatilimcilar: new Set(),
      },
    );
    expect(fark.acilacak).toHaveLength(1);
    expect(fark.guncellenecek).toHaveLength(0);
  });

  it("yazılamazsa hata; önceki durum korunur", async () => {
    const b = bagimliliklar({
      turuGuncelle: vi.fn(async () => {
        throw new Error("db");
      }),
    });
    expect(
      await kaydet({ islem: "ac_kapat", tur: "geriledi", acik: "false" }, b),
    ).toEqual({ durum: "hata", mesaj: AYAR_KAYDEDILEMEDI });
  });
});

describe("uyariAyariniKaydet · Epic 7 eşiği (AC-07.2–07.5)", () => {
  it("talep süresi 15 gün olarak kaydediliyor", async () => {
    const b = bagimliliklar();
    const sonuc = await kaydet(
      { islem: "esik", tur: "talep_yanit_bekliyor", deger: "15" },
      b,
    );
    expect(b.turuGuncelle).toHaveBeenCalledWith("talep_yanit_bekliyor", {
      threshold_value: 15,
      updated_by: "u-1",
    });
    expect(sonuc).toEqual({
      durum: "kaydedildi",
      mesaj: "Talep yanıt bekliyor eşiği 15 gün olarak kaydedildi.",
    });
  });

  it("talep süresi 10'dan 15'e çıkınca 12 günlük talebin uyarısı kapanıyor", () => {
    const simdi = new Date("2026-12-14T10:00:00+03:00");
    const talep = {
      ekipId: 1,
      acilisZamani: "2026-12-02T10:00:00+03:00",
      ilkYanitZamani: null,
      durum: "open",
    } as Parameters<typeof talepYanitBekliyorDurumlari>[0][number];
    expect(
      talepYanitBekliyorDurumlari([talep], { simdi, esikGun: 10 }),
    ).toHaveLength(1);
    expect(
      talepYanitBekliyorDurumlari([talep], { simdi, esikGun: 15 }),
    ).toHaveLength(0);

    const acik: KayitliUyari = {
      id: "1",
      tur: TALEP_YANIT_BEKLIYOR,
      konu: { tur: "ekip", id: "1" },
      ekipRef: "1",
      aciklama: "1 talep 10 günden uzun süredir yanıt bekliyor.",
      deger: 1,
      esik: 10,
      baglanti: "/program/ilerleme",
      ilkGorulme: "2026-12-13T10:00:00Z",
      sonGorulme: "2026-12-13T10:00:00Z",
      durum: "acik",
      kapanma: null,
      kapanmaNedeni: null,
    };
    const fark = uyarilariUzlastir(
      [acik],
      talepYanitBekliyorDurumlari([talep], { simdi, esikGun: 15 }),
      {
        simdi,
        hesaplananTurler: new Set([TALEP_YANIT_BEKLIYOR]),
        devreDisiKatilimcilar: new Set(),
      },
    );
    expect(fark.kapanacak.map((k) => k.id)).toEqual(["1"]);
  });

  it("geçersiz değer kaydedilmiyor; girilen değer ve uyarı dönüyor", async () => {
    const b = bagimliliklar();
    expect(
      await kaydet(
        { islem: "esik", tur: "urun_hedefi_gerisinde", deger: "120" },
        b,
      ),
    ).toEqual({
      durum: "uyari",
      uyari: "Yüzde 0 ile 100 arasında bir tam sayı olmalıdır.",
      girilen: "120",
    });
    expect(
      await kaydet(
        { islem: "esik", tur: "donemlik_ilerleme_yok", deger: "0" },
        b,
      ),
    ).toMatchObject({ durum: "uyari" });
    expect(b.turuGuncelle).not.toHaveBeenCalled();
  });

  it("Varsayılana dön threshold_default'u yazıyor", async () => {
    const b = bagimliliklar();
    await kaydet({ islem: "varsayilan", tur: "urun_hedefi_gerisinde" }, b);
    expect(b.turuGuncelle).toHaveBeenCalledWith("urun_hedefi_gerisinde", {
      threshold_value: 50,
      updated_by: "u-1",
    });
  });

  it("Epic 7 eşiği olmayan türün eşiği yazılmıyor", async () => {
    const b = bagimliliklar();
    expect(
      await kaydet({ islem: "esik", tur: "geriledi", deger: "5" }, b),
    ).toEqual({ durum: "hata", mesaj: AYAR_GECERSIZ });
    expect(b.turuGuncelle).not.toHaveBeenCalled();
  });
});

describe("uyariAyariniKaydet · devam eşiği (critical_thresholds)", () => {
  it("geçerli değer yeni satır olarak ekleniyor (set_by = kullanıcı)", async () => {
    const b = bagimliliklar();
    expect(await kaydet({ islem: "devam_esik", deger: "70" }, b)).toEqual({
      durum: "kaydedildi",
      mesaj: "Devam eşiği %70 olarak kaydedildi.",
    });
    expect(b.devamEsigiEkle).toHaveBeenCalledWith({
      value: 70,
      set_by: "u-1",
    });
  });

  it("geçersiz değer kaydedilmiyor", async () => {
    const b = bagimliliklar();
    expect(await kaydet({ islem: "devam_esik", deger: "85,5" }, b)).toEqual({
      durum: "uyari",
      uyari: DEVAM_ESIGI_UYARISI,
      girilen: "85,5",
    });
    expect(b.devamEsigiEkle).not.toHaveBeenCalled();
  });

  it("Varsayılana dön varsayılan devam eşiğini ekliyor", async () => {
    const b = bagimliliklar();
    await kaydet({ islem: "devam_varsayilan" }, b);
    expect(b.devamEsigiEkle).toHaveBeenCalledWith({
      value: VARSAYILAN_KRITIK_ESIK,
      set_by: "u-1",
    });
  });
});
