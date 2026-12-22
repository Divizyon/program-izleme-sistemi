import { describe, expect, it, vi } from "vitest";

import type { UyariDurumu, UyariKurali, UyariTuru } from "./uyari";
import {
  durumdanSatir,
  satirdanUyari,
  uyarilariOkuVe,
  uyarilariYenileVeKaydet,
  type UyariKayitBagimliliklari,
  type UyariOkumaBagimliliklari,
  type UyariSatiri,
} from "./uyari-kayit";

const SIMDI = new Date("2026-12-15T07:00:00Z");
const AN = SIMDI.toISOString();

const durum = (ek: Partial<UyariDurumu> = {}): UyariDurumu => ({
  tur: "talep_yanit_bekliyor",
  konu: { tur: "ekip", id: "1" },
  ekipRef: "1",
  aciklama: "2 talep 10 günden uzun süredir yanıt bekliyor.",
  deger: 2,
  esik: 10,
  baglanti: "/program/ilerleme",
  ...ek,
});

const satir = (ek: Partial<UyariSatiri> = {}): UyariSatiri => ({
  id: 7,
  alert_type: "talep_yanit_bekliyor",
  subject_type: "team",
  subject_id: "1",
  squad_ref: "1",
  description: "1 talep 10 günden uzun süredir yanıt bekliyor.",
  value: 1,
  threshold: 10,
  source_path: "/program/ilerleme",
  opened_at: "2026-12-14T07:00:00.000Z",
  last_seen_at: "2026-12-14T07:00:00.000Z",
  closed_at: null,
  close_reason: null,
  ...ek,
});

const kural = (tur: UyariTuru, sonuc: () => Promise<UyariDurumu[]>) => {
  const hesapla = vi.fn(sonuc);
  const k: UyariKurali = { tur, hesapla };
  return { k, hesapla };
};

/** Sahte veritabanı: yapılan yazmaları kaydeder. */
function sahte(ek: Partial<UyariKayitBagimliliklari> = {}) {
  const yazilan = {
    calisma: [] as unknown[],
    eklenen: [] as unknown[],
    acikGuncellenen: [] as unknown[],
    guncellenen: [] as unknown[],
    kapatilan: [] as unknown[],
  };
  const b: UyariKayitBagimliliklari = {
    izinVar: async () => true,
    turAyarlari: async () => [
      { kod: "talep_yanit_bekliyor", acik: true },
      { kod: "ekip_dikkat", acik: false },
    ],
    acikUyarilar: async () => [],
    devreDisiKatilimcilar: async () => [],
    async calismaYaz(c) {
      yazilan.calisma.push(c);
    },
    async ekle(s) {
      yazilan.eklenen.push(s);
      return "eklendi";
    },
    async acigiGuncelle(a, alanlar) {
      yazilan.acikGuncellenen.push({ a, alanlar });
    },
    async guncelle(id, alanlar) {
      yazilan.guncellenen.push({ id, alanlar });
    },
    async kapat(id, kapanma, neden) {
      yazilan.kapatilan.push({ id, kapanma, neden });
    },
    simdi: () => SIMDI,
    ...ek,
  };
  return { b, yazilan };
}

