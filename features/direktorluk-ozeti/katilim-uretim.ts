import {
  ekipEtkinlikDevami,
  formatOran,
  oranHesapla,
  type EtkinlikDevamGirdisi,
  type Gun,
} from "@/lib/devam";
import { ekipKatilimcilari, type EkipUyeligi } from "@/lib/ekip-devam-girdisi";
import { TESLIM_HEDEFI_YOK_METNI } from "@/lib/plan-karsilama-orani";
import { planiEpicKartlarinaSuz } from "@/lib/plan-epicleri";
import { planGerceklesmesi } from "@/lib/plan-gerceklesme";
import { planGorunumu } from "@/lib/sprint-baslangic-plani";
import type { PlanOkumaSonucu } from "@/lib/sprint-baslangic-plani-oku";
import type { EpicGuncelDurumu } from "@/lib/teslim-etiketi";

// Katılım ve Üretim kartları (E8-T02, IZL-US8.1.2).
//
// Değerler yeniden hesaplanmaz; ekranların kullandığı ortak hesaplardan gelir:
//  - Devam oranı: Katılım ekranının (/katilim, T-20.1) ekip hesabı
//    (lib/devam.ts · ekipEtkinlikDevami, etkinlik bazında). Program geneli =
//    bütün ekiplerin Katıldı toplamı / payda toplamı (toplu görünümün kuralı,
//    docs/kurallar/direktorluk-toplu-gorunum.md); ekip oranlarının ortalaması
//    değil. Katıldı ve Online katıldı, Mazeretli ve Katılmadı katılmadı sayılır.
//  - Aktif ekip sayısı: bugün en az bir aktif katılımcısı olan ekipler
//    (T-35.1 tanımı, PO kararı 7 Aralık; docs/kurallar/ekip-secimi.md).
//    Katılımcı, devam hesabıyla aynı: bugün ekipte olan, mentor olmayan üye.
//  - Üretim oranı: plan / gerçekleşme özetinin (/program/ozet, T-40.1) aktif
//    sprintleri. Tamamlanan / bugüne kadar planlanan; kartlar ve süzme aynı
//    (epic etiketli kartlar, lib/plan-gerceklesme.ts). Metin plan karşılama
//    oranıyla aynı biçimde: "%75 (3/4)".
// Modele yalnızca sayı ve metin girer; kişi adı, kimliği ya da kart adı yok.

export const KATILIM_ETIKETLERI = {
  devam: "program geneli devam oranı",
  aktifEkip: "aktif ekip",
} as const;

export const URETIM_ETIKETI = "aktif sprintte planlanana göre üretim";

export const KATILIM_METINLERI = {
  hata: "Katılım verisi okunamadı.",
} as const;

export const URETIM_METINLERI = {
  hata: "Üretim verisi okunamadı.",
  programYok: "Bugün süren bir program yok.",
  sprintYok: "Bugünü kapsayan sprint yok.",
  planOkunamadi: "Başlangıç planı okunamadı.",
  hedefYok: TESLIM_HEDEFI_YOK_METNI,
} as const;

export type KatilimOkumasi =
  | { durum: "hata" }
  | {
      durum: "tamam";
      /** ortak.squads; yalnız kimlik. */
      squadlar: readonly { id: number }[];
      /** ortak.squad_members */
      uyelikler: readonly EkipUyeligi[];
      /** Katılım ekranıyla aynı girdi (lib/ekip-devam-girdisi.ts). */
      devam: EtkinlikDevamGirdisi;
    };

export type KatilimKartiModeli =
  | { durum: "mesaj"; mesaj: string }
  | {
      durum: "deger";
      /** "%80,0" ya da "—" */
      devam: string;
      /** "4" */
      aktifEkip: string;
    };

