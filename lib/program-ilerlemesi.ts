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
import type { KatilimOkumaSonucu, KatilimOzeti } from "@/lib/gunluk-katilim";
import type { IsSayisi } from "@/lib/is-sayim";
import { FILTRE_PARAMETRELERI } from "@/lib/ortak-filtre";
import {
  iterasyondanProgram,
  programEtkinlikleri,
  programKapsami,
} from "@/lib/program-secimi";
import { EKRANLAR } from "@/lib/yetki";

// Program İlerlemesi: ekip satırının katılım ve üretim sütunları · E6-T02
// (F6.1 AC-02, AC-03, AC-04).
//
// Ekran (E6-T01, features/program-ilerlemesi) sprinti seçer ve aktif ekipleri
// satır yapar; bu dosya her satırın Katılım ve Üretim hücresini ve hücrenin
// açtığı Epic 2 / Epic 3 görünümünün adresini verir.
//
// Epic 6 yeni hesap yapmaz; Epic 2 ve 3'ün ortak kurallarını ve satırlarını
// kullanır:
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
// Son güncelleme okumada (lib/program-ilerlemesi-oku.ts), sütun başına.
//
// Ekran toplu veridir: hücrelerde katılımcı adı, kimliği ya da kişi bazlı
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
  uygulama: string | null;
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

/** Sütunların kaynakları; okunamayan kaynak null ("Veri yok"). */
export interface IlerlemeKaynaklari {
  /**
   * Katılım: devam girdisi ve ekiplerin katılımcıları (anahtar
   * ortak.squads.id). Dijital Günlük okunamadıysa null.
   */
  katilim: {
    devam: EtkinlikDevamGirdisi;
    katilimcilar: ReadonlyMap<number, readonly EkipKatilimcisi[]>;
  } | null;
  /** Üretim: ekip listesinin girdisi. ClickUp verisi okunamadıysa null. */
  uretim: EkipListesiGirdisi | null;
}

export interface EkipSutunlari {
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
  if (ekip.uygulama === null) return veriYok;
  const aktif = aktifSprint(uretim, sprint.programId);
  const satir = ekipSatiri(
    uretim,
    { anahtar: ekip.uygulama, ad: ekip.ad },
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

/** Ekip satırının Katılım ve Üretim hücreleri, seçili sprint için. */
export function ekipSutunlari(
  kaynaklar: IlerlemeKaynaklari,
  ekip: IlerlemeEkibi,
  sprint: Sprint,
): EkipSutunlari {
  return {
    katilim: kaynaklar.katilim
      ? {
          durum: "var",
          ...sprintKatilimi(
            kaynaklar.katilim.katilimcilar.get(ekip.id) ?? [],
            kaynaklar.katilim.devam,
            sprint,
          ),
        }
      : veriYok,
    uretim: kaynaklar.uretim
      ? sprintUretimi(kaynaklar.uretim, ekip, sprint)
      : veriYok,
  };
}

/**
 * Katılım hücresinin açtığı Epic 2 görünümü: katılımcı devam listesi, aynı
 * ekip seçili ve tarih aralığı sprintin günleri. Katılım ekranlarında sprint
 * parametresi yok; sprint tarih aralığıyla verilir. Ekip ortak filtrede adıyla
 * seçilir (lib/ortak-filtre.ts).
 */
export function katilimBaglantisi(
  ekip: Pick<IlerlemeEkibi, "ad">,
  sprint: Pick<Sprint, "baslangic" | "bitis">,
): string {
  const P = FILTRE_PARAMETRELERI;
  const sorgu = new URLSearchParams({
    [P.ekip]: ekip.ad,
    [P.baslangic]: sprint.baslangic,
    [P.bitis]: sprint.bitis,
  });
  return `${EKRANLAR.katilimci_listesi.adres}?${sorgu}`;
}

/**
 * Üretim hücresinin açtığı Epic 3 görünümü: ekip listesi, aynı program,
 * sprint ve ekip seçili (?program=, ?sprint=, ortak filtrenin ?ekip=).
 */
export function uretimBaglantisi(
  ekip: Pick<IlerlemeEkibi, "ad">,
  sprint: Pick<Sprint, "id" | "programId">,
): string {
  const sorgu = new URLSearchParams({
    program: String(sprint.programId),
    sprint: String(sprint.id),
    [FILTRE_PARAMETRELERI.ekip]: ekip.ad,
  });
  return `${EKRANLAR.ekip_listesi.adres}?${sorgu}`;
}

/**
 * Ekip satırının açtığı ekip detayı (E6-T04): ekibin üyeleri ve seçili
 * sprintin 360 puanları. Sprint adreste taşınır.
 */
export function ekipDetayiBaglantisi(
  ekip: Pick<IlerlemeEkibi, "id">,
  sprint: Pick<Sprint, "id">,
): string {
  const adres = EKRANLAR.ekip_360_detayi.adres.replace("[id]", String(ekip.id));
  return `${adres}?${new URLSearchParams({ sprint: String(sprint.id) })}`;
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
  // Eski ham okuma (KatilimOkumaSonucu) yalnız birim testlerinde.
  katilim: KatilimOzeti | KatilimOkumaSonucu,
  uyelikler: readonly EkipUyeligi[],
  iterasyonlar: readonly IterasyonSatiri[],
  olaylar: readonly { id: number | string; iteration_id: number | null }[],
  bugun: Gun,
): IlerlemeKaynaklari["katilim"] {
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
