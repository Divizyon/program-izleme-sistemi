import "server-only";

import {
  hedefGerceklesenVerisiniOku,
  type HedefGerceklesenVerisi,
} from "@/lib/hedef-gerceklesen-oku";

import { istanbulGunu, type Gun } from "@/lib/devam";
import { devamGirdisiniKur } from "@/lib/ekip-devam-girdisi";
import { oncekiAy, istanbulAyi } from "@/lib/aylik-degisim";
import {
  gelisimDonemleriniOku,
  type GelisimOkumaBagimliliklari,
} from "@/lib/gelisim-sutunu";
import { devamla } from "@/lib/devam-sayilari";
import type { KatilimOzeti } from "@/lib/gunluk-katilim";
import type { TalepVerisiSonucu } from "@/lib/gunluk-talep-okuma";
import type { Kaynak, KaynakOkumasi } from "@/lib/kaynak-durumu";
import { kaynakOkumalariniOku } from "@/lib/kaynak-durumu-oku";
import { planKartBilgileriniOku } from "@/lib/plan-kartlari-oku";
import {
  guncelProgram,
  iterasyondanProgram,
  programEtkinlikleri,
  programinSprintleri,
  programKapsami,
  type Program,
} from "@/lib/program-secimi";
import type { SonGuncellemeVerisi } from "@/lib/son-guncelleme";
import { sonBasariliGuncellemeyiOku } from "@/lib/son-guncelleme-oku";
import { planGorunumu } from "@/lib/sprint-baslangic-plani";
import {
  sprintBaslangicPlaniniOku,
  type PlanOkumaSonucu,
} from "@/lib/sprint-baslangic-plani-oku";
import { gelisimBagimliliklari } from "@/lib/supabase/gelisim-deposu";
import { gunlukKatiliminiOku } from "@/lib/supabase/gunluk-katilim-deposu";
import { gunlukTalepVerisiniGetir } from "@/lib/supabase/gunluk-talep-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import type { DestekOkumasi } from "./destek-karti";
import type { GelisimOkumasi } from "./gelisim-karti";
import {
  programDevami,
  type KatilimOkumasi,
  type UretimOkumasi,
} from "./katilim-uretim";
import { OZET_KAYNAKLARI, type UstBilgiGirdisi } from "./ozet";
import {
  oncekiAyDegerleriniOku,
  type OncekiAyOkumasi,
} from "@/lib/onceki-ay-oku";

// Direktörlük özetinin verisi (E8-T01): aktif programın dönemi ve kartların
// kaynaklarının import_log'daki son çalışması. İkisi de kullanıcının
// oturumuyla, RLS altında ve aynı anda okunur. Destek kartının talep sayıları
// (E8-T04) Günlük talep okumasından gelir (izin ve import_log orada; service_role
// yalnız o depoda). Kişi verisi okunmaz: talepten yalnız sayı ve süre alınır.
//
// Katılım ve Üretim kartları (E8-T02) ekranlarıyla aynı okumayı yapar:
//  - Katılım: Katılım ekranı (features/ekip-ozeti/veri.ts) gibi ortak.squads,
//    ortak.squad_members, ortak.events ve Günlük katılım görünümü
//    (gunlukKatiliminiOku; izin ve service_role orada). Kişi düzeyi kayıtlar
//    sunucuda ekip toplamına iner; ekrana yalnız oran ve ekip sayısı gider.
//  - Üretim: plan / gerçekleşme özeti (features/plan-ozeti/veri.ts) gibi
//    ortak.sprints, bugünü kapsayan sprintlerin başlangıç planı ve kartların
//    bugünkü etiket ve durumu (izleme.tasks, izleme.task_tags), RLS altında.

type Istemci = Awaited<ReturnType<typeof sunucuIstemcisi>>;

/**
 * Kart okumalarının kaynakları. Ekran kullanıcının oturumuyla okur
 * (kullaniciOkuyuculari); ay sonu kaydı (E8-T09) aynı okumaları oturumsuz,
 * service_role ile yapar (lib/supabase/sistem-okuyuculari.ts).
 */
export interface OzetOkuyuculari {
  istemci: Istemci;
  katilim: () => Promise<KatilimOzeti>;
  talep: () => Promise<TalepVerisiSonucu>;
  plan: (sprintId: number) => Promise<PlanOkumaSonucu>;
  gelisim: GelisimOkumaBagimliliklari;
}

