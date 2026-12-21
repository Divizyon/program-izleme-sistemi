import {
  ekipEtkinlikDevami,
  formatOran,
  istanbulGunu,
  oranHesapla,
  type EtkinlikDevamGirdisi,
  type Gun,
} from "@/lib/devam";
import { ekipKatilimcilari, type EkipUyeligi } from "@/lib/ekip-devam-girdisi";
import { ekipDurumu } from "@/lib/ekip-durumu";
import {
  ekipListesi,
  type EkipListesiGirdisi,
  type Sprint,
} from "@/lib/ekip-listesi";
import { programKapsami, type Program } from "@/lib/program-secimi";
import {
  sprintDevamNotu,
  VERI_YOK,
  type DevamNotu,
} from "@/lib/rapor-kurallari";
import type { SprintOzetiBolumu } from "@/lib/rapor-dosyasi";
import { formatGun } from "@/lib/tarih";
import type { OkunanUyari } from "@/lib/uyari-kayit";

// Sprint özeti (E9-T04 · US-9.2.1, US-9.2.2). Saf: ekran ve rapor dosyası bu
// sonuçtan çizilir. Kişi adı ya da kişi düzeyi sonuç yok.
//
//   - İş sayıları Üretim görünümünün (ekip listesi, Epic 3) hesabıyla:
//     lib/ekip-listesi.ts · ekipListesi, tek sprint seçimi. CLOSED tamamlanan,
//     REJECTED dahil geri kalanı bekleyen (lib/is-sayim.ts). Program toplamı
//     ekip satırlarının toplamı.
//   - Geride kalan ekip: Epic 3'ün kuralı (lib/ekip-durumu.ts, T-48.1) o
//     sprintin kartlarına; süren sprintte bugüne, biten sprintte sprintin son
//     gününe göre.
//   - Plan değişikliği: ilk ve güncel plan (T-44.2) sayıları; plan kaydı
//     yoksa "Veri yok".
//   - Uyarılar (E7): sprint tarihleri içinde ilk görülen uyarılar.
//   - Devam oranı: Katılım ekranının hesabı (ekip özeti, E2: ekipKatilimcilari
//     + ekipEtkinlikDevami), yalnızca sprint tarihleri içindeki etkinliklerle;
//     program geneli = Katıldı toplamı / payda toplamı.

export const SPRINT_SECIN = "Özeti görmek için bir sprint seçin.";
export const SPRINT_BASLAMADI = "Sprint henüz başlamadı";
export const SPRINTTE_IS_YOK = "Bu sprintte iş yok";
export const GERIDE_EKIP_YOK = "Geride kalan ekip yok";
export const SPRINTTE_UYARI_YOK = "Bu sprintte uyarı yok";

export interface SprintSecenegi {
  deger: string;
  /** "Sprint 4 · 7 Aralık 2026 – 20 Aralık 2026" */
  etiket: string;
}

export function sprintAraligiMetni(s: Pick<Sprint, "baslangic" | "bitis">) {
  return `${formatGun(s.baslangic)} – ${formatGun(s.bitis)}`;
}

/** Bütün sprintler, en yeni (başlangıcı en geç) üstte. */
export function sprintSecenekleri(
  sprintler: readonly Sprint[],
): SprintSecenegi[] {
  return [...sprintler]
    .sort(
      (a, b) =>
        b.baslangic.localeCompare(a.baslangic) ||
        b.bitis.localeCompare(a.bitis) ||
        b.id - a.id,
    )
    .map((s) => ({
      deger: String(s.id),
      etiket: `${s.ad} · ${sprintAraligiMetni(s)}`,
    }));
}

/** Adresteki ?sprint= listedeki bir sprintse o; değilse null (seçilmedi). */
export function seciliSprint(
  parametre: string | string[] | undefined,
  sprintler: readonly Sprint[],
): Sprint | null {
  if (typeof parametre !== "string" || !/^[1-9]\d*$/.test(parametre))
    return null;
  return sprintler.find((s) => s.id === Number(parametre)) ?? null;
}

/**
 * Sprint raporunun sprintleri: bugünkü programın dönemlerindeki (programKapsami,
 * T-1.1) başlamış sprintler, en yenisi önce. Demo/Seed dönemlerinin sprintleri
 * girmez; program yoksa liste boş.
 */
export function raporSprintleri(
  sprintler: readonly Sprint[],
  programlar: readonly Program[],
  bugun: Gun,
): Sprint[] {
  const kapsam = programKapsami(programlar, bugun);
  if (kapsam === null) return [];
  return sprintler
    .filter((s) => kapsam.kimlikler.has(s.programId) && s.baslangic <= bugun)
    .sort((a, b) => b.baslangic.localeCompare(a.baslangic) || b.id - a.id);
}

export interface UyariSayilari {
  toplam: number;
  kararAlindi: number;
  kararAlinmadi: number;
}

