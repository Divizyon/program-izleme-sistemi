import {
  bireyselEtkinlikDevami,
  formatOran,
  gunEkle,
  haftaAraligi,
  type DevamSonucu,
  type EtkinlikDevamGirdisi,
  type Gun,
} from "@/lib/devam";
import { durumSiniflandir } from "@/lib/durum";

// Kritik devamsız katılımcılar · T-27.1 (US-27)
//
// Bireysel devam oranı kritik eşiğin altında kalan katılımcılar "Kritik
// Devamsızlık" etiketiyle, bağlı oldukları mentorlarla birlikte listelenir.
// Oranlar ortak devam kuralının etkinlik bazındaki hesabından (lib/devam.ts ·
// bireyselEtkinlikDevami, T-20.0), Kritik kararı ortak durum kuralından
// (lib/durum.ts, T-26.0) gelir; burada ayrıca hesaplanmaz.
//
//   - İki oran gösterilir: dönem toplamı (programa başladığı günden bugüne) ve
//     son 4 hafta (son biten dört Pazartesi–Pazar haftası; devam eden hafta
//     girmez, T-31.1'deki "son biten hafta" kararıyla aynı).
//   - Her iki oranda da yalnızca katılımcının programa başladığı günden
//     (ortak.squad_members.joined_on) sonraki, gerçekleşmiş etkinlikler
//     sayılır; sonradan başlayan önceki etkinlikler yüzünden Kritik'e düşmez.
//   - Kritik kararı dönem toplamına göre (kritikMi; Tech Lead'e soruldu).
//   - Kayıt eksik etkinlik paydaya girmez; katılımcı bu yüzden Kritik'e düşmez.
//     Kayıt eksik etkinliği olan katılımcı ayrı "Kayıt eksik" etiketiyle görünür.
//   - Oranı olmayan (bütün etkinlikleri Kayıt eksik) katılımcı Kritik sayılmaz.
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
  /** Programa başladığı gün (ortak.squad_members.joined_on). */
  baslangic: Gun;
  /** Pasif katılımcı listede ve hesaplarda yer almaz. */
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

export interface KritikGirdisi extends EtkinlikDevamGirdisi {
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
  /** Dönem toplamı: programa başladığı günden bugüne. */
  donem: OranOzeti;
  /** Son biten dört hafta (Pazartesi–Pazar). */
  son4Hafta: OranOzeti;
  /** Kritik Devamsızlık önce, Kayıt eksik sonra. */
  etiketler: KritikEtiketi[];
}

/** Bir dönemin sayıları ve ekranda gösterilen oranı. */
export interface OranOzeti {
  katildigiEtkinlik: number;
  devamsizEtkinlik: number;
  kayitEksikEtkinlik: number;
  /** 0–100; sayılan etkinlik yoksa null. */
  oran: number | null;
  /** "%77,8" ya da "—". */
  oranMetni: string;
}

function ozet(d: DevamSonucu): OranOzeti {
  return {
    katildigiEtkinlik: d.katildi,
    devamsizEtkinlik: d.katilmadi,
    kayitEksikEtkinlik: d.kayitEksik,
    oran: d.oran,
    oranMetni: formatOran(d.oran),
  };
}

/**
 * Son biten dört hafta: bugünün haftasından önceki dört Pazartesi–Pazar
 * haftası. Devam eden hafta girmez.
 */
export function son4HaftaAraligi(bugun: Gun): { baslangic: Gun; bitis: Gun } {
  const buHafta = haftaAraligi(bugun).baslangic;
  return { baslangic: gunEkle(buHafta, -28), bitis: gunEkle(buHafta, -1) };
}

/**
 * Kritik Devamsızlık kararı. Şimdilik dönem toplamına göre; son 4 hafta mı,
 * ikisinden biri mi olacağı Tech Lead'e soruldu (8 Aralık). Karar yalnızca
 * burada değişir.
 */
export function kritikMi(
  donem: OranOzeti,
  _son4Hafta: OranOzeti,
  esik: number,
): boolean {
  return durumSiniflandir(donem.oran, esik) === "kritik";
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
 * katılımcılar. Kritik olanlar önce, en düşük dönem oranı üstte; sonra yalnızca
 * Kayıt eksik olanlar. Eşitlikte ada göre (Türkçe alfabe).
 */
export function kritikDevamsizlar(girdi: KritikGirdisi): KritikSatiri[] {
  const aralik = son4HaftaAraligi(girdi.bugun);
  return girdi.katilimcilar
    .filter((k) => k.aktif)
    .map((k): KritikSatiri => {
      const donem = ozet(bireyselEtkinlikDevami(k.id, k.baslangic, girdi));
      const son4 = ozet(
        bireyselEtkinlikDevami(k.id, k.baslangic, {
          ...girdi,
          etkinlikler: girdi.etkinlikler.filter(
            (e) => aralik.baslangic <= e.gun && e.gun <= aralik.bitis,
          ),
        }),
      );
      const etiketler: KritikEtiketi[] = [];
      if (kritikMi(donem, son4, girdi.esik)) {
        etiketler.push("kritik_devamsizlik");
      }
      if (donem.kayitEksikEtkinlik > 0) etiketler.push("kayit_eksik");
      return {
        id: k.id,
        ad: k.ad,
        ekip: k.ekip,
        mentorlar: ekipMentorlari(girdi.mentorlar, k.ekipId, girdi.bugun),
        donem,
        son4Hafta: son4,
        etiketler,
      };
    })
    .filter((s) => s.etiketler.length > 0)
    .sort((a, b) => {
      const ak = a.etiketler.includes("kritik_devamsizlik") ? 0 : 1;
      const bk = b.etiketler.includes("kritik_devamsizlik") ? 0 : 1;
      return (
        ak - bk ||
        (ak === 0 ? (a.donem.oran ?? 0) - (b.donem.oran ?? 0) : 0) ||
        siralama.compare(a.ad, b.ad)
      );
    });
}

/** Mentor sütununda gösterilecek metin. */
export function mentorMetni(satir: Pick<KritikSatiri, "mentorlar">): string {
  return satir.mentorlar.length === 0 ? MENTOR_YOK : satir.mentorlar.join(", ");
}
