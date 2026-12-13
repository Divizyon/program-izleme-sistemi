import { z } from "zod";

import type { Gun } from "@/lib/devam";
import { kimlik } from "@/lib/dogrulama";
import type { GunlukTalep } from "@/lib/gunluk-talep";
import type { TalepYanitBilgisi } from "@/lib/gunluk-talep-yanit";

// Talebin ekip ve sprintle eşlenmesi · E6-T07 (F6.3 AC-01, AC-03)
//
// Girdi üç okumadan gelir:
//   - T-18.6 (lib/gunluk-talep.ts): talep kimliği, tür, açılma zamanı ve
//     günü, dönem. Geri alınan ve program dışındaki talep zaten yoktur.
//   - T-18.7 (lib/gunluk-talep-yanit.ts): ilk yanıt zamanı ve güncel durum.
//   - Talep sahibinin kimliği (pizle_gunluk_talep_v1.user_id) ve ekip
//     üyelikleri (ortak.squad_members, "uye" rolü): yalnızca ekibi bulmak
//     için, sunucuda.
//
// Kurallar:
//   - Ekip: talebin açıldığı gün (Türkiye günü) talep sahibinin "uye"
//     üyeliği olduğu ekip. Üyelik giriş günü dahil, çıkış günü hariç
//     (giris <= gün < cikis). Mentor ya da o gün hiçbir ekipte "uye" olmayan
//     kişinin talebinde ekip boştur (null); bu talepler ekip tablosuna girmez.
//   - Sprint: açılma gününün düştüğü ortak sprint (ortak.sprints,
//     starts_on <= gün <= ends_on); hiçbirine düşmüyorsa null.
//
// Kart "ekip görünümde hazır gelir" diyor; görünümde (dv#214) ekip alanı yok,
// yalnızca talep sahibinin kimliği var. Ekip bu yüzden üyelikten bulunur.
// Kişi kimliği bu modülün çıktısına girmez: çıktıda yalnızca ekip ve sprint
// kimliği vardır.

/** Talep sahibinin bir ekip üyeliği ("uye" rolü). */
export interface TalepUyeligi {
  ekipId: number;
  kisiId: string;
  /** joined_on: o gün dahil. */
  giris: Gun;
  /** left_on: o gün ve sonrası değil; hâlâ ekipteyse null. */
  cikis: Gun | null;
}

export interface TalepSprinti {
  id: number;
  baslangic: Gun;
  bitis: Gun;
}

export interface EslesmisTalep {
  talepId: string;
  tur: string;
  turGrubu: GunlukTalep["turGrubu"];
  /** Açılma anı (ISO, görünümden geldiği gibi). */
  acilisZamani: string;
  /** Açılma günü, Türkiye saati. */
  acilisGunu: Gun;
  /** Açılma gününün dönemi (ortak.iterations.id). */
  donemId: number;
  /** Talebin açıldığı gündeki ekip (ortak.squads.id); yoksa null. */
  ekipId: number | null;
  /** Açılma gününün sprinti (ortak.sprints.id); yoksa null. */
  sprintId: number | null;
  /** İlk yanıt anı (ISO); yanıt yoksa null. */
  ilkYanitZamani: string | null;
  /** Güncel durum kodu (open, claimed, answered, closed). */
  durum: string;
}

/** Kişinin verilen gündeki ekibi; o gün "uye" üyeliği yoksa null. */
export function gundekiEkip(
  kisiId: string,
  gun: Gun,
  uyelikler: readonly TalepUyeligi[],
): number | null {
  const o = uyelikler
    .filter(
      (u) =>
        u.kisiId === kisiId &&
        u.giris <= gun &&
        (u.cikis === null || gun < u.cikis),
    )
    // Aynı gün iki üyelik olmamalı; olursa en son katıldığı ekip.
    .sort((a, b) => b.giris.localeCompare(a.giris) || a.ekipId - b.ekipId);
  return o[0]?.ekipId ?? null;
}

/** Günün düştüğü sprint; hiçbirine düşmüyorsa null. */
export function gundekiSprint(
  gun: Gun,
  sprintler: readonly TalepSprinti[],
): number | null {
  return (
    sprintler.find((s) => s.baslangic <= gun && gun <= s.bitis)?.id ?? null
  );
}

/**
 * Talepleri yanıt bilgisi, ekip ve sprintle birleştirir. Yanıt bilgisi
 * olmayan talep (iki okuma arasında eklenen) listeye girmez ve
 * `yanitiOlmayan` ile sayılır; bir sonraki okumada gelir.
 */
