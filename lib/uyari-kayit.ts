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

/** Karar notu (E7-T07): yalnız son hali ve son düzenleme bilgisi. */
export interface KararNotu {
  metin: string;
  /** En son ekleyen ya da düzenleyen: ortak.users(id). */
  yazanId: string | null;
  /** Son eklenme / düzenlenme zamanı (ISO). */
  zaman: string;
}

/** Okunan uyarı: kayıt, karar durumu ve karar notu (E7-T07). */
export type OkunanUyari = KayitliUyari & {
  kararDurumu: "pending" | "decided";
  /** Notu yoksa null. */
  kararNotu: KararNotu | null;
};

/** Okumadaki satır: kayıt satırı, karar durumu ve karar notu. */
export type OkunanUyariSatiri = UyariSatiri & {
  decision_status: string | null;
  decision_note?: string | null;
  decision_note_by?: string | null;
  decision_note_at?: string | null;
};

/** E7-T05 (detaylar) için isteğe bağlı süzme. */
export interface UyariFiltresi {
  /** Yalnızca bu konunun uyarıları. */
  konu?: { tur: KonuTuru; id: string };
  /** Yalnızca bu ekibin (squad_ref) uyarıları. */
  ekipRef?: string;
  /** Yalnızca açık uyarılar; geçmiş, tür listesi ve son hesaplama okunmaz. */
  yalnizAcik?: true;
}

export interface UyariTuruBilgisi {
  kod: UyariTuru;
  ad: string;
  acik: boolean;
}

export interface UyariOkumaBagimliliklari {
  izinVar(): Promise<boolean>;
  /** Uyarılar (açık ve kapalı), süzmeye göre. */
  uyarilar(filtre: UyariFiltresi): Promise<readonly OkunanUyariSatiri[]>;
  /** alert_types: kod, ad, açık mı. */
  turler(): Promise<
    readonly { key: string; name: string; is_enabled: boolean }[]
  >;
  /** Son çalışma (en büyük ran_at); yoksa null. */
  sonCalisma(): Promise<{ ran_at: string; failed_types: string[] } | null>;
  /** Türün son başarılı hesaplaması (checked ve failed değil); yoksa null. */
  sonBasarili(tur: string): Promise<string | null>;
}

export type UyariOkumaSonucu =
  | {
      durum: "tamam";
      /** Açık uyarılar, ilk görülme yeniden eskiye. */
      acik: OkunanUyari[];
      /** Kapanan uyarılar, kapanma yeniden eskiye. */
      gecmis: OkunanUyari[];
      turler: UyariTuruBilgisi[];
      /** Son hesaplama; hiç yapılmadıysa null. */
      sonHesaplama: { zaman: string; hataliTurler: UyariTuru[] } | null;
      /**
       * Son hesaplamada hata veren türlerin son başarılı hesaplaması; hiç
       * başarılı olmadıysa null. Hata yoksa boş.
       */
      sonBasarili: Partial<Record<UyariTuru, string | null>>;
    }
  | { durum: "yetkisiz" }
  | { durum: "hata" };

function okunanUyari(s: OkunanUyariSatiri): OkunanUyari | null {
  const u = satirdanUyari(s);
  if (!u) return null;
  const metin = s.decision_note?.trim();
  return {
    ...u,
    kararDurumu: s.decision_status === "decided" ? "decided" : "pending",
    kararNotu:
      metin && s.decision_note_at
        ? {
            metin,
            yazanId: s.decision_note_by ?? null,
            zaman: s.decision_note_at,
          }
        : null,
  };
}

/**
 * Uyarılar sayfası (E7-T04) ve detaylardaki uyarılar (E7-T05). İzin yoksa
 * hiçbir şey okunmaz. Konu adı tutulmaz; ekran kaynaktan okur. Hata
 * fırlatmaz.
 */
export async function uyarilariOkuVe(
  b: UyariOkumaBagimliliklari,
  filtre: UyariFiltresi = {},
): Promise<UyariOkumaSonucu> {
  try {
    if (!(await b.izinVar())) return { durum: "yetkisiz" };
    const [satirlar, turSatirlari, calisma] = await Promise.all([
      b.uyarilar(filtre),
      filtre.yalnizAcik ? [] : b.turler(),
      filtre.yalnizAcik ? null : b.sonCalisma(),
    ]);

    const uyarilar = satirlar
      .map(okunanUyari)
      .filter((u): u is OkunanUyari => u !== null);
    const acik = uyarilar
      .filter((u) => u.durum === "acik")
      .sort((a, b2) => b2.ilkGorulme.localeCompare(a.ilkGorulme));
    const gecmis = uyarilar
      .filter((u) => u.durum === "kapali")
      .sort((a, b2) => (b2.kapanma ?? "").localeCompare(a.kapanma ?? ""));

    const turler: UyariTuruBilgisi[] = [];
    for (const t of turSatirlari) {
      if (bilinenTurMu(t.key)) {
        turler.push({ kod: t.key, ad: t.name, acik: t.is_enabled });
      }
    }

    const hataliTurler = (calisma?.failed_types ?? []).filter(bilinenTurMu);
    // Hata veren tür yoksa (olağan durum) ek okuma yapılmaz.
    const zamanlar = await Promise.all(
      hataliTurler.map((t) => b.sonBasarili(t)),
    );

    return {
      durum: "tamam",
      acik,
      gecmis,
      turler,
      sonHesaplama: calisma ? { zaman: calisma.ran_at, hataliTurler } : null,
      sonBasarili: Object.fromEntries(
        hataliTurler.map((t, i) => [t, zamanlar[i]]),
      ),
    };
  } catch (hata) {
    console.error("[uyarilar] okuma yapılamadı", {
      mesaj: hata instanceof Error ? hata.message : String(hata),
    });
    return { durum: "hata" };
  }
}
