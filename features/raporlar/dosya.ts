import { z } from "zod";

import { istanbulAyi } from "@/lib/aylik-degisim";
import { type Gun, istanbulGunu } from "@/lib/devam";
import { type Program, guncelProgram } from "@/lib/program-secimi";
import {
  BILINMIYOR,
  aylikRaporDosyasi,
  sprintOzetiDosyasi,
  type RaporDosyasi,
} from "@/lib/rapor-dosyasi";
import {
  VERI_YOK,
  ayAdi,
  ayDevamNotu,
  baslangicNotu,
  baslangicNotuMetni,
  sprintDevamNotu,
  veriOlmayanUyarisi,
  type DevamNotu,
} from "@/lib/rapor-kurallari";

// Raporlar · dosya isteği · E9-T05 (US-9.1.3, US-9.2.3)
//
// Saf kısım: ekrandan gelen isteği doğrular (Zod) ve dosyanın modelini kurar.
// Ekran yalnızca içeriği gönderir: aylık raporda seçilen göstergeler, sprint
// özetinde özetin bölümleri ve ekip satırları. Üst bilgi ve notlar sunucuda
// kurulur: program adı, alınma anı, verinin tarihi, raporu alan Direktör,
// "Ay tamamlanmadı", ilk ayın "Veri 20 Kasım'dan itibaren" notu, "Sprint
// devam ediyor" ve veri olmayan göstergeler uyarısı (E9-T01 kuralları). Değeri gelmeyen gösterge "Veri yok" olur.

const metin = (en: number) => z.string().trim().min(1).max(en);
const AY_DESENI = /^\d{4}-(0[1-9]|1[0-2])$/;
const GUN_DESENI = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const bicim = z.enum(["xlsx", "pdf"]);
const sayi = z.number().int().min(0).max(1_000_000);

export const raporIstegiSemasi = z.discriminatedUnion("tur", [
  z.object({
    tur: z.literal("aylik"),
    bicim,
    ay: z.string().regex(AY_DESENI),
    gostergeler: z
      .array(
        z.object({
          ad: metin(200),
          /** Biçimlenmiş değer; verisi yoksa null ("Veri yok"). */
          deger: metin(100).nullable(),
          birim: z.string().trim().max(40),
          kaynak: metin(200),
          aciklama: z.string().trim().max(200).default(""),
          degisim: z.string().trim().max(100).default(""),
        }),
      )
      .min(1)
      .max(100),
  }),
  z.object({
    tur: z.literal("sprint"),
    bicim,
    sprint: z.object({
      ad: metin(200),
      baslangic: z.string().regex(GUN_DESENI),
      bitis: z.string().regex(GUN_DESENI),
    }),
    bolumler: z
      .array(
        z.object({
          baslik: metin(200),
          satirlar: z.array(z.tuple([metin(200), metin(100)])).max(100),
        }),
      )
      .max(30),
    ekipler: z
      .array(
        z.object({
          ekip: metin(200),
          planlanan: sayi,
          tamamlanan: sayi,
          bekleyen: sayi,
        }),
      )
      .max(200),
  }),
]);

export type RaporIstegi = z.infer<typeof raporIstegiSemasi>;

/**
 * İstemcinin isteği: yalnız seçimler (E9-T06 ön şartı, Selçuk 17 Aralık).
 * Değerleri sunucu ekranla aynı okuyucularla kendisi okur
 * (icerik-oku.ts → icerik.ts); istemciden değer alınmaz, arşive de girmez.
 * Kurulan içerik yine raporIstegiSemasi ile doğrulanır.
 */
export const raporSecimiSemasi = z.discriminatedUnion("tur", [
  z.object({
    tur: z.literal("aylik"),
    bicim,
    ay: z.string().regex(AY_DESENI),
    /** Seçili göstergelerin kodu (AYLIK_GOSTERGELER). */
    gostergeler: z
      .array(
        z
          .string()
          .max(60)
          .regex(/^[a-z][a-z0-9_]*$/),
      )
      .min(1)
      .max(100),
  }),
  z.object({
    tur: z.literal("sprint"),
    bicim,
    /** ortak.sprints(id); ekranın ?sprint= değeri. */
    sprint: z.string().regex(/^[1-9]\d{0,17}$/),
  }),
]);

export type RaporSecimi = z.infer<typeof raporSecimiSemasi>;