export function talepleriEsle(girdi: {
  talepler: readonly GunlukTalep[];
  yanitlar: readonly TalepYanitBilgisi[];
  /** talepId → talep sahibinin kimliği. */
  sahipler: ReadonlyMap<string, string>;
  uyelikler: readonly TalepUyeligi[];
  sprintler: readonly TalepSprinti[];
}): { talepler: EslesmisTalep[]; yanitiOlmayan: number } {
  const yanitlar = new Map(girdi.yanitlar.map((y) => [y.talepId, y]));
  const sonuc: EslesmisTalep[] = [];
  let yanitiOlmayan = 0;
  for (const t of girdi.talepler) {
    const y = yanitlar.get(t.talepId);
    if (!y) {
      yanitiOlmayan++;
      continue;
    }
    const sahip = girdi.sahipler.get(t.talepId);
    sonuc.push({
      talepId: t.talepId,
      tur: t.tur,
      turGrubu: t.turGrubu,
      acilisZamani: t.acilisZamani,
      acilisGunu: t.acilisGunu,
      donemId: t.donemId,
      ekipId:
        sahip === undefined
          ? null
          : gundekiEkip(sahip, t.acilisGunu, girdi.uyelikler),
      sprintId: gundekiSprint(t.acilisGunu, girdi.sprintler),
      ilkYanitZamani: y.ilkYanitZamani,
      durum: y.durum,
    });
  }
  return { talepler: sonuc, yanitiOlmayan };
}

// ── Okuma ────────────────────────────────────────────────────────────────

/** pizle_gunluk_talep_v1'den yalnızca talep ve sahibi. */
export const TALEP_SAHIBI_SUTUNLARI = "request_id, user_id";

const sahipSatiriSemasi = z.object({
  request_id: kimlik(),
  user_id: kimlik(),
});

/** Geçersiz satır atlanır; o talebin ekibi boş kalır. */
export function sahipleriDerle(
  satirlar: readonly unknown[],
): Map<string, string> {
  const sonuc = new Map<string, string>();
  for (const s of satirlar) {
    const o = sahipSatiriSemasi.safeParse(s);
    if (o.success) sonuc.set(o.data.request_id, o.data.user_id);
  }
  return sonuc;
}

export interface TalepEslesmeBagimliliklari {
  /** T-18.6 okuması (izin, görünüm, import_log onun içinde). */
  talepler: () => Promise<
    { durum: "tamam"; talepler: GunlukTalep[] } | { durum: string }
  >;
  /** T-18.7 okuması. */
  yanitlar: () => Promise<
    { durum: "tamam"; talepler: TalepYanitBilgisi[] } | { durum: string }
  >;
  /** Talep sahipleri; görünüm yoksa null. */
  sahipler: () => Promise<readonly unknown[] | null>;
  uyelikler: () => Promise<TalepUyeligi[]>;
  sprintler: () => Promise<TalepSprinti[]>;
}

export type TalepEslesmeSonucu =
  | { durum: "tamam"; talepler: EslesmisTalep[]; yanitiOlmayan: number }
  /** İzin yok, görünüm yok ya da okuma başarısız. */
  | { durum: "veri_yok" };

/**
 * Talepleri okuyup ekip ve sprintle eşler. İki okumadan biri "tamam"
 * değilse (izin yok, görünüm yok, hata) sahip ve üyelik okunmaz.
 */
export async function talepEslesmesiniOku(
  b: TalepEslesmeBagimliliklari,
): Promise<TalepEslesmeSonucu> {
  const [talepler, yanitlar] = await Promise.all([b.talepler(), b.yanitlar()]);
  if (talepler.durum !== "tamam" || yanitlar.durum !== "tamam") {
    return { durum: "veri_yok" };
  }
  try {
    const [sahipHam, uyelikler, sprintler] = await Promise.all([
      b.sahipler(),
      b.uyelikler(),
      b.sprintler(),
    ]);
    if (sahipHam === null) return { durum: "veri_yok" };
    const sonuc = talepleriEsle({
      talepler: (talepler as { talepler: GunlukTalep[] }).talepler,
      yanitlar: (yanitlar as { talepler: TalepYanitBilgisi[] }).talepler,
      sahipler: sahipleriDerle(sahipHam),
      uyelikler,
      sprintler,
    });
    return { durum: "tamam", ...sonuc };
  } catch (hata) {
    const kod =
      typeof hata === "object" && hata !== null && "code" in hata
        ? String((hata as { code: unknown }).code)
        : null;
    const mesaj = hata instanceof Error ? hata.message : String(hata);
    console.error("[talep-ekip-sprint] okuma hatası", { kod, mesaj });
    return { durum: "veri_yok" };
  }
}
