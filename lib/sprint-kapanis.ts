// Sprint kapanış kaydı · T-45.1
//
// US-45: Direktör, sprint kapandığında hangi işlerin tamamlandığını,
// hangilerinin beklemede kaldığını kapanış anındaki bilgilerle görmek ister
// (AC-45.1). Kuralın yazılı hali docs/kurallar/sprint-kapanis-kaydi.md'de.
//
// Özet (PO'nun son kapsam kararı):
//   Sprint kapanırken, açık işler sonraki sprinte devredilmeden ÖNCE
//   kapanış zamanı, sprint tarihleri ve sprintteki her görevin kimliği, adı,
//   listesi, ekibi, iki değerli durumu (Tamamlanan / Bekleyen) ve
//   başlangıç / bitiş tarihi bir kez saklanır. Ekranda sprint × ekip bazında
//   Bekleyen / Tamamlanan sayıları gösterilir.
//   Kayıt sonradan değişmez; ClickUp'taki görev başka sprinte taşınsa da
//   kayıttaki hali eski sprintte ve Bekleyen kalır.
//   Geriye dönük oluşturulamaz: ClickUp geçmiş vermez
//   (docs/spike/clickup-gecmis-ve-engel.md), o yüzden ilk sprint
//   kapanmadan hazır olmalı.
//   Kayıt yoksa ekranda "Kapanış verisi bulunmuyor" yazar.
//
// Kapsam ve Tamamlanan / Bekleyen ayrımı ortak iş sayım kuralından
// (T-53.0, lib/is-sayim.ts) gelir: yalnızca US kartları, her biri bir kez;
// CLOSED = Tamamlanan, diğer bütün durumlar = Bekleyen.

import { z } from "zod";

import { tamamlandiMi, type KartTuru } from "./is-sayim";

export const KAPANIS_VERISI_YOK_METNI = "Kapanış verisi bulunmuyor";

export type KapanisDurumu = "tamamlanan" | "bekleyen";

/** Ekranda gösterilen metin. Durum her zaman yazıyla gösterilir. */
export const KAPANIS_DURUM_METINLERI: Record<KapanisDurumu, string> = {
  tamamlanan: "Tamamlanan",
  bekleyen: "Bekleyen",
};

/** Kapanış anında sprintteki bir görev (izleme.tasks'tan gelen hali). */
export interface KapanisGoreviGirdisi {
  /** izleme.tasks.source_record_id */
  id: string;
  /** izleme.tasks.name */
  ad: string;
  /** izleme.tasks.list_id */
  listeId: string;
  /** izleme.tasks.team; yoksa null. */
  ekip: string | null;
  /** izleme.tasks.parent_task_id boşsa "us", doluysa "alt_gorev". */
  tur: KartTuru;
  /** izleme.tasks.status_name; büyük/küçük harf fark etmez. */
  durum: string;
  /** izleme.tasks.start_at; yoksa null. */
  baslangicTarihi: string | null;
  /** izleme.tasks.due_at; yoksa null. */
  bitisTarihi: string | null;
  /** is_active = false ya da archived = true. Silinen görev alınmaz. */
  silindi?: boolean;
}

/** Kayıtta saklanan görev. Saklandıktan sonra değişmez. */
export interface KapanisGorevi {
  id: string;
  ad: string;
  listeId: string;
  ekip: string | null;
  durum: KapanisDurumu;
  baslangicTarihi: string | null;
  bitisTarihi: string | null;
}

/** ortak.sprints satırından gelen sprint bilgisi. */
export interface KapanisSprinti {
  id: string;
  /** ortak.sprints.starts_on ("YYYY-AA-GG") */
  baslangic: string;
  /** ortak.sprints.ends_on ("YYYY-AA-GG") */
  bitis: string;
}

export interface SprintKapanisKaydi {
  sprint: KapanisSprinti;
  /** Kaydın alındığı an (ISO 8601, UTC). */
  kapanisZamani: string;
  /** Kapanış anındaki kapsam: sprintteki US kartları, her biri bir kez. */
  gorevler: readonly KapanisGorevi[];
}

