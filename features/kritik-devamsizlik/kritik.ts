import {
  bireyselDevam,
  formatOran,
  type DevamGirdisi,
  type Gun,
} from "@/lib/devam";
import { durumSiniflandir } from "@/lib/durum";

// Kritik devamsız katılımcılar · T-27.1 (US-27)
//
// Bireysel devam oranı kritik eşiğin altında kalan katılımcılar "Kritik
// Devamsızlık" etiketiyle, bağlı oldukları mentorlarla birlikte listelenir.
// Oran ortak devam kuralından (lib/devam.ts, T-20.0), Kritik kararı ortak
// durum kuralından (lib/durum.ts, T-26.0) gelir; burada ayrıca hesaplanmaz.
//
//   - Gerçekleşmemiş (bugünden sonraki) program günleri hesaba girmez.
//   - Kayıt eksik günler paydaya girmez; katılımcı bu yüzden Kritik'e düşmez.
//     Kayıt eksik günü olan katılımcı ayrı "Kayıt eksik" etiketiyle görünür.
//   - Oranı olmayan (bütün günleri Kayıt eksik) katılımcı Kritik sayılmaz.
//   - Pasif katılımcı listede yok.
//
// Mentor: katılımcının ekibinde member_role = 'mentor' olan kişi
// (ortak.squad_members). Uygulamadaki mentor rolü yok; bu yalnızca veri
// (Selçuk, 6 Aralık). Bugün ekipte olan mentorlar gösterilir: katılma günü
// bugünden sonra olan ya da ayrılmış mentor gösterilmez.

export interface KritikKatilimci {
  id: string;
  /** Ad ve soyad. */
  ad: string;
  /** Bağlı olduğu ekip (ortak.squads.id); ekibi yoksa null. */
  ekipId: string | null;
  /** Ekip adı; ekibi yoksa null. */
  ekip: string | null;
  /** Pasif katılımcı listede ve hesaplarda yer almaz (T-20.0). */
  aktif: boolean;
}

/** Ekipteki mentor üyeliği (ortak.squad_members, member_role = 'mentor'). */
export interface MentorUyeligi {
  ekipId: string;
  /** Mentorun adı ve soyadı. */
  ad: string;
  /** Ekibe katıldığı gün (joined_on). */
  baslangic: Gun;
  /** Ekipten ayrıldığı gün (left_on); hâlâ ekipteyse null. */
  bitis: Gun | null;
}

export interface KritikGirdisi extends DevamGirdisi {
  katilimcilar: readonly KritikKatilimci[];
  mentorlar: readonly MentorUyeligi[];
  /** Kritik eşik (T-25.1), 0–100 arası tam sayı. */
  esik: number;
}

export type KritikEtiketi = "kritik_devamsizlik" | "kayit_eksik";

export const ETIKET_METINLERI: Record<KritikEtiketi, string> = {
  kritik_devamsizlik: "Kritik Devamsızlık",
  kayit_eksik: "Kayıt eksik",
};

/** Ekibinde bugün mentor olmayan katılımcının mentor sütunu. */
export const MENTOR_YOK = "Mentor atanmamış";

export interface KritikSatiri {
  id: string;
  ad: string;
  ekip: string | null;
  /** Bugün ekipte olan mentorların adları, alfabetik. */
  mentorlar: string[];
  katildigiGun: number;
  devamsizGun: number;
  kayitEksikGun: number;
  oran: number | null;
  oranMetni: string;
  /** Kritik Devamsızlık önce, Kayıt eksik sonra. */
  etiketler: KritikEtiketi[];
}

const siralama = new Intl.Collator("tr", { sensitivity: "base" });

/** Mentorun verilen günde ekipte olup olmadığı (iki uç da dahil). */
export function mentorBugunEkipte(m: MentorUyeligi, bugun: Gun): boolean {
  return m.baslangic <= bugun && (m.bitis === null || m.bitis >= bugun);
}

function ekipMentorlari(
  mentorlar: readonly MentorUyeligi[],
  ekipId: string | null,
  bugun: Gun,
): string[] {
  if (ekipId === null) return [];
  const adlar = new Set(
    mentorlar
      .filter((m) => m.ekipId === ekipId && mentorBugunEkipte(m, bugun))
      .map((m) => m.ad),
  );
  return [...adlar].sort(siralama.compare);
}

/**
 * Listedeki satırlar: Kritik Devamsızlık ya da Kayıt eksik etiketi olan aktif
 * katılımcılar. Kritik olanlar önce, en düşük oran üstte; sonra yalnızca
 * Kayıt eksik olanlar. Eşitlikte ada göre (Türkçe alfabe).
 */
export function kritikDevamsizlar(girdi: KritikGirdisi): KritikSatiri[] {
  return girdi.katilimcilar
    .filter((k) => k.aktif)
    .map((k): KritikSatiri => {
      const devam = bireyselDevam(k.id, girdi);
      const etiketler: KritikEtiketi[] = [];
      if (durumSiniflandir(devam.oran, girdi.esik) === "kritik") {
        etiketler.push("kritik_devamsizlik");
      }
      if (devam.kayitEksik > 0) etiketler.push("kayit_eksik");
      return {
        id: k.id,
        ad: k.ad,
        ekip: k.ekip,
        mentorlar: ekipMentorlari(girdi.mentorlar, k.ekipId, girdi.bugun),
        katildigiGun: devam.katildi,
        devamsizGun: devam.katilmadi,
        kayitEksikGun: devam.kayitEksik,
        oran: devam.oran,
        oranMetni: formatOran(devam.oran),
        etiketler,
      };
    })
    .filter((s) => s.etiketler.length > 0)
    .sort((a, b) => {
      const ak = a.etiketler.includes("kritik_devamsizlik") ? 0 : 1;
      const bk = b.etiketler.includes("kritik_devamsizlik") ? 0 : 1;
      return (
        ak - bk ||
        (ak === 0 ? (a.oran ?? 0) - (b.oran ?? 0) : 0) ||
        siralama.compare(a.ad, b.ad)
      );
    });
}

/** Mentor sütununda gösterilecek metin. */
export function mentorMetni(satir: Pick<KritikSatiri, "mentorlar">): string {
  return satir.mentorlar.length === 0 ? MENTOR_YOK : satir.mentorlar.join(", ");
}
