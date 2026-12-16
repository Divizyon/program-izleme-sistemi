import "server-only";

import type { Ay } from "@/lib/aylik-degisim";
import { aylikProgramDevami } from "@/lib/aylik-devam";
import { istanbulGunu } from "@/lib/devam";
import { devamGirdisiniKur } from "@/lib/ekip-devam-girdisi";
import {
  iterasyondanProgram,
  programEtkinlikleri,
  programKapsami,
} from "@/lib/program-secimi";
import { gunlukKatiliminiOku } from "@/lib/supabase/gunluk-katilim-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import {
  AYLIK_GOSTERGELER,
  type GostergeDegeri,
  type GostergeTanimi,
} from "./gostergeler";

// Aylık göstergelerin değerleri (E9-T02). Her göstergenin okuyucusu kendi
// görünümünün okumasını ve hesabını kullanır; E9 yeniden hesaplamaz.
// Rol kontrolü Raporlar ekranında (E9-T01), okumadan önce yapılır.
//
// Devam oranı: Katılım ekranının okuması (features/ekip-ozeti/veri.ts ile
// aynı kaynaklar: ortak.squad_members, ortak.iterations, ortak.events,
// gunlukKatiliminiOku; izin ve service_role orada) ve hesabı
// (lib/aylik-devam.ts). Kişi düzeyi kayıtlar sunucuda program toplamına iner;
// ekrana yalnızca oran gider.

type Okuyucu = (ay: Ay) => Promise<GostergeDegeri>;

const VERI_YOK: GostergeDegeri = { durum: "veri_yok" };

async function devamOraniniOku(ay: Ay): Promise<GostergeDegeri> {
  const bugun = istanbulGunu(new Date());
  const ortak = (await sunucuIstemcisi()).schema("ortak");
  const [uyelikler, programlar, olaylar, katilim] = await Promise.all([
    ortak
      .from("squad_members")
      .select("squad_id, user_id, member_role, joined_on, left_on"),
    ortak.from("iterations").select("id, name, starts_on, ends_on"),
    ortak.from("events").select("id, iteration_id"),
    gunlukKatiliminiOku(),
  ]);
  if (uyelikler.error || programlar.error || olaylar.error) return VERI_YOK;
  // Görünüm yoksa ya da izin yoksa veri gelmemiştir: "Veri yok".
  if (katilim.durum !== "tamam") return VERI_YOK;

  const kapsam = programKapsami(
    programlar.data.map(iterasyondanProgram),
    bugun,
  );
  const devam = devamGirdisiniKur(
    katilim,
    bugun,
    programEtkinlikleri(kapsam, olaylar.data),
  );
  if (devam === null) return VERI_YOK;

  const { oran } = aylikProgramDevami(uyelikler.data, devam, ay);
  // Ayda sayılan etkinlik yoksa oran yoktur; 0 yazılmaz.
  return oran === null ? VERI_YOK : { durum: "deger", deger: oran };
}

/**
 * Gösterge kodu → değerin okunuşu. Yeni gösterge (E9-T03) tanımıyla birlikte
 * buraya eklenir.
 */
export const GOSTERGE_OKUYUCULARI: Readonly<Record<string, Okuyucu>> = {
  devam_orani: devamOraniniOku,
};

/**
 * Seçilen ayın bütün göstergeleri aynı anda okunur. Okunamayan ya da
 * okuyucusu olmayan gösterge "Veri yok" olur; ötekiler yerinde kalır.
 */
export async function aylikGostergeleriOku(
  ay: Ay,
  tanimlar: readonly GostergeTanimi[] = AYLIK_GOSTERGELER,
): Promise<Record<string, GostergeDegeri>> {
  const sonuclar = await Promise.all(
    tanimlar.map(async (t) => {
      const okuyucu = GOSTERGE_OKUYUCULARI[t.kod];
      const deger = okuyucu
        ? await okuyucu(ay).catch(() => VERI_YOK)
        : VERI_YOK;
      return [t.kod, deger] as const;
    }),
  );
  return Object.fromEntries(sonuclar);
}
