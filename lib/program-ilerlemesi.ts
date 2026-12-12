import {
  ekipEtkinlikDevami,
  formatOran,
  type EtkinlikDevamGirdisi,
  type Gun,
} from "@/lib/devam";
import {
  devamGirdisiniKur,
  ekipKatilimcilari,
  type EkipKatilimcisi,
  type EkipUyeligi,
} from "@/lib/ekip-devam-girdisi";
import type { EkipDurumu } from "@/lib/ekip-durumu";
import {
  aktifSprint,
  ekipSatiri,
  type EkipListesiGirdisi,
  type Sprint,
} from "@/lib/ekip-listesi";
import type { KatilimOkumaSonucu } from "@/lib/gunluk-katilim";
import type { IsSayisi } from "@/lib/is-sayim";
import {
  iterasyondanProgram,
  programEtkinlikleri,
  programKapsami,
} from "@/lib/program-secimi";

// Program İlerlemesi: ekip satırının katılım ve üretim sütunları · E6-T02
// (F6.1 AC-02, AC-03, AC-04).
//
// Her ekip için seçili sprintin katılım oranı (Epic 2) ve üretim durumu
// (Epic 3). Epic 6 yeni hesap yapmaz; Epic 2 ve 3'ün ortak kurallarını ve
// satırlarını kullanır:
//   - Katılım: ekip özetinin (T-29.1) kuralı, lib/devam.ts ·
//     ekipEtkinlikDevami (T-20.0). Ekibin katılımcıları ekip özetiyle aynı
//     (lib/ekip-devam-girdisi.ts · ekipKatilimcilari); etkinlikler seçili
//     sprintin günleriyle (başlangıç ve bitiş dahil) süzülür. Sprint bazlı
//     devam (T-34.1) ve ekip özetinin haftalık oranı da aynı süzgeçle çalışır.
//   - Üretim: ekip listesinin satırı (lib/ekip-listesi.ts · ekipSatiri):
//     planlanan / tamamlanan iş (lib/is-sayim.ts, T-53.0) ve Geride /
//     Planında (lib/ekip-durumu.ts, T-47.1). Durum yalnızca seçili sprint
//     programın aktif sprintiyse hesaplanır; geçmiş ya da gelecek sprintte
//     ekip listesi gibi "—" olur (Geride / Planında bugüne göre hesaplanır).
//
// Kaynak yoksa yalnızca o sütun "Veri yok" olur, diğeri çalışır (AC-04).
// Son güncelleme ve hücre bağlantıları okuma ve ekran işidir
// (lib/program-ilerlemesi-oku.ts; bağlama E6-T01'in ekranı gelince).
//
// Ekran toplu veridir: satırlarda katılımcı adı, kimliği ya da kişi bazlı
// sayı yoktur.

export const VERI_YOK = "Veri yok";

/** Bir sütunun hücresi: kaynak yoksa "Veri yok", varsa değer. */
export type Hucre<T> =
  { durum: "veri_yok"; metin: typeof VERI_YOK } | ({ durum: "var" } & T);

const veriYok = { durum: "veri_yok", metin: VERI_YOK } as const;

/** Program İlerlemesi'ndeki ekip (ortak.squads). */
export interface IlerlemeEkibi {
  /** ortak.squads.id; katılım bu anahtarla eşlenir. */
  id: number;
  /** ortak.squads.app_id; üretim (izleme.tasks.team) bu anahtarla eşlenir. */
  appId: string | null;
  ad: string;
}

export interface KatilimHucresi {
  /** 0–100; sprintte ekibin sayılan etkinliği yoksa null. */
  oran: number | null;
  /** Ekranda: "%80,0" ya da "—". */
  oranMetni: string;
}

export interface UretimHucresi {
  /** Planlanan (toplam), tamamlanan ve bekleyen iş (T-53.0). */
  isSayisi: IsSayisi;
  /** Geride / Planında ve diğerleri (T-48.1); aktif sprint değilse null. */
  ekipDurumu: EkipDurumu | null;
  /** Ekranda: "Geride", "Planında", … ya da "—". */
  durumMetni: string;
}

export interface ProgramIlerlemesiGirdisi {
  ekipler: readonly IlerlemeEkibi[];
  /**
   * Katılım kaynağı: devam girdisi ve ekiplerin katılımcıları (anahtar
   * ortak.squads.id). Dijital Günlük okunamadıysa null.
   */
  katilim: {
    devam: EtkinlikDevamGirdisi;
    katilimcilar: ReadonlyMap<number, readonly EkipKatilimcisi[]>;
  } | null;
  /** Üretim kaynağı: ekip listesinin girdisi. ClickUp verisi okunamadıysa null. */
  uretim: EkipListesiGirdisi | null;
}

export interface ProgramIlerlemesiSatiri {
  ekipId: number;
  ad: string;
  katilim: Hucre<KatilimHucresi>;
  uretim: Hucre<UretimHucresi>;
}

