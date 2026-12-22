import { describe, expect, it } from "vitest";

import {
  EPIC7_ESIKLERI,
  KONU_TURU_DB,
  ilkKurulumAcikTurler,
  uyariHedefi,
  UYARI_TURLERI,
  uyarilariHesapla,
  uyarilariUzlastir,
  type KayitliUyari,
  type UyariDurumu,
  type UyariKurali,
  type UyariTuru,
} from "./uyari";
import { erisimDurumu } from "./yetki";

const T1 = new Date("2026-12-14T07:00:00Z");
const T2 = new Date("2026-12-14T08:00:00Z");
const T3 = new Date("2026-12-14T09:00:00Z");

const TEST_TURU = "talep_yanit_bekliyor";

const durum = (ek: Partial<UyariDurumu> = {}): UyariDurumu => ({
  tur: TEST_TURU,
  konu: { tur: "ekip", id: "e1" },
  ekipRef: "e1",
  aciklama: "Test durumu",
  deger: 5,
  esik: 3,
  baglanti: "/katilim",
  ...ek,
});

/** Değişiklikleri kayda uygular (veritabanının yerine). */
function uygula(
  kayitli: KayitliUyari[],
  d: ReturnType<typeof uyarilariUzlastir>,
): KayitliUyari[] {
  let sira = kayitli.length;
  const sonuc = kayitli.map((u) => {
    const g = d.guncellenecek.find((x) => x.id === u.id);
    const k = d.kapanacak.find((x) => x.id === u.id);
    return {
      ...u,
      ...(g && {
        deger: g.deger,
        esik: g.esik,
        aciklama: g.aciklama,
        baglanti: g.baglanti,
        ekipRef: g.ekipRef,
        sonGorulme: g.sonGorulme,
      }),
      ...(k && {
        durum: "kapali" as const,
        kapanma: k.kapanma,
        kapanmaNedeni: k.neden,
      }),
    };
  });
  for (const a of d.acilacak) {
    sonuc.push({
      ...a,
      id: `u${++sira}`,
      durum: "acik",
      kapanma: null,
      kapanmaNedeni: null,
    });
  }
  return sonuc;
}

function hesapla(
  kayitli: KayitliUyari[],
  durumlar: UyariDurumu[],
  simdi: Date,
  devreDisi: string[] = [],
) {
  return uygula(
    kayitli,
    uyarilariUzlastir(kayitli, durumlar, {
      simdi,
      hesaplananTurler: new Set([TEST_TURU]),
      devreDisiKatilimcilar: new Set(devreDisi),
    }),
  );
}

