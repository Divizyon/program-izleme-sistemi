import "server-only";

import { istanbulAyi, oncekiAy, type Ay } from "@/lib/aylik-degisim";
import { aylikProgramDevami } from "@/lib/aylik-devam";
import { istanbulGunu } from "@/lib/devam";
import { devamla } from "@/lib/devam-sayilari";
import { devamGirdisiniKur } from "@/lib/ekip-devam-girdisi";
import type { Sprint } from "@/lib/ekip-listesi";
import { ekipListesiVerisiniOku } from "@/lib/ekip-listesi-oku";
import { hedefGerceklesenVerisiniOku } from "@/lib/hedef-gerceklesen-oku";
import { oncekiAyDegerleriniOku } from "@/lib/onceki-ay-oku";
import {
  iterasyondanProgram,
  programEtkinlikleri,
  programKapsami,
} from "@/lib/program-secimi";
import { gelisimDonemleriniGetir } from "@/lib/supabase/gelisim-deposu";
import { gunlukKatiliminiOku } from "@/lib/supabase/gunluk-katilim-deposu";
import { gunlukTalepVerisiniGetir } from "@/lib/supabase/gunluk-talep-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { talepYanitOzeti } from "@/lib/talep-yanit-ortalamasi";

import {
  AYLIK_GOSTERGELER,
  sayiMetni,
  type GostergeOkumasi,
  type GostergeTanimi,
} from "./gostergeler";
import {
  aylikDegisimMetni,
  aySonuSprinti,
  donemSonucuGostergesi,
  sprintGostergeleri,
  talepYanitGostergesi,
  urunHedefiGostergesi,
  type SaklananIkiAy,
} from "./karar-gostergeleri";
import { sprintOzeti, type SprintOzeti } from "./sprint-ozeti";
import { sprintleriOku } from "./sprint-verisi";

// Aylık göstergelerin değerleri (E9-T02). Her göstergenin okuyucusu kendi
// görünümünün okumasını ve hesabını kullanır; E9 yeniden hesaplamaz.
// Rol kontrolü Raporlar ekranında (E9-T01), okumadan önce yapılır.
//
// Devam oranı: Katılım ekranının okuması (features/ekip-ozeti/veri.ts ile
// aynı kaynaklar: ortak.squad_members, ortak.iterations, ortak.events,
// gunlukKatiliminiOku; izin ve service_role orada) ve hesabı
// (lib/aylik-devam.ts). Kişi düzeyi kayıtlar sunucuda program toplamına iner;
// ekrana yalnızca oran gider.

/**
 * Birden çok göstergenin ortak okumaları; her biri bir kez okunur ve paylaşılır.
 */
interface OrtakOkumalar {
  /** ortak.sprints; okunamazsa boş. */
  sprintler: () => Promise<Sprint[]>;
  /** Seçilen ayın ve önceki ayın ay sonu değerleri (E8-T09). */
  saklanan: () => Promise<SaklananIkiAy | null>;
  /** Ayın sonuna denk gelen son tamamlanmış sprintin özeti. */
  sprint: () => Promise<SprintOzeti | null>;
}

type Okuyucu = (ay: Ay, ortak: OrtakOkumalar) => Promise<GostergeOkumasi>;

function birKez<T>(oku: () => Promise<T>): () => Promise<T> {
  let sonuc: Promise<T> | undefined;
  return () => (sonuc ??= oku());
}

function ortakOkumalar(ay: Ay): OrtakOkumalar {
  const sprintler = birKez(sprintleriOku);
  return {
    sprintler,
    saklanan: birKez(async () => {
      const istemci = await sunucuIstemcisi();
      const [bu, onceki] = await Promise.all([
        oncekiAyDegerleriniOku(istemci, ay),
        oncekiAyDegerleriniOku(istemci, oncekiAy(ay)),
      ]);
      return { bu, onceki };
    }),
    sprint: birKez(async () => {
      const simdi = new Date();
      const [liste, uretim] = await Promise.all([
        sprintler(),
        ekipListesiVerisiniOku(),
      ]);
      const sprint = aySonuSprinti(liste, ay, istanbulGunu(simdi));
      // Üretim verisi okunamadıysa geride ekip "0" değil "Veri yok" olmalı.
      if (sprint === null || uretim === null) return null;
      // Sprint özetiyle (E9-T04) aynı hesap: Üretim görünümünün sayıları.
      return sprintOzeti({
        sprint,
        uretim,
        planDegisikligi: null,
        uyarilar: null,
        devamOrani: null,
        simdi,
        veriTarihi: null,
      });
    }),
  };
}

