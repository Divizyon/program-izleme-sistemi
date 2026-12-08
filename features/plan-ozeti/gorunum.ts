import type { Gun } from "@/lib/devam";
import {
  projeyeGorePlanGerceklesmesi,
  SAYI_TURLERI,
  type ProjeGerceklesmesi,
  type SayiTuru,
} from "@/lib/plan-gerceklesme";
import { planiEpicKartlarinaSuz } from "@/lib/plan-epicleri";
import type { Sprint } from "@/lib/program-secimi";
import type { PlanEpigi } from "@/lib/sprint-baslangic-plani";
import { planGorunumu } from "@/lib/sprint-baslangic-plani";
import type { PlanOkumaSonucu } from "@/lib/sprint-baslangic-plani-oku";
import type { EpicGuncelDurumu } from "@/lib/teslim-etiketi";

// Plan / gerçekleşme özetinin ne göstereceği (T-40.1). Saf; ekran bu sonuca
// göre çizer. Her aktif sprint için proje (ekip) başına bir satır; planı
// olmayan sprint satırında mesaj. Bir sayıya tıklanınca adres
// ?liste=<sprint>:<ekip>:<sayı> olur ve o sayının kartları listelenir.

export const MESAJLAR = {
  hata: "Plan verisi okunamadı. Sayfayı yenileyip tekrar deneyin.",
  programYok: "Bugün süren bir program yok.",
  aktifSprintYok: "Bugünü kapsayan sprint yok.",
  tabloYok: "Başlangıç planı kaydı henüz kurulmadı.",
  planOkunamadi: "Başlangıç planı okunamadı.",
  epicYok: "Plandaki kartların hiçbirinde epic etiketi yok.",
} as const;

/** Ekibi eşleşmemiş kartların adresteki anahtarı. */
export const EKIPSIZ = "-";

export type SprintOzeti =
  | { sprint: Sprint; tur: "mesaj"; metin: string }
  | { sprint: Sprint; tur: "ozet"; projeler: ProjeGerceklesmesi[] };

export type OzetGorunumu =
  { tur: "mesaj"; metin: string } | { tur: "ozet"; sprintler: SprintOzeti[] };

export interface OzetGirdisi {
  durum: "hata" | "tamam";
  bugun?: Gun;
  programVar?: boolean;
  aktifSprintler?: readonly { sprint: Sprint; plan: PlanOkumaSonucu }[];
  etiketler?: ReadonlyMap<string, readonly string[]>;
  guncelDurumlar?: ReadonlyMap<string, EpicGuncelDurumu>;
}

function sprintOzeti(
  sprint: Sprint,
  plan: PlanOkumaSonucu,
  girdi: OzetGirdisi,
): SprintOzeti {
  const mesaj = (metin: string): SprintOzeti => ({
    sprint,
    tur: "mesaj",
    metin,
  });
  if (plan.durum === "tablo_yok") return mesaj(MESAJLAR.tabloYok);
  if (plan.durum === "hata") return mesaj(MESAJLAR.planOkunamadi);
  let gorunum;
  try {
    gorunum = planGorunumu(plan.kayit);
  } catch {
    return mesaj(MESAJLAR.planOkunamadi);
  }
  if (gorunum.durum === "veri_yok") return mesaj(gorunum.metin);
  // Başlangıç planı ekranıyla aynı süzme: yalnızca epic etiketli kartlar.
  const suzulmus = planiEpicKartlarinaSuz(
    gorunum.kayit,
    girdi.etiketler ?? new Map(),
  );
  if (suzulmus.epicler.length === 0) return mesaj(MESAJLAR.epicYok);
  return {
    sprint,
    tur: "ozet",
    projeler: projeyeGorePlanGerceklesmesi(
      suzulmus,
      girdi.guncelDurumlar ?? new Map(),
      girdi.bugun ?? "",
    ),
  };
}

export function ozetGorunumu(girdi: OzetGirdisi): OzetGorunumu {
  if (girdi.durum === "hata") return { tur: "mesaj", metin: MESAJLAR.hata };
  if (!girdi.programVar) return { tur: "mesaj", metin: MESAJLAR.programYok };
  const aktifler = girdi.aktifSprintler ?? [];
  if (aktifler.length === 0) {
    return { tur: "mesaj", metin: MESAJLAR.aktifSprintYok };
  }
  return {
    tur: "ozet",
    sprintler: aktifler.map(({ sprint, plan }) =>
      sprintOzeti(sprint, plan, girdi),
    ),
  };
}

/** Bir sayının adresteki değeri: "<sprint>:<ekip>:<sayı>". */
export function listeAnahtari(
  sprintId: number,
  ekip: string | null,
  tur: SayiTuru,
): string {
  return `${sprintId}:${ekip ?? EKIPSIZ}:${tur}`;
}

export interface SeciliListe {
  sprint: Sprint;
  ekip: string | null;
  tur: SayiTuru;
  kartlar: PlanEpigi[];
}

/**
 * Adresteki ?liste= hangi sayının kartlarını istiyor? Özette olmayan bir
 * değerse null. Liste, sayının kendisiyle aynı dizidir: kart sayısı tutar.
 */
export function seciliListe(
  gorunum: OzetGorunumu,
  parametre: string | string[] | undefined,
): SeciliListe | null {
  const deger = Array.isArray(parametre) ? parametre[0] : parametre;
  if (gorunum.tur !== "ozet" || !deger) return null;
  const [sprintId, ekipAnahtari, tur] = deger.split(":");
  if (!(SAYI_TURLERI as readonly string[]).includes(tur ?? "")) return null;
  const ekip = ekipAnahtari === EKIPSIZ ? null : ekipAnahtari;
  for (const s of gorunum.sprintler) {
    if (s.tur !== "ozet" || String(s.sprint.id) !== sprintId) continue;
    const proje = s.projeler.find((p) => p.ekip === ekip);
    if (!proje) return null;
    return {
      sprint: s.sprint,
      ekip,
      tur: tur as SayiTuru,
      kartlar: proje.kartlar[tur as SayiTuru],
    };
  }
  return null;
}