/** Sprint tarihleri içinde (Türkiye günü) ilk görülen uyarılar. */
export function sprintUyarilari(
  uyarilar: readonly OkunanUyari[],
  sprint: Pick<Sprint, "baslangic" | "bitis">,
): UyariSayilari {
  const icinde = uyarilar.filter((u) => {
    const gun = istanbulGunu(new Date(u.ilkGorulme));
    return gun >= sprint.baslangic && gun <= sprint.bitis;
  });
  const kararAlindi = icinde.filter((u) => u.kararDurumu === "decided").length;
  return {
    toplam: icinde.length,
    kararAlindi,
    kararAlinmadi: icinde.length - kararAlindi,
  };
}

/**
 * Sprint tarihleri içindeki etkinliklerle ekip ekip ve program geneli devam
 * oranı (E2 kuralı, Katılım ekranıyla aynı girdi). Ekip anahtarı squad
 * kimliğidir (ortak.squads.id). Sayılan etkinlik yoksa oran null.
 */
export function sprintEkipDevamlari(
  uyelikler: readonly EkipUyeligi[],
  devam: EtkinlikDevamGirdisi,
  sprint: Pick<Sprint, "baslangic" | "bitis">,
): { program: number | null; ekipler: Map<number, number | null> } {
  const sprintteki: EtkinlikDevamGirdisi = {
    ...devam,
    etkinlikler: devam.etkinlikler.filter(
      (e) => sprint.baslangic <= e.gun && e.gun <= sprint.bitis,
    ),
  };
  let katildi = 0;
  let payda = 0;
  const ekipler = new Map<number, number | null>();
  for (const [ekip, uyeler] of ekipKatilimcilari(uyelikler, devam.bugun)) {
    const sonuc = ekipEtkinlikDevami(
      uyeler.map((u) => ({ ...u, aktif: true })),
      sprintteki,
    );
    ekipler.set(ekip, oranHesapla(sonuc.katildi, sonuc.payda));
    katildi += sonuc.katildi;
    payda += sonuc.payda;
  }
  return { program: oranHesapla(katildi, payda), ekipler };
}

/**
 * Sprint tarihleri içindeki etkinliklerle program geneli devam oranı (E2
 * kuralı, Katılım ekranıyla aynı girdi). Sayılan etkinlik yoksa null.
 */
export function sprintDevamOrani(
  uyelikler: readonly EkipUyeligi[],
  devam: EtkinlikDevamGirdisi,
  sprint: Pick<Sprint, "baslangic" | "bitis">,
): number | null {
  return sprintEkipDevamlari(uyelikler, devam, sprint).program;
}

export interface EkipIsSatiri {
  ad: string;
  planlanan: number;
  tamamlanan: number;
  bekleyen: number;
}

export type SprintOzeti =
  | { tur: "secilmedi" }
  | { tur: "baslamadi"; sprint: Sprint }
  | {
      tur: "ozet";
      sprint: Sprint;
      /** Süren sprintte "Sprint devam ediyor" ve verinin tarihi. */
      devam: DevamNotu | null;
      planlanan: number;
      tamamlanan: number;
      bekleyen: number;
      /** Tamamlanan ÷ planlanan; planlanan yoksa null (gösterilmez). */
      planUyumu: number | null;
      gerideEkipler: string[];
      /** Okunamadıysa ya da sayılan etkinlik yoksa null ("Veri yok"). */
      devamOrani: number | null;
      /** Plan kaydı yoksa null ("Veri yok"). */
      planDegisikligi: { eklenen: number; cikarilan: number } | null;
      /** Uyarı izni ya da okuması yoksa null ("Veri yok"). */
      uyarilar: UyariSayilari | null;
      ekipler: EkipIsSatiri[];
    };

export interface SprintOzetiGirdisi {
  sprint: Sprint | null;
  /** Ekip listesinin verisi (Üretim görünümü); okunamadıysa null. */
  uretim: EkipListesiGirdisi | null;
  planDegisikligi: { eklenen: number; cikarilan: number } | null;
  uyarilar: readonly OkunanUyari[] | null;
  devamOrani: number | null;
  simdi: Date;
  veriTarihi: Date | null;
}

/** Sprintin son anı (Türkiye saati, +03:00). */
function sprintSonu(bitis: Gun): Date {
  return new Date(`${bitis}T23:59:59+03:00`);
}

