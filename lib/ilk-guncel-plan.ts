// İlk ve güncel plan · T-44.1
//
// US-44: Direktör, sprint başındaki planla bugünkü planı karşılaştırıp hangi
// kartların teslim tarihinin değiştiğini görmek ister.
// Kuralın yazılı hali docs/kurallar/ilk-guncel-plan.md'de.
//
// Özet:
//   - İlk plan tarihi: sprint başı plan kaydındaki teslim tarihi
//     (sprint_start_plan_tasks.first_due_date, T-41.1). Kayıt değişmez.
//   - Güncel plan tarihi: kartın bugünkü bitiş günü (izleme.tasks.due_date).
//   - Değişen: ilk tarih ile güncel tarih farklı (biri boşken diğeri doluysa
//     da değişmiş sayılır).
//   - ClickUp'ta silinen / arşivlenen kart (aktif değil) değişmiş sayılmaz;
//     "Kart ClickUp'ta yok" diye gösterilir.
//   - Yalnızca epic etiketli kartlar, plan ekranındaki gibi epic'e gruplu
//     (lib/plan-epicleri.ts).
//   - Değişikliğin zamanı gösterilmez: ekran görev geçmişini okumaz
//     (9 Aralık 20:29 istenenler; Selçuk, 10 Aralık).
//
// Kapsam değişikliği · T-44.2 (AC-44.2, AC-44.3):
//   - Bugün sprintte olup planda olmayan kart: "Sonradan eklendi"
//     (ilk tarihi yok; teslim tarihi değişen sayılmaz).
//   - Planda olup bugün sprintte olmayan ama ClickUp'ta aktif kart:
//     "Kapsamdan çıkarıldı".
//   - Planda olup ClickUp'ta da olmayan kart: "Kart ClickUp'ta yok" (T-44.1).
//   - Çıkarılıp geri alınan kart bugün sprintte olduğu için planlı sayılır;
//     kartlar kimliğe göre birleştiği için toplamda bir kez geçer.
//   - Çıkarılıp geri alınan kartın iki tarihi (ilk plan ve güncel plan) satırda
//     birlikte görünür. Çıkarılma / geri alınma anı görünmez (görev geçmişi
//     okunmaz, kural 7).
//   - Sonradan eklenip kapanan (CLOSED) kart: "Ek kapsamdan teslim".
//   - Çıkarılan epic ilk planın teslim açığına dahildir: plan karşılama oranı
//     (T-42.2) paydayı sprint başı kaydından alır; kart sprintten çıksa da
//     paydada kalır, kapanmadıkça açık sayılır.
//   - Bugünkü küme verilmezse (null) kapsam karşılaştırılmaz: plandaki her
//     aktif kart planlı sayılır (T-44.1 davranışı).

import { tamamlandiMi } from "./is-sayim";
import { kartinEpigi } from "./plan-epicleri";
import type { SprintBaslangicPlani } from "./sprint-baslangic-plani";

export type Kapsam = "planli" | "sonradan-eklendi" | "kapsamdan-cikarildi";

/** Sprintin bugünkü epic kartı (lib/sprint-kartlari-oku.ts). */
export interface GuncelSprintKarti {
  id: string;
  ad: string;
  ekip: string | null;
  guncelTarih: string | null;
  /** ClickUp durumu; verilmezse kapanış bilinmez. */
  durum?: string | null;
}

export interface IlkGuncelKart {
  id: string;
  ad: string;
  ekip: string | null;
  /** Sprint başındaki teslim günü; yoksa null. */
  ilkTarih: string | null;
  /** Bugünkü teslim günü; kart aktif değilse ya da tarih yoksa null. */
  guncelTarih: string | null;
  /** Kart ClickUp'ta silinmiş / arşivlenmiş (aktif kartlar arasında yok). */
  kartYok: boolean;
  degisti: boolean;
  /** Kartın sprint kapsamına göre yeri (T-44.2). */
  kapsam: Kapsam;
  /** Sonradan eklenip kapanan kart: "Ek kapsamdan teslim" (T-44.2). */
  ekKapsamdanTeslim: boolean;
}

export interface IlkGuncelEpic {
  /** "pi-e2" gibi. */
  anahtar: string;
  kartlar: IlkGuncelKart[];
  kartSayisi: number;
  degisenSayisi: number;
  /** Sprint başladıktan sonra eklenen kart sayısı (T-44.2). */
  eklenenSayisi: number;
  /** Kapsamdan çıkarılan kart sayısı (T-44.2). */
  cikarilanSayisi: number;
  /** Ek kapsamdan teslim edilen kart sayısı (T-44.2). */
  ekTeslimSayisi: number;
  /** Kartların ilk tarihlerinin en geçi; hiçbirinde yoksa null. */
  enGecIlkTarih: string | null;
  /** Kartların güncel tarihlerinin en geçi; hiçbirinde yoksa null. */
  enGecGuncelTarih: string | null;
}

export interface IlkGuncelPlan {
  epicler: IlkGuncelEpic[];
  kartSayisi: number;
  degisenSayisi: number;
  eklenenSayisi: number;
  cikarilanSayisi: number;
  ekTeslimSayisi: number;
}

const tr = (a: string, b: string) => a.localeCompare(b, "tr");