describe("uyarilariYenileVeKaydet · E7-T01", () => {
  it("izin yoksa hiçbir şey okunmaz, kural çağrılmaz, yazılmaz", async () => {
    const turAyarlari = vi.fn(async () => []);
    const { b, yazilan } = sahte({ izinVar: async () => false, turAyarlari });
    const talep = kural("talep_yanit_bekliyor", async () => [durum()]);
    expect(
      await uyarilariYenileVeKaydet(
        { kullaniciId: "u1", kurallar: [talep.k] },
        b,
      ),
    ).toEqual({ durum: "yetkisiz" });
    expect(turAyarlari).not.toHaveBeenCalled();
    expect(talep.hesapla).not.toHaveBeenCalled();
    expect(yazilan.calisma).toEqual([]);
  });

  it("yeni durum uyarı olarak eklenir; çalışma kaydı tetikleyenle yazılır", async () => {
    const { b, yazilan } = sahte();
    const sonuc = await uyarilariYenileVeKaydet(
      {
        kullaniciId: "u1",
        kurallar: [kural("talep_yanit_bekliyor", async () => [durum()]).k],
      },
      b,
    );
    expect(sonuc).toEqual({
      durum: "tamam",
      hesaplamaZamani: AN,
      hataliTurler: [],
    });
    expect(yazilan.calisma).toEqual([
      {
        ranAt: AN,
        ranBy: "u1",
        kontrolEdilen: ["talep_yanit_bekliyor"],
        hataVeren: [],
      },
    ]);
    expect(yazilan.eklenen).toEqual([durumdanSatir(durum(), AN)]);
    expect(yazilan.eklenen[0]).toMatchObject({
      subject_type: "team",
      opened_at: AN,
      last_seen_at: AN,
    });
  });

  it("kapalı türün kuralı çağrılmaz", async () => {
    const { b } = sahte();
    const dikkat = kural("ekip_dikkat", async () => []);
    await uyarilariYenileVeKaydet(
      { kullaniciId: "u1", kurallar: [dikkat.k] },
      b,
    );
    expect(dikkat.hesapla).not.toHaveBeenCalled();
  });

  it("süren uyarı id'siyle güncellenir (son görülme yazılır); dönmeyen kapanır (resolved)", async () => {
    const { b, yazilan } = sahte({
      acikUyarilar: async () => [
        satir(),
        satir({ id: 8, subject_id: "2", squad_ref: "2" }),
      ],
    });
    await uyarilariYenileVeKaydet(
      {
        kullaniciId: "u1",
        kurallar: [kural("talep_yanit_bekliyor", async () => [durum()]).k],
      },
      b,
    );
    expect(yazilan.eklenen).toEqual([]);
    expect(yazilan.guncellenen).toEqual([
      {
        id: 7,
        alanlar: {
          squad_ref: "1",
          description: "2 talep 10 günden uzun süredir yanıt bekliyor.",
          value: 2,
          threshold: 10,
          source_path: "/program/ilerleme",
          last_seen_at: AN,
        },
      },
    ]);
    expect(yazilan.kapatilan).toEqual([
      { id: 8, kapanma: AN, neden: "resolved" },
    ]);
  });

  it("yarışta açık satır zaten varsa (23505) ekleme güncellemeye döner", async () => {
    const { b, yazilan } = sahte({ ekle: async () => "zaten_acik" });
    await uyarilariYenileVeKaydet(
      {
        kullaniciId: "u1",
        kurallar: [kural("talep_yanit_bekliyor", async () => [durum()]).k],
      },
      b,
    );
    expect(yazilan.acikGuncellenen).toMatchObject([
      {
        a: {
          alert_type: "talep_yanit_bekliyor",
          subject_type: "team",
          subject_id: "1",
        },
        alanlar: { value: 2, last_seen_at: AN },
      },
    ]);
  });

  it("kuralı hata veren tür failed_types'a yazılır, açık uyarılarına dokunulmaz", async () => {
    const { b, yazilan } = sahte({ acikUyarilar: async () => [satir()] });
    const sonuc = await uyarilariYenileVeKaydet(
      {
        kullaniciId: "u1",
        kurallar: [
          kural("talep_yanit_bekliyor", async () => {
            throw new Error("talep verisi okunamadı");
          }).k,
        ],
      },
      b,
    );
    expect(sonuc).toMatchObject({
      durum: "tamam",
      hataliTurler: ["talep_yanit_bekliyor"],
    });
    expect(yazilan.calisma).toEqual([
      {
        ranAt: AN,
        ranBy: "u1",
        kontrolEdilen: ["talep_yanit_bekliyor"],
        hataVeren: ["talep_yanit_bekliyor"],
      },
    ]);
    expect(yazilan.kapatilan).toEqual([]);
    expect(yazilan.guncellenen).toEqual([]);
  });

  it("devre dışı katılımcının açık uyarısı participant_inactive ile kapanır", async () => {
    const { b, yazilan } = sahte({
      acikUyarilar: async () => [
        satir({ subject_type: "participant", subject_id: "k1" }),
      ],
      devreDisiKatilimcilar: async () => ["k1"],
    });
    await uyarilariYenileVeKaydet({ kullaniciId: "u1", kurallar: [] }, b);
    expect(yazilan.kapatilan).toEqual([
      { id: 7, kapanma: AN, neden: "participant_inactive" },
    ]);
  });

  it("veritabanı hatası fırlatılmaz, 'hata' döner", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { b } = sahte({
      turAyarlari: async () => {
        throw new Error("bağlantı koptu");
      },
    });
    expect(
      await uyarilariYenileVeKaydet({ kullaniciId: "u1", kurallar: [] }, b),
    ).toEqual({ durum: "hata" });
    vi.restoreAllMocks();
  });
});

describe("satırlar", () => {
  it("veritabanı satırı kayda çevrilir; bilinmeyen tür ya da konu atlanır", () => {
    expect(satirdanUyari(satir())).toMatchObject({
      id: "7",
      tur: "talep_yanit_bekliyor",
      konu: { tur: "ekip", id: "1" },
      durum: "acik",
    });
    expect(satirdanUyari(satir({ alert_type: "bilinmeyen" }))).toBeNull();
    expect(satirdanUyari(satir({ subject_type: "squad" }))).toBeNull();
    expect(
      satirdanUyari(satir({ closed_at: AN, close_reason: "type_disabled" })),
    ).toMatchObject({ durum: "kapali", kapanmaNedeni: "type_disabled" });
  });
});

