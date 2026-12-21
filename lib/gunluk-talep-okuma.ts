import { istanbulGunu, type Gun } from "@/lib/devam";
import type { IterasyonSatiri } from "@/lib/gunluk-aktiflik";
import {
  GUNLUK_KAYNAGI,
  okumaHatasiniKaydet,
  type KatilimAktarimLogu,
} from "@/lib/gunluk-katilim";
import {
  TALEP_GORUNUMU,
  talepleriDerle,
  type GunlukTalep,
} from "@/lib/gunluk-talep";
import {
  TALEP_DURUM_GORUNUMU,
  talepYanitLogu,
  talepYanitlariniDerle,
  type TalepYanitBilgisi,
  type TalepYanitOkumaHatasi,
} from "@/lib/gunluk-talep-yanit";
import { loguDene, okumaSonucunuKaydet } from "@/lib/okuma-logu";
import { iterasyondanProgram, programKapsami } from "@/lib/program-secimi";

// Dijital Günlük talep verisinin tek okuması (T-18.6 + T-18.7, K4).
//
// T-18.6 (talep listesi: tür, açılış, dönem) ve T-18.7 (ilk yanıt, durum,
// durum geçmişi, yanıt süresi) aynı görünümü okuyor. Ekrana bağlanırken iki
// ayrı okuma olmasın diye (TL, Selçuk Dinç, 12 Aralık) burada birleşir:
//   - izin bir kez sorulur,
//   - gunluk.pizle_gunluk_talep_v1 bir kez okunur (iki kartın sütunları
//     birlikte), gunluk.pizle_gunluk_talep_durum_v1 bir kez okunur,
//   - dönemler bir kez okunur,
//   - import_log'a tek satır yazılır.
// Aynı satırlar iki kartın saf mantığından geçer (talepleriDerle,
// talepYanitlariniDerle) ve talep kimliğiyle tek listede birleşir.
//
// Listede yalnız T-18.6'nın saydığı talepler vardır: geri alınan, program
// dışındaki, other ve bilinmeyen türdeki talep hiçbir sayıya girmez; yanıt
// süresi de bu yüzden yalnız Öneri ve Destek taleplerinden hesaplanır.
//
// Veritabanı işleri lib/supabase/gunluk-talep-deposu.ts'te (server-only,
// service_role).

/**
 * Talep görünümünden seçilen sütunlar: T-18.6'nın (tür, açılış, durum) ve
 * T-18.7'nin (ilk yanıt) alanları. Talep sahibi, içerik, üstlenen ve kapanış
 * seçilmez.
 */
export const TALEP_OKUMA_SUTUNLARI =
  "request_id, type_code, created_at, status, first_reply_at";

/** Ekrana giden talep: T-18.6'nın satırı ve T-18.7'nin yanıt bilgisi. */
export type GunlukTalepVerisi = GunlukTalep &
  Omit<TalepYanitBilgisi, "talepId" | "acilisZamani">;

/** Hata raporunda bir satır: hangi görünümün kaçıncı kaydı, hangi alan. */
export type TalepVerisiHatasi = TalepYanitOkumaHatasi;

/** Okumanın veritabanı işleri; server-only depoda gerçeklenir. */
export interface TalepVerisiBagimliliklari {
  /** Kullanıcının oturumuyla has_permission('izleme', TALEP_IZIN_KAYNAGI, 'read'). */
  izinVar(): Promise<boolean>;
  /** Talep görünümünün ham satırları (TALEP_OKUMA_SUTUNLARI); yoksa null. */
  talepleriOku(): Promise<readonly unknown[] | null>;
  /** Durum geçmişi görünümünün ham satırları; görünüm yoksa null. */
  durumlariOku(): Promise<readonly unknown[] | null>;
  /** ortak.iterations satırları (programKapsami'nin girdisi). */
  iterasyonlar(): Promise<readonly IterasyonSatiri[]>;
  /** Okumayı izleme.import_log'a yazar (source gunluk, mode screen). */
  logYaz(log: KatilimAktarimLogu): Promise<void>;
  /** Saat; testte sabitlenir. */
  simdi?: () => Date;
}

export type TalepVerisiSonucu =
  | { durum: "yetkisiz" }
  /** Görünümler dev'de yoksa ekran "veri yok" der, kırılmaz. */
  | { durum: "gorunum_yok" }
  /** Okuma başarısız; ekran hata mesajı gösterir, son okunan veri kalır. */
  | { durum: "hata"; mesaj: string }
  | {
      durum: "tamam";
      talepler: GunlukTalepVerisi[];
      hatalar: TalepVerisiHatasi[];
      /** Programın başlangıç günü (ilk dönemin starts_on'u); program yoksa null. */
      programBaslangici: Gun | null;
      /** Okumanın Türkiye günü. */
      bugun: Gun;
    };

export const TALEP_VERISI_HATASI_MESAJI =
  "Dijital Günlük'ten talepler okunamadı. Son okunan veri gösteriliyor.";