export function sprintOzeti(g: SprintOzetiGirdisi): SprintOzeti {
  const { sprint } = g;
  if (sprint === null) return { tur: "secilmedi" };
  if (sprint.baslangic > istanbulGunu(g.simdi))
    return { tur: "baslamadi", sprint };

  const satirlar = g.uretim
    ? ekipListesi(g.uretim, sprint.programId, { tur: "sprint", sprint })
    : [];
  const ekipler = satirlar.map((s) => ({
    ad: s.ad,
    planlanan: s.isSayisi?.toplam ?? 0,
    tamamlanan: s.isSayisi?.tamamlanan ?? 0,
    bekleyen: s.isSayisi?.bekleyen ?? 0,
  }));
  const topla = (alan: "planlanan" | "tamamlanan" | "bekleyen") =>
    ekipler.reduce((t, e) => t + e[alan], 0);

  const an = new Date(
    Math.min(g.simdi.getTime(), sprintSonu(sprint.bitis).getTime()),
  );
  const gerideEkipler = satirlar
    .filter(
      (s) =>
        ekipDurumu(
          {
            aktifSprintVar: true,
            kartlar: (g.uretim?.kartlar ?? []).filter(
              (k) => k.ekip === s.anahtar && k.sprintId === sprint.id,
            ),
          },
          an,
        ).durum === "geride",
    )
    .map((s) => s.ad);

  const planlanan = topla("planlanan");
  const tamamlanan = topla("tamamlanan");
  return {
    tur: "ozet",
    sprint,
    devam: sprintDevamNotu(sprint, g.simdi, g.veriTarihi),
    planlanan,
    tamamlanan,
    bekleyen: topla("bekleyen"),
    planUyumu: planlanan === 0 ? null : oranHesapla(tamamlanan, planlanan),
    gerideEkipler,
    devamOrani: g.devamOrani,
    planDegisikligi: g.planDegisikligi,
    uyarilar: g.uyarilar ? sprintUyarilari(g.uyarilar, sprint) : null,
    ekipler,
  };
}

/** Ekrandaki ve rapor dosyasındaki bölümler; ikisi aynı metni gösterir. */
export function sprintOzetiBolumleri(
  o: Extract<SprintOzeti, { tur: "ozet" }>,
): SprintOzetiBolumu[] {
  const sayi = (n: number) => String(n);
  const isler: [string, string][] =
    o.planlanan === 0
      ? [["İşler", SPRINTTE_IS_YOK]]
      : [
          ["Planlanan iş", sayi(o.planlanan)],
          ["Tamamlanan iş", sayi(o.tamamlanan)],
          ["Bekleyen iş", sayi(o.bekleyen)],
        ];
  if (o.planUyumu !== null) isler.push(["Plan uyumu", formatOran(o.planUyumu)]);
  return [
    { baslik: "İşler", satirlar: isler },
    {
      baslik: "Plan değişikliği",
      satirlar: o.planDegisikligi
        ? [
            ["Plana eklenen iş", sayi(o.planDegisikligi.eklenen)],
            ["Plandan çıkarılan iş", sayi(o.planDegisikligi.cikarilan)],
          ]
        : [["Plan değişikliği", VERI_YOK]],
    },
    {
      baslik: "Geride kalan ekipler",
      satirlar:
        o.gerideEkipler.length === 0
          ? [["Geride kalan ekipler", GERIDE_EKIP_YOK]]
          : o.gerideEkipler.map((ad) => ["Geride kalan ekip", ad]),
    },
    {
      baslik: "Devam",
      satirlar: [
        [
          "Devam oranı",
          o.devamOrani === null ? VERI_YOK : formatOran(o.devamOrani),
        ],
      ],
    },
    {
      baslik: "Uyarılar",
      satirlar:
        o.uyarilar === null
          ? [["Uyarılar", VERI_YOK]]
          : o.uyarilar.toplam === 0
            ? [["Uyarılar", SPRINTTE_UYARI_YOK]]
            : [
                ["Uyarı", sayi(o.uyarilar.toplam)],
                ["Karar alındı", sayi(o.uyarilar.kararAlindi)],
                ["Karar alınmadı", sayi(o.uyarilar.kararAlinmadi)],
              ],
    },
  ];
}

/**
 * Sprint özetinin rapor dosyası içeriği (E9-T04 → E9-T05). Ekranın gösterdiği
 * bölümler ve ekip satırlarıyla aynı; sunucu (icerik.ts) kurar, istemci yalnız
 * sprinti seçer (E9-T06 ön şartı).
 */
export function sprintRaporIcerigi(o: Extract<SprintOzeti, { tur: "ozet" }>) {
  return {
    tur: "sprint" as const,
    sprint: {
      ad: o.sprint.ad,
      baslangic: o.sprint.baslangic,
      bitis: o.sprint.bitis,
    },
    bolumler: sprintOzetiBolumleri(o).map((b) => ({
      baslik: b.baslik,
      satirlar: b.satirlar.map(([e, d]): [string, string] => [e, d]),
    })),
    ekipler: o.ekipler.map((e) => ({
      ekip: e.ad,
      planlanan: e.planlanan,
      tamamlanan: e.tamamlanan,
      bekleyen: e.bekleyen,
    })),
  };
}