describe("uyarilariUzlastir · E7-T01", () => {
  it("kural bir durum döndürünce uyarı açılıyor; değer değişince güncelleniyor; dönmeyince kapanıyor ve kayıtta kalıyor", () => {
    let kayit = hesapla([], [durum({ deger: 5 })], T1);
    expect(kayit).toMatchObject([
      { durum: "acik", deger: 5, ilkGorulme: T1.toISOString(), kapanma: null },
    ]);

    kayit = hesapla(kayit, [durum({ deger: 7 })], T2);
    expect(kayit).toHaveLength(1);
    expect(kayit[0]).toMatchObject({
      durum: "acik",
      deger: 7,
      ilkGorulme: T1.toISOString(),
      sonGorulme: T2.toISOString(),
    });

    kayit = hesapla(kayit, [], T3);
    expect(kayit).toHaveLength(1);
    expect(kayit[0]).toMatchObject({
      durum: "kapali",
      kapanma: T3.toISOString(),
      kapanmaNedeni: "resolved",
      deger: 7,
    });
  });

  it("aynı konu ve tür için ikinci uyarı açılmıyor", () => {
    let kayit = hesapla([], [durum(), durum({ deger: 9 })], T1);
    expect(kayit).toHaveLength(1);
    kayit = hesapla(kayit, [durum()], T2);
    expect(kayit.filter((u) => u.durum === "acik")).toHaveLength(1);
  });

  it("değer aynı olsa da süren uyarının son görülmesi yazılıyor", () => {
    const kayit = hesapla([], [durum()], T1);
    const d = uyarilariUzlastir(kayit, [durum()], {
      simdi: T2,
      hesaplananTurler: new Set([TEST_TURU]),
      devreDisiKatilimcilar: new Set(),
    });
    expect(d.acilacak).toEqual([]);
    expect(d.kapanacak).toEqual([]);
    expect(d.guncellenecek).toMatchObject([
      { id: kayit[0].id, deger: 5, sonGorulme: T2.toISOString() },
    ]);
  });

  it("kapanıp yeniden oluşan durum yeni uyarı açıyor; eskisi kapalı kalıyor", () => {
    let kayit = hesapla([], [durum()], T1);
    kayit = hesapla(kayit, [], T2);
    kayit = hesapla(kayit, [durum()], T3);
    expect(kayit.map((u) => [u.durum, u.ilkGorulme])).toEqual([
      ["kapali", T1.toISOString()],
      ["acik", T3.toISOString()],
    ]);
  });

  it("devre dışı bırakılan katılımcının açık uyarısı bir sonraki hesaplamada kapanıyor; yenisi açılmıyor", () => {
    const kisi = durum({ konu: { tur: "katilimci", id: "k1" }, ekipRef: "e1" });
    let kayit = hesapla([], [kisi], T1);
    expect(kayit[0].durum).toBe("acik");

    kayit = hesapla(kayit, [kisi], T2, ["k1"]);
    expect(kayit).toHaveLength(1);
    expect(kayit[0]).toMatchObject({
      durum: "kapali",
      kapanma: T2.toISOString(),
      kapanmaNedeni: "participant_inactive",
    });

    expect(hesapla([], [kisi], T1, ["k1"])).toEqual([]);
  });

  it("hesaplanmayan (kapalı ya da hata veren) türün açık uyarısına dokunulmuyor", () => {
    const kayit = hesapla([], [durum()], T1);
    const d = uyarilariUzlastir(kayit, [], {
      simdi: T2,
      hesaplananTurler: new Set(),
      devreDisiKatilimcilar: new Set(),
    });
    expect(d.kapanacak).toEqual([]);
  });
});

describe("uyarilariHesapla · E7-T01", () => {
  const kural = (tur: UyariTuru, sonuc: () => Promise<UyariDurumu[]>) => {
    let cagrildi = 0;
    const k: UyariKurali = {
      tur,
      hesapla: () => {
        cagrildi++;
        return sonuc();
      },
    };
    return { k, cagrildi: () => cagrildi };
  };

  it("kapalı türün kuralı çağrılmıyor", async () => {
    const acik = kural("ekip_kritik", async () => [
      durum({ tur: "ekip_kritik" }),
    ]);
    const kapali = kural("surekli_dusus", async () => [
      durum({ tur: "surekli_dusus" }),
    ]);
    const s = await uyarilariHesapla(
      [acik.k, kapali.k],
      new Set(["ekip_kritik"] as const),
    );
    expect(acik.cagrildi()).toBe(1);
    expect(kapali.cagrildi()).toBe(0);
    expect(s.durumlar.map((d) => d.tur)).toEqual(["ekip_kritik"]);
    expect([...s.hesaplananTurler]).toEqual(["ekip_kritik"]);
  });

  it("hata veren kural ötekileri durdurmuyor ve hesaplanmış sayılmıyor", async () => {
    const iyi = kural("ekip_kritik", async () => [
      durum({ tur: "ekip_kritik" }),
    ]);
    const bozuk = kural("surekli_dusus", async () => {
      throw new Error("kaynak okunamadı");
    });
    const s = await uyarilariHesapla(
      [iyi.k, bozuk.k],
      new Set(["ekip_kritik", "surekli_dusus"] as const),
    );
    expect([...s.hesaplananTurler]).toEqual(["ekip_kritik"]);
    expect(s.hataliTurler).toEqual(["surekli_dusus"]);
  });

  it("kuralın kendi türü dışında döndürdüğü durum yok sayılıyor", async () => {
    const k = kural("ekip_kritik", async () => [
      durum({ tur: "ekip_kritik" }),
      durum({ tur: "geriledi" }),
    ]);
    const s = await uyarilariHesapla([k.k], new Set(["ekip_kritik"] as const));
    expect(s.durumlar.map((d) => d.tur)).toEqual(["ekip_kritik"]);
  });
});

