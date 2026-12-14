import {
  KONU_TURU_DB,
  UYARI_TURLERI,
  uyarilariHesapla,
  uyarilariUzlastir,
  type KapanmaNedeni,
  type KayitliUyari,
  type KonuTuru,
  type UyariDurumu,
  type UyariKurali,
  type UyariTuru,
} from "@/lib/uyari";

// Uyarı kaydının yenileme ve okuma akışı · E7-T01
//
// Veritabanı işleri dışarıdan verilir (lib/supabase/uyari-deposu.ts,
// server-only, service_role); burada yalnızca sıra ve kural var, test edilir.
// Tablolar: divizyon-veri#259 (izleme.alerts, alert_types, alert_runs;
// docs/izleme/uyari-bicimi.md).
//
// Yenileme (Uyarılar sayfası açılışı ve "Yenile", E7-T04):
//   1. İzin (izleme · alerts · read); yoksa hiçbir şey okunmaz, yazılmaz.
//   2. Tür ayarları, açık uyarılar ve devre dışı katılımcılar okunur.
//   3. Açık türlerin kuralları çağrılır (lib/uyari.ts · uyarilariHesapla).
//   4. alert_runs'a çalışma yazılır: çağrılan ve hata veren türler.
//   5. Uzlaştırma (uyarilariUzlastir) yazılır: aç / güncelle / kapat. Aynı
//      tür + konu için açık satır yarışta zaten açılmışsa (23505) ekleme
//      güncellemeye döner.
// Hata fırlatılmaz; sonuç döner. Bir türün kuralı hata verirse sonuç yine
// "tamam", tür hataliTurler'da gelir.

/** izleme.alerts satırı (yalnızca kullanılan sütunlar). */
export interface UyariSatiri {
  id: number;
  alert_type: string;
  subject_type: string;
  subject_id: string;
  squad_ref: string | null;
  description: string;
  value: number | null;
  threshold: number | null;
  source_path: string;
  opened_at: string;
  last_seen_at: string;
  closed_at: string | null;
  close_reason: string | null;
}

/** Yeni uyarı satırı (izleme.alerts insert). */
export interface YeniUyariSatiri {
  alert_type: UyariTuru;
  subject_type: (typeof KONU_TURU_DB)[KonuTuru];
  subject_id: string;
  squad_ref: string | null;
  description: string;
  value: number;
  threshold: number | null;
  source_path: string;
  opened_at: string;
  last_seen_at: string;
}

/** Süren uyarının güncellenen alanları. */
export interface UyariGuncellemesi {
  squad_ref: string | null;
  description: string;
  value: number;
  threshold: number | null;
  source_path: string;
  last_seen_at: string;
}

export interface UyariKayitBagimliliklari {
  /** has_permission('izleme', 'alerts', 'read'), kullanıcının oturumuyla. */
  izinVar(): Promise<boolean>;
  /** alert_types: tür kodu ve açık mı. */
  turAyarlari(): Promise<readonly { kod: string; acik: boolean }[]>;
  /** Açık uyarılar (closed_at boş). */
  acikUyarilar(): Promise<readonly UyariSatiri[]>;
  /** Devre dışı katılımcıların kimlikleri (ortak.users.is_active = false). */
  devreDisiKatilimcilar(): Promise<readonly string[]>;
  /** alert_runs'a çalışma ekler. */
  calismaYaz(c: {
    ranAt: string;
    ranBy: string;
    kontrolEdilen: readonly string[];
    hataVeren: readonly string[];
  }): Promise<void>;
  /** Yeni uyarı ekler; aynı tür + konu için açık satır varsa (23505) "zaten_acik". */
  ekle(satir: YeniUyariSatiri): Promise<"eklendi" | "zaten_acik">;
  /** Tür + konudaki açık satırı günceller (yarışta açılmış satır için). */
  acigiGuncelle(
    anahtar: Pick<
      YeniUyariSatiri,
      "alert_type" | "subject_type" | "subject_id"
    >,
    alanlar: UyariGuncellemesi,
  ): Promise<void>;
  guncelle(id: number, alanlar: UyariGuncellemesi): Promise<void>;
  kapat(
    id: number,
    kapanma: string,
    neden: Exclude<KapanmaNedeni, "type_disabled">,
  ): Promise<void>;
  /** Saat; testte sabitlenir. */
  simdi?: () => Date;
}