function enGec(a: string | null, b: string | null): string | null {
  if (a === null) return b;
  if (b === null) return a;
  return b > a ? b : a;
}

/**
 * Planı ilk ve güncel tarihlerle epic'lere göre gruplar.
 * @param etiketler plandaki ve bugünkü kartların etiketleri.
 * @param guncelTarihler aktif kartların bugünkü bitiş günü (kart → gün ya da
 *   null). Haritada olmayan plan kartı ClickUp'ta yok sayılır.
 * @param guncelKartlar sprintin bugünkü epic kartları; null ise kapsam
 *   karşılaştırılmaz.
 */
export function ilkGuncelPlan(
  plan: SprintBaslangicPlani,
  etiketler: ReadonlyMap<string, readonly string[]>,
  guncelTarihler: ReadonlyMap<string, string | null>,
  guncelKartlar: readonly GuncelSprintKarti[] | null = null,
): IlkGuncelPlan {
  const bugunSprintte =
    guncelKartlar === null ? null : new Set(guncelKartlar.map((k) => k.id));

  // Kimliğe göre tek satır: aynı kart iki kez sayılmaz.
  const satirlar = new Map<string, IlkGuncelKart>();
  for (const kart of plan.epicler) {
    if (satirlar.has(kart.id)) continue;
    const kartYok = !guncelTarihler.has(kart.id);
    const guncelTarih = kartYok ? null : (guncelTarihler.get(kart.id) ?? null);
    const kapsam: Kapsam =
      kartYok || bugunSprintte === null || bugunSprintte.has(kart.id)
        ? "planli"
        : "kapsamdan-cikarildi";
    satirlar.set(kart.id, {
      id: kart.id,
      ad: kart.ad,
      ekip: kart.ekip,
      ilkTarih: kart.ilkTeslimTarihi,
      guncelTarih,
      kartYok,
      degisti: !kartYok && kart.ilkTeslimTarihi !== guncelTarih,
      kapsam,
      ekKapsamdanTeslim: false,
    });
  }
  for (const kart of guncelKartlar ?? []) {
    if (satirlar.has(kart.id)) continue;
    satirlar.set(kart.id, {
      id: kart.id,
      ad: kart.ad,
      ekip: kart.ekip,
      ilkTarih: null,
      guncelTarih: kart.guncelTarih,
      kartYok: false,
      // İlk tarihi olmadığı için "değişti" değil; kendi etiketi var.
      degisti: false,
      kapsam: "sonradan-eklendi",
      ekKapsamdanTeslim:
        typeof kart.durum === "string" && tamamlandiMi(kart.durum),
    });
  }

  const gruplar = new Map<string, IlkGuncelEpic>();
  for (const satir of satirlar.values()) {
    const ait = kartinEpigi(etiketler.get(satir.id) ?? []);
    if (ait === null) continue;
    const anahtar = `${ait.squad}-e${ait.epic}`;
    const grup = gruplar.get(anahtar) ?? {
      anahtar,
      kartlar: [],
      kartSayisi: 0,
      degisenSayisi: 0,
      eklenenSayisi: 0,
      cikarilanSayisi: 0,
      ekTeslimSayisi: 0,
      enGecIlkTarih: null,
      enGecGuncelTarih: null,
    };
    grup.kartlar.push(satir);
    grup.kartSayisi++;
    if (satir.degisti) grup.degisenSayisi++;
    if (satir.kapsam === "sonradan-eklendi") grup.eklenenSayisi++;
    if (satir.kapsam === "kapsamdan-cikarildi") grup.cikarilanSayisi++;
    if (satir.ekKapsamdanTeslim) grup.ekTeslimSayisi++;
    grup.enGecIlkTarih = enGec(grup.enGecIlkTarih, satir.ilkTarih);
    grup.enGecGuncelTarih = enGec(grup.enGecGuncelTarih, satir.guncelTarih);
    gruplar.set(anahtar, grup);
  }

  const dikkat = (k: IlkGuncelKart) => k.degisti || k.kapsam !== "planli";
  const epicler = [...gruplar.values()];
  for (const g of epicler) {
    // Değişenler ve kapsamı değişenler üstte; sonra ilk tarihe, sonra ada göre.
    g.kartlar.sort(
      (a, b) =>
        Number(dikkat(b)) - Number(dikkat(a)) ||
        (a.ilkTarih ?? "9999").localeCompare(b.ilkTarih ?? "9999") ||
        tr(a.ad, b.ad),
    );
  }
  epicler.sort((a, b) => {
    const [sa, ea] = a.anahtar.split("-e");
    const [sb, eb] = b.anahtar.split("-e");
    return tr(sa, sb) || Number(ea) - Number(eb);
  });
  const topla = (
    alan:
      | "kartSayisi"
      | "degisenSayisi"
      | "eklenenSayisi"
      | "cikarilanSayisi"
      | "ekTeslimSayisi",
  ) => epicler.reduce((t, g) => t + g[alan], 0);
  return {
    epicler,
    kartSayisi: topla("kartSayisi"),
    degisenSayisi: topla("degisenSayisi"),
    eklenenSayisi: topla("eklenenSayisi"),
    cikarilanSayisi: topla("cikarilanSayisi"),
    ekTeslimSayisi: topla("ekTeslimSayisi"),
  };
}
