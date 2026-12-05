// Sprint kapanış kaydı · T-45.1
//
// US-45: Direktör, sprint kapandığında hangi epic'lerin teslim edildiğini,
// hangilerinin açık kaldığını görmek ister; geçmiş sprinti kapanış anındaki
// bilgilerle değerlendirir (AC-45.1).
// Kuralın yazılı hali docs/kurallar/sprint-kapanis-kaydi.md'de.
//
// Özet:
//   Sprint kapanırken, açık işler sonraki sprinte devredilmeden ÖNCE
//   kapanış zamanı, kapsam (sprintteki epic'ler), epic durumları ve hedef
//   tarihler bir kez saklanır. Kayıt sonradan değişmez; ClickUp'taki kart
//   başka sprinte taşınsa da kayıttaki hali eski sprintte ve açık kalır.
//   Geriye dönük oluşturulamaz: ClickUp geçmiş vermez
//   (docs/spike/clickup-gecmis-ve-engel.md), o yüzden ilk sprint
//   kapanmadan hazır olmalı.
//   Kayıt yoksa ekranda "Kapanış verisi bulunmuyor" yazar.
//
// Teslim / açık ayrımı ortak iş sayım kuralından (T-53.0, lib/is-sayim.ts)
// gelir: CLOSED = teslim, diğer bütün durumlar = açık. "Devredildi" bilgisi
// bir sonraki sprintle karşılaştırmayı gerektirir; T-45.2'de eklenir.

import { z } from "zod";

import { tamamlandiMi } from "./is-sayim";

export const KAPANIS_VERISI_YOK_METNI = "Kapanış verisi bulunmuyor";

/** Kapanış anında sprintin kapsamındaki bir epic (ClickUp'tan gelen hali). */
export interface KapanisEpigiGirdisi {
  id: string;
  ad: string;
  /** ClickUp durumu, geldiği gibi; büyük/küçük harf fark etmez. */
  durum: string;
  /** Hedef tarih; yoksa null. Gün ("YYYY-AA-GG") ya da ISO zaman. */
  hedefTarih: string | null;
  /** Silinen epic kapsama girmez. */
  silindi?: boolean;
}

export type EpicKapanisSonucu = "teslim" | "acik";

/** Kayıtta saklanan epic. Saklandıktan sonra değişmez. */
export interface KapanisEpigi {
  id: string;
  ad: string;
  durum: string;
  hedefTarih: string | null;
  sonuc: EpicKapanisSonucu;
}

export interface SprintKapanisKaydi {
  sprintId: string;
  /** Kaydın alındığı an (ISO 8601, UTC). */
  kapanisZamani: string;
  /** Kapanış anındaki kapsam: sprintteki epic'ler, her biri bir kez. */
  epicler: readonly KapanisEpigi[];
}

export interface KapanisKaydiGirdisi {
  sprintId: string;
  /** Sprintin o anki epic'leri; devirden önce okunmuş olmalı. */
  epicler: readonly KapanisEpigiGirdisi[];
  /** Kaydın alındığı an. Testlerde sabit bir an vermek içindir. */
  kapanisZamani?: Date | string | number;
}

const epicSemasi = z.strictObject({
  id: z.string().trim().min(1),
  ad: z.string().trim().min(1),
  durum: z.string().trim().min(1),
  hedefTarih: z.string().trim().min(1).nullable(),
  sonuc: z.enum(["teslim", "acik"]),
});

/**
 * Saklanan kaydın şeması. Veritabanından okunan kayıt ekrana bununla
 * doğrulanarak gelir; şemada olmayan alan hatadır.
 */
export const kapanisKaydiSemasi = z.strictObject({
  sprintId: z.string().trim().min(1),
  kapanisZamani: z.iso.datetime({ offset: true }),
  epicler: z.array(epicSemasi),
});

function zamanaCevir(zaman: Date | string | number): string {
  const tarih = zaman instanceof Date ? zaman : new Date(zaman);
  if (Number.isNaN(tarih.getTime())) {
    throw new RangeError(`Geçersiz kapanış zamanı: ${String(zaman)}`);
  }
  return tarih.toISOString();
}

/**
 * Kapanış kaydını oluşturur. Girdi kopyalanır ve sonuç dondurulur:
 * ClickUp'taki kart sonradan değişse (ör. sonraki sprinte devredilse)
 * de kayıt kapanış anındaki gibi kalır.
 *
 * Kapsam ortak iş sayım kuralındaki gibidir: aynı kimlikli epic birden çok
 * gelirse bir kez, son gelen haliyle alınır; silinen epic alınmaz.
 */
export function kapanisKaydiAl(girdi: KapanisKaydiGirdisi): SprintKapanisKaydi {
  const sprintId = girdi.sprintId.trim();
  if (!sprintId) throw new Error("Sprint kapanış kaydı: sprint kimliği eksik.");

  const tekil = new Map<string, KapanisEpigiGirdisi>();
  for (const epic of girdi.epicler) tekil.set(epic.id, epic);

  const epicler = [...tekil.values()]
    .filter((epic) => !epic.silindi)
    .map((epic): KapanisEpigi => ({
      id: epic.id,
      ad: epic.ad,
      durum: epic.durum,
      hedefTarih: epic.hedefTarih,
      sonuc: tamamlandiMi(epic.durum) ? "teslim" : "acik",
    }));

  const kayit = kapanisKaydiSemasi.parse({
    sprintId,
    kapanisZamani: zamanaCevir(girdi.kapanisZamani ?? new Date()),
    epicler,
  });

  return dondur(kayit);
}

function dondur(kayit: SprintKapanisKaydi): SprintKapanisKaydi {
  for (const epic of kayit.epicler) Object.freeze(epic);
  Object.freeze(kayit.epicler);
  return Object.freeze(kayit);
}

/**
 * Bir sprint için yalnızca bir kapanış kaydı olur ve kayıt üzerine
 * yazılmaz. Aynı sprintin kaydı zaten varsa hata fırlatır.
 */
export function kapanisKaydiEkle(
  mevcut: readonly SprintKapanisKaydi[],
  yeni: SprintKapanisKaydi,
): SprintKapanisKaydi[] {
  if (mevcut.some((kayit) => kayit.sprintId === yeni.sprintId)) {
    throw new Error(
      `Sprint kapanış kaydı: "${yeni.sprintId}" için kayıt zaten var; kayıt değiştirilemez.`,
    );
  }
  return [...mevcut, yeni];
}

export type KapanisGorunumu =
  | { durum: "veri_yok"; metin: string }
  | {
      durum: "var";
      kayit: SprintKapanisKaydi;
      teslimSayisi: number;
      acikSayisi: number;
    };

/**
 * Ekranın kullanacağı görünüm. Kayıt yoksa (null / undefined)
 * "Kapanış verisi bulunmuyor" döner. Kayıt varsa şemayla doğrulanır;
 * uymuyorsa hata fırlatır (bozuk kayıt sessizce gösterilmez).
 */
export function kapanisGorunumu(kayit: unknown): KapanisGorunumu {
  if (kayit === null || kayit === undefined) {
    return { durum: "veri_yok", metin: KAPANIS_VERISI_YOK_METNI };
  }

  const dogrulanmis = dondur(kapanisKaydiSemasi.parse(kayit));
  const teslimSayisi = dogrulanmis.epicler.filter(
    (epic) => epic.sonuc === "teslim",
  ).length;

  return {
    durum: "var",
    kayit: dogrulanmis,
    teslimSayisi,
    acikSayisi: dogrulanmis.epicler.length - teslimSayisi,
  };
}
