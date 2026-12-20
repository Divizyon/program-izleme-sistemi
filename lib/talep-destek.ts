import { z } from "zod";

import { gunEkle, haftaAraligi, istanbulGunu, type Gun } from "@/lib/devam";
import { talepDonemi, type TurGrubu } from "@/lib/gunluk-talep";
import type { ProgramKapsami } from "@/lib/program-secimi";
import {
  talepSayilariniHesapla,
  type TalepYanitOzeti,
  type YanitHesabiTalebi,
} from "@/lib/talep-yanit-ortalamasi";

// Talep ve Destek V2 (tuval, 20 Aralık): programın başından bu yana gelen
// talepler, son 8 haftanın gelen / yanıtlanan çizgisi ve ekip toplamları.
// Sayım talepSayilariniHesapla'dan (tek hesap): geri alınan sayılmaz,
// yanıtlanan = ilk yanıtı olan, bekleyen = gelen − yanıtlanan. Kişi yok.
// "Diğer" (other) türü Tümü'de sayılır, Öneri / Destek süzgecinde yoktur
// (Beyin, 20 Aralık; veri-kontrol2).

/** Tür grubu; other ve tanınmayan tür "diger". */
export type DestekGrubu = TurGrubu | "diger";

/** Ekrana giden talep: yalnız sayım alanları (içerik ve sahip yok). */
export type DestekTalebi = YanitHesabiTalebi & {
  grup: DestekGrubu;
  acilisGunu: Gun;
  /** Talebin açıldığı gün sahibinin üye olduğu program ekibinin adı; yoksa null. */
  ekip: string | null;
};

export type TurSecimi = "tumu" | TurGrubu;

export const EKIPSIZ = "Ekipsiz";

export const HAFTA_SAYISI = 8;

export interface DestekHaftasi extends TalepYanitOzeti {
  /** Haftanın pazartesisi. */
  baslangic: Gun;
}

export function turaGoreSuz(
  talepler: readonly DestekTalebi[],
  tur: TurSecimi,
): DestekTalebi[] {
  return tur === "tumu"
    ? [...talepler]
    : talepler.filter((t) => t.grup === tur);
}

export interface EkipToplami extends TalepYanitOzeti {
  ekip: string;
}

/**
 * Ekip başına sayım; ekipler verilen sırada, sonda "Ekipsiz" (ekibi olmayan
 * ya da program ekibinde olmayan sahibin talepleri). Toplamlar genel toplamı
 * tutar.
 */
export function ekipToplamlari(
  talepler: readonly DestekTalebi[],
  ekipler: readonly string[],
): EkipToplami[] {
  const bilinen = new Set(ekipler);
  const ekibi = (t: DestekTalebi) =>
    t.ekip !== null && bilinen.has(t.ekip) ? t.ekip : EKIPSIZ;
  return [...ekipler, EKIPSIZ].map((ekip) => ({
    ekip,
    ...talepSayilariniHesapla(talepler.filter((t) => ekibi(t) === ekip)),
  }));
}

/** Bugünün haftası dahil son 8 hafta; talep açıldığı haftada sayılır. */
export function haftalikTalepler(
  talepler: readonly DestekTalebi[],
  bugun: Gun,
  /** Program döneminin ilk günü: bitişi bundan önce olan haftalar çizilmez. */
  ilkGun?: Gun,
): DestekHaftasi[] {
  const buHafta = haftaAraligi(bugun).baslangic;
  const haftalar = Array.from({ length: HAFTA_SAYISI }, (_, i) => {
    const baslangic = gunEkle(buHafta, (i - HAFTA_SAYISI + 1) * 7);
    const bitis = gunEkle(baslangic, 6);
    return {
      baslangic,
      ...talepSayilariniHesapla(
        talepler.filter(
          (t) => t.acilisGunu >= baslangic && t.acilisGunu <= bitis,
        ),
      ),
    };
  });
  return ilkGun
    ? haftalar.filter((h) => gunEkle(h.baslangic, 6) >= ilkGun)
    : haftalar;
}

/** pizle_gunluk_talep_v1'den other türü için seçilen sütunlar. */
export const DIGER_TALEP_SUTUNLARI =
  "request_id, created_at, status, first_reply_at, user_id";

const digerSatiri = z.object({
  created_at: z.string().refine((v) => !Number.isNaN(Date.parse(v))),
  status: z.string(),
  first_reply_at: z.string().nullable(),
  user_id: z.string().nullable(),
});

/**
 * other türündeki satırlar: geçersiz, geri alınan ve program dışındaki
 * atlanır. Kişi kimliği yalnız ekibi bulmak için kullanılır, çıktıda yok.
 */
export function digerleriDerle(
  satirlar: readonly unknown[],
  kapsam: ProgramKapsami | null,
  ekibi: (kisiId: string, gun: Gun) => string | null,
): DestekTalebi[] {
  return satirlar.flatMap((girdi) => {
    const o = digerSatiri.safeParse(girdi);
    if (!o.success || o.data.status === "cancelled") return [];
    const acilisGunu = istanbulGunu(new Date(o.data.created_at));
    if (talepDonemi(acilisGunu, kapsam) === null) return [];
    return [
      {
        grup: "diger" as const,
        acilisGunu,
        durum: o.data.status,
        yanitDurumu: o.data.first_reply_at ? "yanitlandi" : "bekliyor",
        yanitSuresiMs: null,
        ekip: o.data.user_id ? ekibi(o.data.user_id, acilisGunu) : null,
      },
    ];
  });
}