export interface SunucuBilgisi {
  simdi: Date;
  veriTarihi: Date | null;
  /** Verinin toplanmaya başladığı gün (E9-T01); bilinmiyorsa null. */
  veriBaslangici: Gun | null;
  /** Raporu alan Direktör ("Ad Soyad"). */
  direktorAdi: string;
  /** Program dönemleri (ortak.iterations). */
  programlar: readonly Program[];
}

export type DosyaModeliSonucu =
  | { durum: "tamam"; dosya: RaporDosyasi }
  | { durum: "gecersiz"; neden: string };

function devamMetni(not: DevamNotu | null): string[] {
  return not ? [`${not.metin} · ${not.veriTarihi}`] : [];
}

/**
 * Raporun programı: dönemin son günü (bugünü geçmez) hangi programdaysa o;
 * yoksa ondan önce başlamış en son program (guncelProgram kuralı). Hiç
 * program yoksa "bilinmiyor".
 */
export function raporProgramAdi(
  programlar: readonly Program[],
  donemSonu: Gun,
  bugun: Gun,
): string {
  const gun = donemSonu < bugun ? donemSonu : bugun;
  return guncelProgram(programlar, gun)?.ad ?? BILINMIYOR;
}

function ayinSonGunu(ay: string): Gun {
  const [yil, a] = ay.split("-").map(Number) as [number, number];
  const gun = new Date(Date.UTC(yil, a, 0)).getUTCDate();
  return `${ay}-${String(gun).padStart(2, "0")}`;
}

/** İstekten ve sunucu bilgisinden dosyanın modeli. */
export function raporDosyasiModeli(
  istek: RaporIstegi,
  s: SunucuBilgisi,
): DosyaModeliSonucu {
  const bugun = istanbulGunu(s.simdi);
  const ortak = {
    alinmaAni: s.simdi,
    veriGuncellenme: s.veriTarihi,
    direktorAdi: s.direktorAdi,
  };

  if (istek.tur === "aylik") {
    if (istek.ay > istanbulAyi(s.simdi)) {
      return { durum: "gecersiz", neden: "Gelecekteki ay için rapor alınmaz" };
    }
    const veriYok = istek.gostergeler
      .filter((g) => g.deger === null)
      .map((g) => g.ad);
    const uyari = veriOlmayanUyarisi(veriYok);
    const baslangic = baslangicNotu(istek.ay, s.veriBaslangici, s.simdi);
    return {
      durum: "tamam",
      dosya: aylikRaporDosyasi({
        ustBilgi: {
          ...ortak,
          programAdi: raporProgramAdi(
            s.programlar,
            ayinSonGunu(istek.ay),
            bugun,
          ),
          donem: { tur: "ay", ay: istek.ay, ad: ayAdi(istek.ay) },
        },
        gostergeler: istek.gostergeler.map((g) => ({
          ad: g.ad,
          deger: g.deger ?? VERI_YOK,
          birim: g.birim,
          kaynak: g.kaynak,
          aciklama: g.aciklama,
          degisim: g.degisim,
        })),
        notlar: [
          ...devamMetni(ayDevamNotu(istek.ay, s.simdi, s.veriTarihi)),
          // Verinin ay ortasında başladığı ilk ay (ekrandaki notla aynı).
          ...(baslangic ? [baslangicNotuMetni(baslangic)] : []),
          ...(uyari ? [uyari] : []),
        ],
      }),
    };
  }

  const { sprint } = istek;
  if (sprint.baslangic > sprint.bitis) {
    return { durum: "gecersiz", neden: "Sprint tarihleri hatalı" };
  }
  if (sprint.baslangic > bugun) {
    return { durum: "gecersiz", neden: "Başlamamış sprint için rapor alınmaz" };
  }
  return {
    durum: "tamam",
    dosya: sprintOzetiDosyasi({
      ustBilgi: {
        ...ortak,
        programAdi: raporProgramAdi(s.programlar, sprint.bitis, bugun),
        donem: { tur: "sprint", ...sprint },
      },
      bolumler: istek.bolumler,
      ekipler: istek.ekipler.map((e) => ({
        ekip: e.ekip,
        planlanan: String(e.planlanan),
        tamamlanan: String(e.tamamlanan),
        bekleyen: String(e.bekleyen),
      })),
      notlar: devamMetni(sprintDevamNotu(sprint, s.simdi, s.veriTarihi)),
    }),
  };
}