/** Ekibin seçili sprintteki katılım oranı (ekip özetinin kuralı). */
export function sprintKatilimi(
  katilimcilar: readonly EkipKatilimcisi[],
  devam: EtkinlikDevamGirdisi,
  sprint: Pick<Sprint, "baslangic" | "bitis">,
): KatilimHucresi {
  // Ekip özetiyle aynı: aktif/pasif ayrımı yok, her katılımcı aktif sayılır.
  const uyeler = katilimcilar.map((k) => ({ ...k, aktif: true }));
  const { oran } = ekipEtkinlikDevami(uyeler, {
    ...devam,
    etkinlikler: devam.etkinlikler.filter(
      (e) => sprint.baslangic <= e.gun && e.gun <= sprint.bitis,
    ),
  });
  return { oran, oranMetni: formatOran(oran) };
}

/**
 * Ekibin seçili sprintteki üretimi (ekip listesinin satırı). Ekibin
 * uygulaması (app_id) yoksa görevleri eşlenemez: "Veri yok".
 */
export function sprintUretimi(
  uretim: EkipListesiGirdisi,
  ekip: IlerlemeEkibi,
  sprint: Sprint,
): Hucre<UretimHucresi> {
  if (ekip.appId === null) return veriYok;
  const aktif = aktifSprint(uretim, sprint.programId);
  const satir = ekipSatiri(
    uretim,
    { anahtar: ekip.appId, ad: ekip.ad },
    sprint,
    aktif?.id !== sprint.id,
  );
  return {
    durum: "var",
    // Sprint verildiği için iş sayısı her zaman var.
    isSayisi: satir.isSayisi!,
    ekipDurumu: satir.durum,
    durumMetni: satir.durumMetni,
  };
}

const siralama = new Intl.Collator("tr", { sensitivity: "base" });

/** Ekip satırları; ekip adına göre (Türkçe alfabe) sıralı, her ekip bir kez. */
export function programIlerlemesi(
  girdi: ProgramIlerlemesiGirdisi,
  sprint: Sprint,
): ProgramIlerlemesiSatiri[] {
  const tekil = new Map<number, IlerlemeEkibi>();
  for (const e of girdi.ekipler) tekil.set(e.id, e);
  return [...tekil.values()]
    .map((ekip): ProgramIlerlemesiSatiri => ({
      ekipId: ekip.id,
      ad: ekip.ad,
      katilim: girdi.katilim
        ? {
            durum: "var",
            ...sprintKatilimi(
              girdi.katilim.katilimcilar.get(ekip.id) ?? [],
              girdi.katilim.devam,
              sprint,
            ),
          }
        : veriYok,
      uretim: girdi.uretim
        ? sprintUretimi(girdi.uretim, ekip, sprint)
        : veriYok,
    }))
    .sort((a, b) => siralama.compare(a.ad, b.ad));
}

/** ortak.iterations satırı. */
export interface IterasyonSatiri {
  id: number;
  name: string;
  starts_on: string;
  ends_on: string;
}

/**
 * Katılım kaynağı: Dijital Günlük katılım okuması (gunlukKatiliminiOku)
 * tamam değilse null ("Veri yok"). Görünüm yoksa, izin yoksa ya da okuma
 * hata verdiyse sütun "Veri yok" olur; ekip özetinden farkı budur (orada oran
 * "—" görünür), çünkü burada kaynak yokluğu sütun bazında gösterilir (AC-04).
 * Etkinlikler ekip özeti gibi programın tamamıyla (bitişik iterasyon zinciri,
 * programKapsami) sınırlanır; katılımcılar ekip özetinin kuralıyla kurulur.
 */
export function katilimKaynaginiKur(
  katilim: KatilimOkumaSonucu,
  uyelikler: readonly EkipUyeligi[],
  iterasyonlar: readonly IterasyonSatiri[],
  olaylar: readonly { id: number | string; iteration_id: number | null }[],
  bugun: Gun,
): ProgramIlerlemesiGirdisi["katilim"] {
  if (katilim.durum !== "tamam") return null;
  const kapsam = programKapsami(iterasyonlar.map(iterasyondanProgram), bugun);
  const devam = devamGirdisiniKur(
    katilim,
    bugun,
    programEtkinlikleri(kapsam, olaylar),
  );
  if (devam === null) return null;
  return { devam, katilimcilar: ekipKatilimcilari(uyelikler, bugun) };
}

/**
 * Seçilebilecek sprintler: bugünkü programın (bitişik iterasyon zinciri,
 * programKapsami) sprintleri, başlangıca göre sıralı. Program yoksa boş.
 * Varsayılan seçim lib/program-secimi.ts · sprintSec ile (?sprint=, yoksa
 * bugünü kapsayan sprint).
 */
export function programSprintleri(
  iterasyonlar: readonly IterasyonSatiri[],
  sprintler: readonly {
    id: number;
    iteration_id: number;
    name: string;
    starts_on: string;
    ends_on: string;
  }[],
  bugun: Gun,
): Sprint[] {
  const kapsam = programKapsami(iterasyonlar.map(iterasyondanProgram), bugun);
  if (kapsam === null) return [];
  return sprintler
    .filter((s) => kapsam.kimlikler.has(s.iteration_id))
    .map((s) => ({
      id: s.id,
      programId: s.iteration_id,
      ad: s.name,
      baslangic: s.starts_on,
      bitis: s.ends_on,
    }))
    .sort((a, b) => a.baslangic.localeCompare(b.baslangic) || a.id - b.id);
}