export interface KapanisKaydiGirdisi {
  sprint: KapanisSprinti;
  /** Sprintin o anki görevleri; devirden önce okunmuş olmalı. */
  gorevler: readonly KapanisGoreviGirdisi[];
  /** Kaydın alındığı an. Testlerde sabit bir an vermek içindir. */
  kapanisZamani?: Date | string | number;
}

const tarihAlani = z.string().trim().min(1).nullable();

const gorevSemasi = z.strictObject({
  id: z.string().trim().min(1),
  ad: z.string().trim().min(1),
  listeId: z.string().trim().min(1),
  ekip: z.string().trim().min(1).nullable(),
  durum: z.enum(["tamamlanan", "bekleyen"]),
  baslangicTarihi: tarihAlani,
  bitisTarihi: tarihAlani,
});

const sprintSemasi = z
  .strictObject({
    id: z.string().trim().min(1),
    baslangic: z.iso.date(),
    bitis: z.iso.date(),
  })
  .refine((sprint) => sprint.baslangic <= sprint.bitis, {
    message: "Sprint başlangıcı bitişinden sonra olamaz.",
  });

/**
 * Saklanan kaydın şeması. Veritabanından okunan kayıt ekrana bununla
 * doğrulanarak gelir; şemada olmayan alan hatadır.
 */
export const kapanisKaydiSemasi = z.strictObject({
  sprint: sprintSemasi,
  kapanisZamani: z.iso.datetime({ offset: true }),
  gorevler: z.array(gorevSemasi),
});

function zamanaCevir(zaman: Date | string | number): string {
  const tarih = zaman instanceof Date ? zaman : new Date(zaman);
  if (Number.isNaN(tarih.getTime())) {
    throw new RangeError(`Geçersiz kapanış zamanı: ${String(zaman)}`);
  }
  return tarih.toISOString();
}

/** ClickUp durumunu iki değerli kapanış durumuna çevirir. */
export function kapanisDurumu(durum: string): KapanisDurumu {
  return tamamlandiMi(durum) ? "tamamlanan" : "bekleyen";
}

/**
 * Kapanış kaydını oluşturur. Girdi kopyalanır ve sonuç dondurulur:
 * ClickUp'taki görev sonradan değişse (ör. sonraki sprinte devredilse)
 * de kayıt kapanış anındaki gibi kalır.
 *
 * Kapsam ortak iş sayım kuralındaki gibidir: aynı kimlikli görev birden çok
 * gelirse bir kez, son gelen haliyle alınır; alt görevler ve silinen
 * görevler alınmaz.
 */
export function kapanisKaydiAl(girdi: KapanisKaydiGirdisi): SprintKapanisKaydi {
  const tekil = new Map<string, KapanisGoreviGirdisi>();
  for (const gorev of girdi.gorevler) {
    if (gorev.tur !== "us") continue;
    tekil.set(gorev.id, gorev);
  }

  const gorevler = [...tekil.values()]
    .filter((gorev) => !gorev.silindi)
    .map((gorev): KapanisGorevi => ({
      id: gorev.id,
      ad: gorev.ad,
      listeId: gorev.listeId,
      ekip: gorev.ekip,
      durum: kapanisDurumu(gorev.durum),
      baslangicTarihi: gorev.baslangicTarihi,
      bitisTarihi: gorev.bitisTarihi,
    }));

  const kayit = kapanisKaydiSemasi.parse({
    sprint: { ...girdi.sprint },
    kapanisZamani: zamanaCevir(girdi.kapanisZamani ?? new Date()),
    gorevler,
  });

  return dondur(kayit);
}

function dondur(kayit: SprintKapanisKaydi): SprintKapanisKaydi {
  for (const gorev of kayit.gorevler) Object.freeze(gorev);
  Object.freeze(kayit.gorevler);
  Object.freeze(kayit.sprint);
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
  if (mevcut.some((kayit) => kayit.sprint.id === yeni.sprint.id)) {
    throw new Error(
      `Sprint kapanış kaydı: "${yeni.sprint.id}" için kayıt zaten var; kayıt değiştirilemez.`,
    );
  }
  return [...mevcut, yeni];
}