export type UyariYenilemeSonucu =
  | {
      durum: "tamam";
      /** Bu hesaplamanın zamanı (alert_runs.ran_at, ISO). */
      hesaplamaZamani: string;
      /** Kuralı hata veren türler; açık uyarılarına dokunulmadı. */
      hataliTurler: UyariTuru[];
    }
  | { durum: "yetkisiz" }
  | { durum: "hata" };

const BILINEN_TURLER: ReadonlySet<string> = new Set(
  UYARI_TURLERI.map((t) => t.kod),
);

const KONU_TURU: Readonly<Record<string, KonuTuru>> = Object.fromEntries(
  Object.entries(KONU_TURU_DB).map(([ic, db]) => [db, ic as KonuTuru]),
);

function bilinenTurMu(kod: string): kod is UyariTuru {
  return BILINEN_TURLER.has(kod);
}

/**
 * Veritabanı satırını çekirdeğin kaydına çevirir. Bilinmeyen tür ya da konu
 * türündeki satır (kodla şema ayrışırsa) null: uzlaştırmaya girmez,
 * dokunulmaz.
 */
export function satirdanUyari(s: UyariSatiri): KayitliUyari | null {
  const konuTuru = KONU_TURU[s.subject_type];
  if (!bilinenTurMu(s.alert_type) || !konuTuru) return null;
  return {
    id: String(s.id),
    tur: s.alert_type,
    konu: { tur: konuTuru, id: s.subject_id },
    ekipRef: s.squad_ref,
    aciklama: s.description,
    deger: s.value ?? 0,
    esik: s.threshold,
    baglanti: s.source_path,
    ilkGorulme: s.opened_at,
    sonGorulme: s.last_seen_at,
    durum: s.closed_at === null ? "acik" : "kapali",
    kapanma: s.closed_at,
    kapanmaNedeni:
      s.close_reason === "resolved" ||
      s.close_reason === "participant_inactive" ||
      s.close_reason === "type_disabled"
        ? s.close_reason
        : null,
  };
}

/** Kural durumunu yeni uyarı satırına çevirir. */
export function durumdanSatir(d: UyariDurumu, an: string): YeniUyariSatiri {
  return {
    alert_type: d.tur,
    subject_type: KONU_TURU_DB[d.konu.tur],
    subject_id: d.konu.id,
    squad_ref: d.ekipRef,
    description: d.aciklama,
    value: d.deger,
    threshold: d.esik,
    source_path: d.baglanti,
    opened_at: an,
    last_seen_at: an,
  };
}

function guncellemeAlanlari(
  d: Pick<UyariDurumu, "ekipRef" | "aciklama" | "deger" | "esik" | "baglanti">,
  sonGorulme: string,
): UyariGuncellemesi {
  return {
    squad_ref: d.ekipRef,
    description: d.aciklama,
    value: d.deger,
    threshold: d.esik,
    source_path: d.baglanti,
    last_seen_at: sonGorulme,
  };
}