async function kullaniciOkuyuculari(): Promise<OzetOkuyuculari> {
  return {
    istemci: await sunucuIstemcisi(),
    katilim: gunlukKatiliminiOku,
    talep: gunlukTalepVerisiniGetir,
    plan: (id) => sprintBaslangicPlaniniOku(id),
    gelisim: gelisimBagimliliklari,
  };
}

/** ortak.iterations; okuma başarısızsa null. */
export async function programlariOku(
  supabase: Istemci,
): Promise<Program[] | null> {
  const { data, error } = await supabase
    .schema("ortak")
    .from("iterations")
    .select("id, name, starts_on, ends_on");
  if (error) return null;
  return data.map(iterasyondanProgram);
}

/** Talep okuması özel durumla bitse de kart yalnız hata metni gösterir. */
async function destekiOku(o: OzetOkuyuculari): Promise<DestekOkumasi> {
  try {
    return await o.talep();
  } catch {
    return { durum: "hata" };
  }
}

/**
 * Katılım kartının girdisi. Program dönemi Katılım ekranındaki gibi programın
 * tamamıdır (programKapsami, bitişik iterasyon zinciri).
 */
async function katilimiOku(
  o: OzetOkuyuculari,
  programlarSozu: Promise<Program[] | null>,
  bugun: Gun,
): Promise<KatilimOkumasi> {
  try {
    const ortak = o.istemci.schema("ortak");
    const [programlar, squadlar, uyelikler, olaylar, katilim] =
      await Promise.all([
        programlarSozu,
        ortak.from("squads").select("id"),
        ortak
          .from("squad_members")
          .select("squad_id, user_id, member_role, joined_on, left_on"),
        ortak.from("events").select("id, iteration_id"),
        o.katilim(),
      ]);
    if (
      programlar === null ||
      squadlar.error ||
      uyelikler.error ||
      olaylar.error
    ) {
      return { durum: "hata" };
    }
    const devam = devamGirdisiniKur(
      katilim,
      bugun,
      programEtkinlikleri(programKapsami(programlar, bugun), olaylar.data),
    );
    if (devam === null) return { durum: "hata" };
    // Kartın ve ay sonu kaydının hesabı için sayılar bir kez okunur.
    await devamla(devam, () =>
      programDevami(
        squadlar.data.map((s) => s.id),
        uyelikler.data,
        devam,
      ),
    );
    return {
      durum: "tamam",
      squadlar: squadlar.data,
      uyelikler: uyelikler.data,
      devam,
    };
  } catch {
    return { durum: "hata" };
  }
}

/** Plan kaydındaki kart kimlikleri; kayıt yok ya da bozuksa boş. */
function kayittakiKimlikler(plan: PlanOkumaSonucu): string[] {
  if (plan.durum !== "tamam") return [];
  try {
    const gorunum = planGorunumu(plan.kayit);
    return gorunum.durum === "var"
      ? gorunum.kayit.epicler.map((e) => e.id)
      : [];
  } catch {
    return []; // kart "plan okunamadı" der (katilim-uretim.ts)
  }
}

/**
 * Üretim kartının girdisi. Program ve aktif sprint plan / gerçekleşme
 * özetindeki gibi seçilir: güncel program (guncelProgram) ve bugünü kapsayan
 * sprintleri.
 */
async function uretimiOku(
  o: OzetOkuyuculari,
  programlarSozu: Promise<Program[] | null>,
  bugun: Gun,
): Promise<UretimOkumasi> {
  try {
    const [programlar, sprintSatirlari] = await Promise.all([
      programlarSozu,
      o.istemci
        .schema("ortak")
        .from("sprints")
        .select("id, iteration_id, name, starts_on, ends_on"),
    ]);
    if (programlar === null || sprintSatirlari.error) return { durum: "hata" };

    const program = guncelProgram(programlar, bugun);
    const bos = { etiketler: new Map(), guncelDurumlar: new Map() };
    if (program === null) {
      return { durum: "tamam", bugun, programVar: false, planlar: [], ...bos };
    }
    const aktifler = programinSprintleri(
      sprintSatirlari.data.map((s) => ({
        id: s.id,
        programId: s.iteration_id,
        ad: s.name,
        baslangic: s.starts_on,
        bitis: s.ends_on,
      })),
      program.id,
    ).filter((s) => s.baslangic <= bugun && bugun <= s.bitis);

    const planlar = await Promise.all(aktifler.map((s) => o.plan(s.id)));
    const bilgiler = await planKartBilgileriniOku(o.istemci, [
      ...new Set(planlar.flatMap(kayittakiKimlikler)),
    ]);
    if (bilgiler === null) return { durum: "hata" };
    return {
      durum: "tamam",
      bugun,
      programVar: true,
      planlar,
      etiketler: bilgiler.etiketler,
      guncelDurumlar: bilgiler.guncelDurumlar,
    };
  } catch {
    return { durum: "hata" };
  }
}