const GORUNUM_SIRASI = [TALEP_GORUNUMU, TALEP_DURUM_GORUNUMU];

/**
 * İki kartın hata raporunu birleştirir. Talep görünümünün bir satırı iki
 * doğrulamadan da geçtiği için aynı hata iki kez gelebilir; bir kez yazılır.
 * Sıra: görünüm, sonra satır.
 */
function hatalariBirlestir(
  ...listeler: readonly (readonly TalepVerisiHatasi[])[]
): TalepVerisiHatasi[] {
  const gorulen = new Set<string>();
  const sonuc: TalepVerisiHatasi[] = [];
  for (const h of listeler.flat()) {
    const anahtar = `${h.gorunum}:${h.sira}:${h.alan}:${h.kod}`;
    if (gorulen.has(anahtar)) continue;
    gorulen.add(anahtar);
    sonuc.push(h);
  }
  return sonuc.sort(
    (a, b) =>
      GORUNUM_SIRASI.indexOf(a.gorunum) - GORUNUM_SIRASI.indexOf(b.gorunum) ||
      a.sira - b.sira,
  );
}

/** Hatalı satırı olmayan satır sayısı (iki görünüm birlikte). */
function gecerliSatirSayisi(
  talepSayisi: number,
  durumSayisi: number,
  hatalar: readonly TalepVerisiHatasi[],
): number {
  const hatali = (gorunum: string) =>
    new Set(hatalar.filter((h) => h.gorunum === gorunum).map((h) => h.sira))
      .size;
  return (
    talepSayisi -
    hatali(TALEP_GORUNUMU) +
    (durumSayisi - hatali(TALEP_DURUM_GORUNUMU))
  );
}

/**
 * Ekran açılışı ve "Yenile" için tek okuma:
 *   1. İzin; yoksa hiçbir şey okunmaz, log yazılmaz.
 *   2. Talep ve durum görünümleri birer kez okunur; biri yoksa "gorunum_yok".
 *   3. Program kapsamı ortak.iterations'tan bulunur.
 *   4. Satırlar iki kartın kurallarıyla doğrulanır, süzülür ve birleşir.
 *   5. Okuma import_log'a bir satır yazar.
 * Bir adım hata verirse "hata" döner; önceki veriyi tutmak çağıranın işi.
 */
export async function gunlukTalepVerisiniOku(
  b: TalepVerisiBagimliliklari,
): Promise<TalepVerisiSonucu> {
  const simdi = b.simdi ?? (() => new Date());
  try {
    if (!(await b.izinVar())) return { durum: "yetkisiz" };
  } catch (hata) {
    okumaHatasiniKaydet("talep-izin", hata);
    return { durum: "hata", mesaj: TALEP_VERISI_HATASI_MESAJI };
  }

  const baslangic = simdi();
  try {
    const [talepHam, durumHam] = await Promise.all([
      b.talepleriOku(),
      b.durumlariOku(),
    ]);
    if (talepHam === null || durumHam === null) {
      return { durum: "gorunum_yok" };
    }

    const bugun = istanbulGunu(baslangic);
    const iterasyonlar = await b.iterasyonlar();
    const kapsam = programKapsami(iterasyonlar.map(iterasyondanProgram), bugun);

    const liste = talepleriDerle(talepHam, kapsam);
    const yanit = talepYanitlariniDerle(talepHam, durumHam, kapsam);
    const yanitlar = new Map(yanit.talepler.map((y) => [y.talepId, y]));

    // T-18.6'nın listesi esastır. Yanıt doğrulamasından geçemeyen satır
    // (ör. ilk yanıtı açılıştan önce) hata raporundadır, listeye girmez.
    const talepler: GunlukTalepVerisi[] = [];
    for (const t of liste.talepler) {
      const y = yanitlar.get(t.talepId);
      if (!y) continue;
      talepler.push({
        ...t,
        ilkYanitZamani: y.ilkYanitZamani,
        yanitDurumu: y.yanitDurumu,
        yanitSuresiMs: y.yanitSuresiMs,
        durum: y.durum,
        durumGecmisi: y.durumGecmisi,
        yenidenAcildi: y.yenidenAcildi,
      });
    }

    const hatalar = hatalariBirlestir(liste.hatalar, yanit.hatalar);
    // Log yazılamazsa okuma durmaz; yazım yanıttan sonra (Performans 2).
    const log = talepYanitLogu(
      baslangic,
      simdi(),
      gecerliSatirSayisi(talepHam.length, durumHam.length, hatalar),
      hatalar,
    );
    okumaSonucunuKaydet(GUNLUK_KAYNAGI, log.sonuc, log.bitis, log.reddedilen);
    await loguDene(GUNLUK_KAYNAGI, () => b.logYaz(log));

    return {
      durum: "tamam",
      talepler,
      hatalar,
      programBaslangici: kapsam?.baslangic ?? null,
      bugun,
    };
  } catch (hata) {
    okumaHatasiniKaydet("talep-okuma", hata);
    return { durum: "hata", mesaj: TALEP_VERISI_HATASI_MESAJI };
  }
}