/** Uyarıları hesaplar ve kaydeder (E7-T01). Hata fırlatmaz. */
export async function uyarilariYenileVeKaydet(
  girdi: { kullaniciId: string; kurallar: readonly UyariKurali[] },
  b: UyariKayitBagimliliklari,
): Promise<UyariYenilemeSonucu> {
  try {
    if (!(await b.izinVar())) return { durum: "yetkisiz" };

    const [ayarlar, acikSatirlar, devreDisi] = await Promise.all([
      b.turAyarlari(),
      b.acikUyarilar(),
      b.devreDisiKatilimcilar(),
    ]);
    const acikTurler = new Set<UyariTuru>();
    for (const a of ayarlar) {
      if (a.acik && bilinenTurMu(a.kod)) acikTurler.add(a.kod);
    }

    const hesap = await uyarilariHesapla(girdi.kurallar, acikTurler);
    const simdi = (b.simdi ?? (() => new Date()))();
    const an = simdi.toISOString();

    const kayitli = acikSatirlar
      .map(satirdanUyari)
      .filter((u): u is KayitliUyari => u !== null);
    const degisiklik = uyarilariUzlastir(kayitli, hesap.durumlar, {
      simdi,
      hesaplananTurler: hesap.hesaplananTurler,
      devreDisiKatilimcilar: new Set(devreDisi),
    });

    await b.calismaYaz({
      ranAt: an,
      ranBy: girdi.kullaniciId,
      kontrolEdilen: [...hesap.hesaplananTurler, ...hesap.hataliTurler],
      hataVeren: hesap.hataliTurler,
    });

    await Promise.all([
      ...degisiklik.acilacak.map(async (d) => {
        const satir = durumdanSatir(d, an);
        if ((await b.ekle(satir)) === "zaten_acik") {
          await b.acigiGuncelle(satir, guncellemeAlanlari(d, an));
        }
      }),
      ...degisiklik.guncellenecek.map((g) =>
        b.guncelle(Number(g.id), guncellemeAlanlari(g, g.sonGorulme)),
      ),
      ...degisiklik.kapanacak.map((k) =>
        b.kapat(Number(k.id), k.kapanma, k.neden),
      ),
    ]);

    return {
      durum: "tamam",
      hesaplamaZamani: an,
      hataliTurler: hesap.hataliTurler,
    };
  } catch (hata) {
    console.error("[uyarilar] yenileme yapılamadı", {
      mesaj: hata instanceof Error ? hata.message : String(hata),
    });
    return { durum: "hata" };
  }
}

/* ------------------------------------------------------------ Okuma */

export interface UyariOkumaBagimliliklari {
  izinVar(): Promise<boolean>;
  /** Açık uyarılar, ilk görülme yeniden eskiye. */
  acikUyarilar(): Promise<readonly UyariSatiri[]>;
  /** Kapanan uyarılar, kapanma yeniden eskiye (sınırlı). */
  gecmisUyarilar(): Promise<readonly UyariSatiri[]>;
  /** Son hesaplamanın zamanı (en büyük alert_runs.ran_at); yoksa null. */
  sonHesaplama(): Promise<string | null>;
}

export type UyariOkumaSonucu =
  | {
      durum: "tamam";
      acik: KayitliUyari[];
      gecmis: KayitliUyari[];
      sonHesaplama: string | null;
    }
  | { durum: "yetkisiz" }
  | { durum: "hata" };

/** Uyarıları okur (E7-T04, E7-T05). Konu adı tutulmaz; ekran kaynaktan okur. */
export async function uyarilariOkuVe(
  b: UyariOkumaBagimliliklari,
): Promise<UyariOkumaSonucu> {
  try {
    if (!(await b.izinVar())) return { durum: "yetkisiz" };
    const [acik, gecmis, sonHesaplama] = await Promise.all([
      b.acikUyarilar(),
      b.gecmisUyarilar(),
      b.sonHesaplama(),
    ]);
    const cevir = (satirlar: readonly UyariSatiri[]) =>
      satirlar.map(satirdanUyari).filter((u): u is KayitliUyari => u !== null);
    return {
      durum: "tamam",
      acik: cevir(acik),
      gecmis: cevir(gecmis),
      sonHesaplama,
    };
  } catch (hata) {
    console.error("[uyarilar] okuma yapılamadı", {
      mesaj: hata instanceof Error ? hata.message : String(hata),
    });
    return { durum: "hata" };
  }
}
