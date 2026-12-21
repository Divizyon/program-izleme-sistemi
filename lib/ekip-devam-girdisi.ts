import type { EtkinlikDevamGirdisi, Gun } from "@/lib/devam";
import type { KatilimOkumaSonucu, KatilimOzeti } from "@/lib/gunluk-katilim";

// Ekip bazında devam hesabının girdisi (Epic 2). Ekip özeti (T-29.1,
// features/ekip-ozeti) ve Program İlerlemesi (E6-T02) aynı girdiyle
// lib/devam.ts · ekipEtkinlikDevami'ni çağırır; bu yüzden lib/'de.

/**
 * Dijital Günlük okumasını (gunlukKatiliminiOku, T-1.1) devam hesabının
 * girdisine çevirir. Sayılar divizyon-veri'den gelir (`sayilar`); hesap
 * `girdi.sayilar.hesapla(() => …)` içinde çalıştırılır (lib/devam-sayilari.ts). Ekrana yalnızca ekip düzeyinde sonuç gider; kişi düzeyi
 * satırlar burada bırakılır.
 *   - tamam: etkinlikler ve kayıtlar olduğu gibi. Kişi → ekip eşlemesi ayrıca
 *     yapılmaz: görünümde squad_id yok; kayıtlar katılımcı kimliğiyle
 *     ortak.squad_members'tan kurulan ekip üyelerine ekip hesabında eşlenir
 *     (lib/devam.ts · ekipEtkinlikDevami).
 *   - gorunum_yok (görünüm dev'de henüz yok) ve yetkisiz (katılım okuma izni
 *     yok): etkinlik yok sayılır; tablo ekiplerle görünür, oranlar "—".
 *   - hata: null; ekran "Devam verisi okunamadı" der.
 * programEtkinlikleri verilirse yalnızca onlar sayılır: dönem programın
 * tamamıdır (bitişik iterasyon zinciri, lib/program-secimi.ts ·
 * programKapsami, T-1.1); seed iterasyonlarının ve iterasyonsuz etkinlikler
 * sayılmaz.
 */
export function devamGirdisiniKur(
  // Eski ham okuma (KatilimOkumaSonucu) yalnız birim testlerinde.
  katilim: KatilimOzeti | KatilimOkumaSonucu,
  bugun: Gun,
  programEtkinlikleri?: ReadonlySet<string>,
): EtkinlikDevamGirdisi | null {
  switch (katilim.durum) {
    case "tamam": {
      const etkinlikler = programEtkinlikleri
        ? katilim.etkinlikler.filter((e) => programEtkinlikleri.has(e.id))
        : katilim.etkinlikler;
      return "sayilar" in katilim
        ? { etkinlikler, kayitlar: [], bugun, sayilar: katilim.sayilar }
        : { etkinlikler, kayitlar: katilim.kayitlar, bugun };
    }
    case "gorunum_yok":
    case "yetkisiz":
      return { etkinlikler: [], kayitlar: [], bugun };
    case "hata":
      return null;
  }
}

/** Ekip üyeliğinde mentoru gösteren rol. */
export const MENTOR_ROLU = "mentor";

/** ortak.squad_members satırı. */
export interface EkipUyeligi {
  squad_id: number;
  user_id: string;
  member_role: string;
  joined_on: string;
  left_on: string | null;
}

/** Ekibin devam hesabına giren katılımcısı. */
export interface EkipKatilimcisi {
  id: string;
  /** Programa başladığı gün (ortak.squad_members.joined_on). */
  baslangic: Gun;
}

/**
 * Üyelik bugün geçerli mi? Ekipten ayrılmış (left_on bugün ya da önce) üye
 * ekipte sayılmaz.
 */
export function uyelikGecerli(
  uyelik: Pick<EkipUyeligi, "left_on">,
  bugun: Gun,
): boolean {
  return uyelik.left_on === null || uyelik.left_on > bugun;
}

/**
 * Ekiplerin devam hesabına giren katılımcıları (ekip özetinin kuralı):
 * bugün ekipte olan, mentor olmayan üyeler. Aynı katılımcı iki kez gelirse
 * en erken başlangıç tutulur. Anahtar ortak.squads.id.
 */
export function ekipKatilimcilari(
  uyelikler: readonly EkipUyeligi[],
  bugun: Gun,
): Map<number, EkipKatilimcisi[]> {
  const haritalar = new Map<number, Map<string, Gun>>();
  for (const u of uyelikler) {
    if (u.member_role === MENTOR_ROLU || !uyelikGecerli(u, bugun)) continue;
    let harita = haritalar.get(u.squad_id);
    if (!harita) haritalar.set(u.squad_id, (harita = new Map()));
    const onceki = harita.get(u.user_id);
    if (onceki === undefined || u.joined_on < onceki) {
      harita.set(u.user_id, u.joined_on);
    }
  }
  return new Map(
    [...haritalar].map(([ekip, harita]) => [
      ekip,
      [...harita].map(([id, baslangic]) => ({ id, baslangic })),
    ]),
  );
}