const YOK: GostergeOkumasi = { durum: "yok" };

async function devamOraniniOku(ay: Ay): Promise<GostergeOkumasi> {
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
  if (uyelikler.error || programlar.error || olaylar.error) return YOK;
  // Görünüm yoksa ya da izin yoksa veri gelmemiştir: "Veri yok".
  if (katilim.durum !== "tamam") return YOK;

  const kapsam = programKapsami(
    programlar.data.map(iterasyondanProgram),
    bugun,
  );
  const devam = devamGirdisiniKur(
    katilim,
    bugun,
    programEtkinlikleri(kapsam, olaylar.data),
  );
  if (devam === null) return YOK;

  const { oran } = await devamla(devam, () =>
    aylikProgramDevami(uyelikler.data, devam, ay),
  );
  // Ayda sayılan etkinlik yoksa oran yoktur; 0 yazılmaz.
  return oran === null
    ? YOK
    : { durum: "var", deger: sayiMetni("yuzde", oran) };
}

/**
 * Gösterge kodu → değerin okunuşu. Yeni gösterge (E9-T03) tanımıyla birlikte
 * buraya eklenir.
 */
export const GOSTERGE_OKUYUCULARI: Readonly<Record<string, Okuyucu>> = {
  devam_orani: devamOraniniOku,
  sprint_plan_uyumu: async (_ay, o) =>
    sprintGostergeleri(await o.sprint()).planUyumu,
  geride_kalan_ekip: async (_ay, o) =>
    sprintGostergeleri(await o.sprint()).gerideEkip,
  talep_yanit_suresi: async (ay, o) => {
    const buAy = istanbulAyi(new Date());
    // İçinde bulunulan ayda E6'nın güncel değeri; biten ayda saklanan değer.
    const [canli, saklanan] = await Promise.all([
      ay >= buAy
        ? gunlukTalepVerisiniGetir().then((v) =>
            v.durum === "tamam"
              ? talepYanitOzeti(v.talepler).ortalamaYanitMs
              : undefined,
          )
        : undefined,
      ay >= buAy ? null : o.saklanan().catch(() => null),
    ]);
    return talepYanitGostergesi(ay, buAy, canli, saklanan);
  },
  urun_hedefi: async (ay, o) => {
    const [veri, saklanan] = await Promise.all([
      hedefGerceklesenVerisiniOku(),
      o.saklanan().catch(() => null),
    ]);
    return urunHedefiGostergesi(ay, istanbulAyi(new Date()), veri, saklanan);
  },
  donem_sonucu: async (ay, o) => {
    const sprintler = await o.sprintler();
    const sonuc = await gelisimDonemleriniGetir(sprintler.map((s) => s.id));
    return donemSonucuGostergesi(
      ay,
      sonuc.durum === "tamam" ? sonuc.satirlar : null,
      new Map(sprintler.map((s) => [s.id, s.ad])),
    );
  },
};

/**
 * Seçilen ayın bütün göstergeleri aynı anda okunur. Okunamayan ya da
 * okuyucusu olmayan gösterge "Veri yok" olur; ötekiler yerinde kalır.
 */
export async function aylikGostergeleriOku(
  ay: Ay,
  tanimlar: readonly GostergeTanimi[] = AYLIK_GOSTERGELER,
): Promise<Record<string, GostergeOkumasi>> {
  const ortak = ortakOkumalar(ay);
  const buAy = istanbulAyi(new Date());
  const sonuclar = await Promise.all(
    tanimlar.map(async (t) => {
      const okuyucu = GOSTERGE_OKUYUCULARI[t.kod];
      const okuma = okuyucu ? await okuyucu(ay, ortak).catch(() => YOK) : YOK;
      if (okuma.durum === "yok" || t.degisim === undefined) {
        return [t.kod, okuma] as const;
      }
      // Önceki aya göre değişim (E8): ay sonunda saklanan değerlerden.
      const saklanan = await ortak.saklanan().catch(() => null);
      const degisim = aylikDegisimMetni(t.degisim, ay, buAy, saklanan);
      return [t.kod, { ...okuma, degisim }] as const;
    }),
  );
  return Object.fromEntries(sonuclar);
}
