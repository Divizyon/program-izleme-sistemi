import { gecikme } from "@/lib/gecikme";
import { tamamlandiMi } from "@/lib/is-sayim";
import { ARAMA_PARAMETRESI } from "@/lib/kart-arama";
import { formatGun, formatTarih } from "@/lib/tarih";

import { TARIH_BELIRLENMEDI } from "./bekleyen";
import {
  programinEkipleri,
  SPRINT_PARAMETRESI,
  type EkipListesiGirdisi,
} from "./liste";
import { listeGecisiAdresi, type ListeSekmesi } from "./ListeGecisi";
import { KAPANIS_TARIHI_YOK } from "./tamamlanan";

// Kart detayı · T-54.2 (US-54, AC-54.3)
//
// Tamamlanan ya da bekleyen işler listesindeki karta tıklayınca kartın detayı
// açılır. Bu parça kaynaktan bağımsızdır: kimlik, başlık, durum, sprint ve
// tarih izleme.tasks'tan (ekip listesiyle aynı veri) gelir.
//
//   Hikâye, kabul kriterleri ve her kriterin doğrulama sonucu ClickUp kart
//   açıklamasından gelecek: doğrulama sonucu "Tamamlanma koşulu" ☐ / ☑
//   satırlarından okunur (TL kararı, 10 Aralık; Sıla Ergezen açıklamanın
//   detayda gösterilmesini onayladı). Açıklama izleme.tasks.description_markdown'
//   dan okunur (dv 20261211063200); ayrıştırma lib/kart-aciklamasi.ts'te.
//
//   Listeye dönüş: detay adresi listenin bütün filtrelerini (program, ekip,
//   sprint) ve aramayı (?ara=, T-56.1) taşır; "Listeye dön" bağlantısı bunlarla
//   aynı listeye döner, böylece arama korunur. Başka ekibe geçen bağlantılar
//   ?ara taşımadığı için arama temizlenir.

/** Detaydan dönülecek liste: ?liste=tamamlanan | bekleyen */
export const LISTE_PARAMETRESI = "liste";

export const ACIKLAMA_YOK = "Bu kartın ClickUp açıklaması yok.";
export const ACIKLAMA_OKUNAMADI =
  "Kart açıklaması okunamadı. Sayfayı yenileyip tekrar deneyin.";
export const KOSUL_YOK =
  "Açıklamada ☐ / ☑ ile yazılmış tamamlanma koşulu yok; doğrulama sonucu gösterilemiyor.";
export const KART_BULUNAMADI =
  "Kart bulunamadı. Listeye dönüp başka bir kart seçin.";

export type KartDurumu = "tamamlandi" | "bekliyor";

export const KART_DURUMU_METNI: Record<KartDurumu, string> = {
  tamamlandi: "Tamamlandı",
  bekliyor: "Bekliyor",
};

/** Detaydan listeye dönüş için gerekenler; adreste taşınır. */
export interface DonusBilgisi {
  liste: ListeSekmesi;
  programId: number | null;
  ekip: string | undefined;
  sprintId: number | null;
  /** Listedeki arama (T-56.1); boşsa adrese yazılmaz. */
  ara: string;
}

export interface KartDetayi {
  id: string;
  baslik: string;
  ekipAdi: string;
  /** Kartın sprinti (ortak.sprints adı); bulunamazsa null. */
  sprintAdi: string | null;
  durum: KartDurumu;
  durumMetni: string;
  /** Tamamlanan kartta kapanış tarihi, bekleyen kartta hedef tarih. */
  tarihEtiketi: "Kapanış tarihi" | "Hedef tarih";
  tarihMetni: string;
  gecikmis: boolean;
}

type Parametre = string | string[] | undefined;

const tek = (deger: Parametre): string | undefined =>
  Array.isArray(deger) ? deger[0] : deger;

function sayi(deger: Parametre): number | null {
  const metin = tek(deger);
  if (metin === undefined || !/^\d+$/.test(metin)) return null;
  return Number(metin);
}

/** Adresteki ?liste= değeri; bilinmiyorsa tamamlanan (US-54'ün listesi). */
export function listeyiOku(deger: Parametre): ListeSekmesi {
  return tek(deger) === "bekleyen" ? "bekleyen" : "tamamlanan";
}