describe("uyarı türleri ve Epic 7 eşikleri (AC-06.1)", () => {
  it("12 tür var; ilk kurulumda 8'i açık, 4'ü kapalı", () => {
    expect(UYARI_TURLERI).toHaveLength(12);
    expect([...ilkKurulumAcikTurler()].sort()).toEqual(
      [
        "ekip_kritik",
        "kritik_devamsizlik",
        "surekli_dusus",
        "ekip_geride",
        "ilerleme_yok",
        "geriledi",
        "talep_yanit_bekliyor",
        "dusuk_katilimli_etkinlik",
      ].sort(),
    );
    expect(
      UYARI_TURLERI.filter((t) => !t.ilkKurulumAcik).map((t) => t.ad),
    ).toEqual([
      "Üretim verisi eksik",
      "Birden fazla dönem ilerleme yok",
      "Ekip dikkat",
      "Ürün hedefinin gerisinde",
    ]);
  });

  it("dv#259'daki tür kodlarıyla aynı; konu türleri veritabanı değerlerine eşleniyor", () => {
    const kodlar = UYARI_TURLERI.map((t) => t.kod) as string[];
    for (const k of [
      "urun_hedefi_gerisinde",
      "donemlik_ilerleme_yok",
      "talep_yanit_bekliyor",
    ]) {
      expect(kodlar).toContain(k);
    }
    expect(KONU_TURU_DB).toEqual({
      ekip: "team",
      katilimci: "participant",
      etkinlik: "event",
      program: "program",
    });
  });

  it("Epic 7 eşiklerinin ilk kurulum değerleri (AC-07.2)", () => {
    expect(EPIC7_ESIKLERI.urun_hedefi_yuzde.varsayilan).toBe(50);
    expect(EPIC7_ESIKLERI.donem_sayisi.varsayilan).toBe(2);
    expect(EPIC7_ESIKLERI.talep_suresi_gun.varsayilan).toBe(10);
  });
});

describe("uyariHedefi", () => {
  const hedef = (tur: string, aciklama = "") =>
    uyariHedefi({ tur, aciklama, baglanti: "/kayittaki-yol" });

  it("her tür içeriğine uyan, Direktörlüğün açabildiği ekrana gider", () => {
    for (const { kod } of UYARI_TURLERI) {
      const adres = hedef(kod, "Katılım: Kritik");
      expect(adres).not.toBe("/kayittaki-yol");
      expect(erisimDurumu({ rol: "direktor" }, adres)).toBe(200);
    }
    expect(hedef("surekli_dusus")).toBe("/katilim");
    expect(hedef("kritik_devamsizlik")).toBe("/katilim/liste");
    expect(hedef("talep_yanit_bekliyor")).toBe("/talep-destek");
    expect(hedef("geriledi")).toBe("/degerlendirme");
  });

  it("kritik devamsızlık kişi biliniyorsa onun kartını açar", () => {
    expect(
      uyariHedefi({
        tur: "kritik_devamsizlik",
        aciklama: "",
        baglanti: "/x",
        konu: { tur: "katilimci", id: "k 1" },
      }),
    ).toBe("/katilim/liste?kisi=k%201");
  });

  it("ekip dikkat ilk nedenin ekranına gider", () => {
    const git = (n: string) => hedef("ekip_dikkat", n);
    expect(git("Katılım: Kritik, Üretim: Geride")).toBe("/katilim");
    expect(git("Üretim: Geride")).toBe("/program/ilerleme");
    expect(git("Gelişim: 1 yetkinlikte geriledi")).toBe("/degerlendirme");
    expect(git("Başka")).toBe("/kayittaki-yol");
  });

  it("bilinmeyen tür kayıttaki yolu açar", () => {
    expect(hedef("yeni_tur")).toBe("/kayittaki-yol");
    expect(hedef("constructor")).toBe("/kayittaki-yol");
  });
});