describe("uyarilariOkuVe · E7-T04, E7-T05", () => {
  const okuma = (ek: Partial<UyariOkumaBagimliliklari> = {}) => {
    const uyarilar = vi.fn(async () => [
      { ...satir(), decision_status: "pending" },
      {
        ...satir({
          id: 8,
          closed_at: AN,
          close_reason: "resolved",
        }),
        decision_status: "decided",
      },
    ]);
    const b: UyariOkumaBagimliliklari = {
      izinVar: async () => true,
      uyarilar,
      turler: async () => [
        {
          key: "talep_yanit_bekliyor",
          name: "Talep yanıt bekliyor",
          is_enabled: true,
        },
        { key: "eski_tur", name: "Bilinmeyen", is_enabled: true },
      ],
      sonCalisma: async () => ({ ran_at: AN, failed_types: [] }),
      sonBasarili: async () => null,
      ...ek,
    };
    return { b, uyarilar };
  };

  it("izin yoksa hiçbir şey okunmaz", async () => {
    const { b, uyarilar } = okuma({ izinVar: async () => false });
    expect(await uyarilariOkuVe(b)).toEqual({ durum: "yetkisiz" });
    expect(uyarilar).not.toHaveBeenCalled();
  });

  it("açık ve geçmiş ayrılır; karar durumu, tür listesi ve son hesaplama gelir", async () => {
    const { b } = okuma();
    const sonuc = await uyarilariOkuVe(b);
    expect(sonuc).toMatchObject({
      durum: "tamam",
      acik: [{ id: "7", kararDurumu: "pending" }],
      gecmis: [{ id: "8", kararDurumu: "decided", kapanmaNedeni: "resolved" }],
      turler: [
        { kod: "talep_yanit_bekliyor", ad: "Talep yanıt bekliyor", acik: true },
      ],
      sonHesaplama: { zaman: AN, hataliTurler: [] },
      sonBasarili: {},
    });
  });

  it("karar notu yalnız son haliyle gelir; notsuz uyarıda null (E7-T07)", async () => {
    const notZamani = "2026-12-16T11:05:00.000Z";
    const { b } = okuma({
      uyarilar: vi.fn(async () => [
        { ...satir(), decision_status: "pending", decision_note: null },
        {
          ...satir({ id: 8, closed_at: AN, close_reason: "resolved" }),
          decision_status: "decided",
          decision_note: "  Mentorla görüşüldü.  ",
          decision_note_by: "kullanici-1",
          decision_note_at: notZamani,
        },
      ]),
    });
    const sonuc = await uyarilariOkuVe(b);
    if (sonuc.durum !== "tamam") throw new Error();
    expect(sonuc.acik[0].kararNotu).toBeNull();
    expect(sonuc.gecmis[0].kararNotu).toEqual({
      metin: "Mentorla görüşüldü.",
      yazanId: "kullanici-1",
      zaman: notZamani,
    });
  });

  it("son hesaplamada hata veren türün son başarılı hesaplaması gelir", async () => {
    const onceki = "2026-12-14T07:00:00.000Z";
    const sonBasarili = vi.fn(async () => onceki);
    const { b } = okuma({
      sonCalisma: async () => ({
        ran_at: AN,
        failed_types: ["talep_yanit_bekliyor"],
      }),
      sonBasarili,
    });
    const sonuc = await uyarilariOkuVe(b);
    expect(sonuc).toMatchObject({
      sonHesaplama: { zaman: AN, hataliTurler: ["talep_yanit_bekliyor"] },
      sonBasarili: { talep_yanit_bekliyor: onceki },
    });
    expect(sonBasarili).toHaveBeenCalledWith("talep_yanit_bekliyor");
  });

  it("konu ya da ekip süzmesi veri katmanına iletilir (E7-T05)", async () => {
    const { b, uyarilar } = okuma();
    await uyarilariOkuVe(b, { ekipRef: "1" });
    expect(uyarilar).toHaveBeenCalledWith({ ekipRef: "1" });
  });

  it("yalnız açık uyarılar istenince tür listesi ve son hesaplama okunmaz", async () => {
    const turler = vi.fn(async () => []);
    const sonCalisma = vi.fn(async () => null);
    const { b } = okuma({ turler, sonCalisma });
    expect(await uyarilariOkuVe(b, { yalnizAcik: true })).toMatchObject({
      durum: "tamam",
      acik: [{ id: "7" }],
      turler: [],
      sonHesaplama: null,
    });
    expect(turler).not.toHaveBeenCalled();
    expect(sonCalisma).not.toHaveBeenCalled();
  });

  it("okuma hatası fırlatılmaz, 'hata' döner", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { b } = okuma({
      turler: async () => {
        throw new Error("bağlantı koptu");
      },
    });
    expect(await uyarilariOkuVe(b)).toEqual({ durum: "hata" });
    vi.restoreAllMocks();
  });
});