/** Detay sayfasının adres parametrelerinden dönüş bilgisi. */
export function donusBilgisiniOku(parametreler: {
  liste?: Parametre;
  program?: Parametre;
  ekip?: Parametre;
  sprint?: Parametre;
  ara?: Parametre;
}): DonusBilgisi {
  const ekip = tek(parametreler.ekip);
  return {
    liste: listeyiOku(parametreler.liste),
    programId: sayi(parametreler.program),
    ekip: ekip === undefined || ekip === "" ? undefined : ekip,
    sprintId: sayi(parametreler.sprint),
    ara: (tek(parametreler.ara) ?? "").trim(),
  };
}

function aramayiEkle(adres: string, ara: string): string {
  if (ara === "") return adres;
  const ayrac = adres.includes("?") ? "&" : "?";
  return `${adres}${ayrac}${new URLSearchParams({ [ARAMA_PARAMETRESI]: ara })}`;
}

/** Listedeki karttan detaya giden adres: /program/kart/<id>?liste=…&program=…&ekip=…&sprint=…&ara=… */
export function kartDetayiAdresi(kartId: string, donus: DonusBilgisi): string {
  const sorgu = new URLSearchParams();
  sorgu.set(LISTE_PARAMETRESI, donus.liste);
  if (donus.programId !== null) sorgu.set("program", String(donus.programId));
  if (donus.ekip) sorgu.set("ekip", donus.ekip);
  if (donus.sprintId !== null) {
    sorgu.set(SPRINT_PARAMETRESI, String(donus.sprintId));
  }
  if (donus.ara !== "") sorgu.set(ARAMA_PARAMETRESI, donus.ara);
  return `/program/kart/${encodeURIComponent(kartId)}?${sorgu}`;
}

/** Detaydan aynı listeye dönüş adresi; filtreler ve arama korunur. */
export function listeyeDonusAdresi(donus: DonusBilgisi): string {
  return aramayiEkle(
    listeGecisiAdresi(donus.liste, {
      programId: donus.programId,
      ekip: donus.ekip,
      sprintId: donus.sprintId,
    }),
    donus.ara,
  );
}

/**
 * Ekibin kartı; ekip programda yoksa ya da kart bu ekibin değilse null.
 * Kart birden çok sprintte görünürse dönüşteki sprintteki (yoksa son gelen)
 * satır kullanılır.
 */
export function kartDetayi(
  girdi: EkipListesiGirdisi,
  programId: number,
  ekipAnahtari: string,
  kartId: string,
  sprintId: number | null = null,
): KartDetayi | null {
  const ekip = programinEkipleri(girdi, programId).find(
    (e) => e.anahtar === ekipAnahtari,
  );
  if (!ekip) return null;

  const adaylar = girdi.kartlar.filter(
    (k) => k.id === kartId && k.ekip === ekip.anahtar && !k.silindi,
  );
  const kart =
    adaylar.findLast((k) => sprintId !== null && k.sprintId === sprintId) ??
    adaylar.at(-1);
  if (!kart) return null;

  const sprint = girdi.sprintler.find((s) => s.id === kart.sprintId) ?? null;
  const tamam = tamamlandiMi(kart.durum);
  const kapanis = kart.kapanisZamani ?? null;
  const tarihMetni = tamam
    ? kapanis !== null && !Number.isNaN(Date.parse(kapanis))
      ? formatTarih(kapanis)
      : KAPANIS_TARIHI_YOK
    : typeof kart.hedefTarih === "string"
      ? formatGun(kart.hedefTarih)
      : TARIH_BELIRLENMEDI;

  return {
    id: kart.id,
    baslik: kart.baslik ?? kart.id,
    ekipAdi: ekip.ad,
    sprintAdi: sprint?.ad ?? null,
    durum: tamam ? "tamamlandi" : "bekliyor",
    durumMetni: KART_DURUMU_METNI[tamam ? "tamamlandi" : "bekliyor"],
    tarihEtiketi: tamam ? "Kapanış tarihi" : "Hedef tarih",
    tarihMetni,
    gecikmis: !tamam && gecikme(kart, girdi.simdi).durum === "gecikmis",
  };
}