/** Program geneli devam: ekiplerin Katıldı ve payda toplamları. */
export function programDevami(
  squadIdleri: readonly number[],
  uyelikler: readonly EkipUyeligi[],
  devam: EtkinlikDevamGirdisi,
): { katildi: number; payda: number; oran: number | null } {
  const katilimcilar = ekipKatilimcilari(uyelikler, devam.bugun);
  let katildi = 0;
  let payda = 0;
  for (const id of new Set(squadIdleri)) {
    // Katılım ekranı gibi: ekibin bütün katılımcıları aktif sayılır.
    const uyeler = (katilimcilar.get(id) ?? []).map((k) => ({
      ...k,
      aktif: true,
    }));
    const sonuc = ekipEtkinlikDevami(uyeler, devam);
    katildi += sonuc.katildi;
    payda += sonuc.payda;
  }
  return { katildi, payda, oran: oranHesapla(katildi, payda) };
}

export function katilimKarti(okuma: KatilimOkumasi): KatilimKartiModeli {
  if (okuma.durum === "hata") {
    return { durum: "mesaj", mesaj: KATILIM_METINLERI.hata };
  }
  const idler = [...new Set(okuma.squadlar.map((s) => s.id))];
  const { oran } = programDevami(idler, okuma.uyelikler, okuma.devam);
  const katilimcilar = ekipKatilimcilari(okuma.uyelikler, okuma.devam.bugun);
  const aktifEkip = idler.filter(
    (id) => (katilimcilar.get(id)?.length ?? 0) > 0,
  ).length;
  return {
    durum: "deger",
    devam: formatOran(oran),
    aktifEkip: String(aktifEkip),
  };
}

export type UretimOkumasi =
  | { durum: "hata" }
  | {
      durum: "tamam";
      bugun: Gun;
      programVar: boolean;
      /** Bugünü kapsayan sprintlerin plan kayıtları. */
      planlar: readonly PlanOkumaSonucu[];
      etiketler: ReadonlyMap<string, readonly string[]>;
      guncelDurumlar: ReadonlyMap<string, EpicGuncelDurumu>;
    };

export type UretimKartiModeli =
  | { durum: "mesaj"; mesaj: string }
  | {
      durum: "deger";
      /** "%75 (3/4)" */
      deger: string;
      planlanan: number;
      tamamlanan: number;
    };

const oranBicimi = new Intl.NumberFormat("tr-TR", {
  style: "percent",
  maximumFractionDigits: 1,
});

/** Üretim kartının sayıları; okunamadıysa kartın mesajı. */
export function uretimSayilari(
  okuma: UretimOkumasi,
): { planlanan: number; tamamlanan: number } | { mesaj: string } {
  if (okuma.durum === "hata") return { mesaj: URETIM_METINLERI.hata };
  if (!okuma.programVar) return { mesaj: URETIM_METINLERI.programYok };
  if (okuma.planlar.length === 0) return { mesaj: URETIM_METINLERI.sprintYok };

  let planlanan = 0;
  let tamamlanan = 0;
  for (const plan of okuma.planlar) {
    if (plan.durum !== "tamam")
      return { mesaj: URETIM_METINLERI.planOkunamadi };
    let gorunum;
    try {
      gorunum = planGorunumu(plan.kayit);
    } catch {
      return { mesaj: URETIM_METINLERI.planOkunamadi };
    }
    if (gorunum.durum === "veri_yok") continue; // kaydı olmayan sprint
    const suzulmus = planiEpicKartlarinaSuz(gorunum.kayit, okuma.etiketler);
    const sayilar = planGerceklesmesi(
      suzulmus.epicler,
      okuma.guncelDurumlar,
      okuma.bugun,
    );
    planlanan += sayilar.planlanan.length;
    tamamlanan += sayilar.tamamlanan.length;
  }
  return { planlanan, tamamlanan };
}

export function uretimKarti(okuma: UretimOkumasi): UretimKartiModeli {
  const sayilar = uretimSayilari(okuma);
  if ("mesaj" in sayilar) return { durum: "mesaj", mesaj: sayilar.mesaj };
  const { planlanan, tamamlanan } = sayilar;
  const oran = oranHesapla(tamamlanan, planlanan);
  if (oran === null)
    return { durum: "mesaj", mesaj: URETIM_METINLERI.hedefYok };
  return {
    durum: "deger",
    deger: `${oranBicimi.format(oran / 100)} (${tamamlanan}/${planlanan})`,
    planlanan,
    tamamlanan,
  };
}