/**
 * Gelişim kartının girdisi (E8-T03): bütün sprintlerin yayımlanmış 360°
 * dönemleri (pizle_360_donem_v1, ekip düzeyi; izin, service_role ve
 * import_log Gelişim sütununun okumasında) ve sprint adları (RLS). Hesap
 * lib/program-gelisim-ortalamasi.ts'te.
 */
async function gelisimiOku(o: OzetOkuyuculari): Promise<GelisimOkumasi> {
  try {
    const sprintler = await o.istemci
      .schema("ortak")
      .from("sprints")
      .select("id, name");
    if (sprintler.error) return { durum: "hata" };
    const sonuc = await gelisimDonemleriniOku(
      o.gelisim,
      sprintler.data.map((s) => s.id),
    );
    return {
      durum: "okundu",
      sonuc,
      sprintAdlari: new Map(sprintler.data.map((s) => [s.id, s.name])),
    };
  } catch {
    return { durum: "hata" };
  }
}

/** Ay sonu kaydının da okuduğu dört kart (Ürün hedefi ayrı okunur). */
export async function kartOkumalariniOku(
  o: OzetOkuyuculari,
  programlarSozu: Promise<Program[] | null>,
  bugun: Gun,
): Promise<{
  destek: DestekOkumasi;
  katilim: KatilimOkumasi;
  uretim: UretimOkumasi;
  gelisim: GelisimOkumasi;
}> {
  const [destek, katilim, uretim, gelisim] = await Promise.all([
    destekiOku(o),
    katilimiOku(o, programlarSozu, bugun),
    uretimiOku(o, programlarSozu, bugun),
    gelisimiOku(o),
  ]);
  return { destek, katilim, uretim, gelisim };
}

/**
 * Kartların kaynaklarının son başarılı güncellemesi (E8-T06, Selçuk
 * 16 Aralık): hata veren kartta veri gösterilmez ama son başarılı okumanın
 * zamanı yazar. Okunamayan kaynak "yok" döner (kartta "—").
 */
async function sonBasarililariOku(): Promise<
  Partial<Record<Kaynak, SonGuncellemeVerisi>>
> {
  const sonuclar = await Promise.all(
    OZET_KAYNAKLARI.map((kaynak) =>
      sonBasariliGuncellemeyiOku(kaynak).then((v) => [kaynak, v] as const),
    ),
  );
  return Object.fromEntries(sonuclar);
}

/** Özetin verisi: okumalar birbirini beklemez; program okuması bir kez. */
export async function ozetVerisiniOku(): Promise<{
  program: UstBilgiGirdisi;
  kaynaklar: Record<Kaynak, KaynakOkumasi>;
  /** E8-T06: kaynakların son başarılı güncellemesi. */
  sonBasarili: Partial<Record<Kaynak, SonGuncellemeVerisi>>;
  destek: DestekOkumasi;
  katilim: KatilimOkumasi;
  uretim: UretimOkumasi;
  gelisim: GelisimOkumasi;
  /** E8-T05: E6-T11 ekranıyla aynı okuma; yeniden hesaplanmaz. */
  hedef: HedefGerceklesenVerisi;
  /** E8-T07/T08: önceki ayın saklanan değerleri. */
  oncekiAy: OncekiAyOkumasi;
  programlar: Program[] | null;
  bugun: Gun;
}> {
  const bugun = istanbulGunu(new Date());
  const o = await kullaniciOkuyuculari();
  const programlarSozu = programlariOku(o.istemci);

  const [
    programlar,
    kaynaklar,
    sonBasarili,
    kartlar,
    hedef,
    oncekiAyDegerleri,
  ] = await Promise.all([
    programlarSozu,
    kaynakOkumalariniOku(),
    sonBasarililariOku(),
    kartOkumalariniOku(o, programlarSozu, bugun),
    hedefGerceklesenVerisiniOku(),
    oncekiAyDegerleriniOku(o.istemci, oncekiAy(istanbulAyi(new Date()))),
  ]);
  const program: UstBilgiGirdisi =
    programlar === null
      ? { durum: "hata" }
      : { durum: "tamam", kapsam: programKapsami(programlar, bugun) };
  return {
    program,
    kaynaklar,
    sonBasarili,
    ...kartlar,
    hedef,
    oncekiAy: oncekiAyDegerleri,
    programlar,
    bugun,
  };
}