/** Sprint × ekip bazında sayılar. */
export interface EkipKapanisSayisi {
  /** Ekip; görevin ekibi yoksa null. */
  ekip: string | null;
  tamamlanan: number;
  bekleyen: number;
  toplam: number;
}

/**
 * Kayıttaki görevleri ekibe göre sayar. Ekipler ada göre sıralanır;
 * ekibi olmayan görevler en sonda tek satırda (ekip: null) toplanır.
 */
export function ekipSayilari(
  gorevler: readonly KapanisGorevi[],
): EkipKapanisSayisi[] {
  const sayilar = new Map<string | null, EkipKapanisSayisi>();
  for (const gorev of gorevler) {
    const satir = sayilar.get(gorev.ekip) ?? {
      ekip: gorev.ekip,
      tamamlanan: 0,
      bekleyen: 0,
      toplam: 0,
    };
    satir[gorev.durum]++;
    satir.toplam++;
    sayilar.set(gorev.ekip, satir);
  }

  return [...sayilar.values()].sort((a, b) => {
    if (a.ekip === null) return 1;
    if (b.ekip === null) return -1;
    return a.ekip.localeCompare(b.ekip, "tr");
  });
}

export type KapanisGorunumu =
  | { durum: "veri_yok"; metin: string }
  | {
      durum: "var";
      kayit: SprintKapanisKaydi;
      ekipSayilari: EkipKapanisSayisi[];
      tamamlananSayisi: number;
      bekleyenSayisi: number;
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
  const tamamlananSayisi = dogrulanmis.gorevler.filter(
    (gorev) => gorev.durum === "tamamlanan",
  ).length;

  return {
    durum: "var",
    kayit: dogrulanmis,
    ekipSayilari: ekipSayilari(dogrulanmis.gorevler),
    tamamlananSayisi,
    bekleyenSayisi: dogrulanmis.gorevler.length - tamamlananSayisi,
  };
}

// ── Saklanan kaydın okunması (divizyon-veri: izleme.sprint_closures ve
// izleme.sprint_closure_tasks, T-45.1, divizyon-veri#155) ────────────────

/** izleme.sprint_closures satırı (sprint başına bir kayıt). */
export interface KapanisSatiri {
  sprint_id: number;
  sprint_starts_on: string;
  sprint_ends_on: string;
  /** Kaydın alındığı an (timestamptz). */
  closed_at: string;
}

/** izleme.sprint_closure_tasks satırı (kapanış anındaki bir görev). */
export interface KapanisGorevSatiri {
  sprint_id: number;
  clickup_task_id: string;
  name: string;
  list_id: string;
  team: string | null;
  /** "tamamlanan" ya da "bekleyen" (tablonun check kısıtı). */
  status: string;
  start_at: string | null;
  due_at: string | null;
}

/**
 * İki tablonun satırlarını kayda çevirir. Kayıt satırı yoksa null (ekranda
 * "Kapanış verisi bulunmuyor"). Sonuç kapanisGorunumu() ile doğrulanır;
 * burada şema kontrolü yapılmaz. Başka sprintin görev satırı alınmaz;
 * görevler kimliğe göre sıralanır.
 */
export function kapanisSatirlarindanKayit(
  kapanis: KapanisSatiri | null,
  gorevler: readonly KapanisGorevSatiri[],
): unknown {
  if (kapanis === null) return null;
  const zaman = new Date(kapanis.closed_at);
  return {
    sprint: {
      id: String(kapanis.sprint_id),
      baslangic: kapanis.sprint_starts_on,
      bitis: kapanis.sprint_ends_on,
    },
    kapanisZamani: Number.isNaN(zaman.getTime())
      ? kapanis.closed_at
      : zaman.toISOString(),
    gorevler: gorevler
      .filter((g) => g.sprint_id === kapanis.sprint_id)
      .map((g) => ({
        id: g.clickup_task_id,
        ad: g.name,
        listeId: g.list_id,
        ekip: g.team,
        durum: g.status,
        baslangicTarihi: g.start_at,
        bitisTarihi: g.due_at,
      }))
      .sort((a, b) => a.id.localeCompare(b.id)),
  };
}
