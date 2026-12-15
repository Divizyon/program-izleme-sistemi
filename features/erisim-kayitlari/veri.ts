import "server-only";

import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import {
  aramaSozcukleri,
  KATILIMCI_ARAMA_SINIRI,
  kayitSatiri,
  sayfaAraligi,
  zamanAraligi,
  type ErisimSuzgeci,
  type HamKayit,
  type KayitSatiri,
} from "./sorgu";

// Erişim kayıtlarının verisi (E5-T09, US-5.5.3). Hepsi kullanıcının
// oturumuyla, RLS altında okunur; service_role kullanılmaz:
//   - kayıtlar: izleme.participant_access_log (divizyon-veri: Direktörlük için
//     okuma politikası ve `participant_access_log · read` izni gerekir; politika
//     gelene kadar RLS satır döndürmez ya da yetki hatası verir)
//   - adlar: ortak.users (görüntüleyen ve görüntülenen kişi)
// Tablo yalnızca eklenir; bu dosyada yazma, güncelleme ya da silme yoktur.
// Ekranın kendi erişim kaydı kayit-yazimi.ts'te (Kural 5); bu dosya yalnızca okur.

const PARCA = 100;

export type ErisimKayitlariSonucu =
  | { durum: "hata" }
  | {
      durum: "tamam";
      satirlar: KayitSatiri[];
      /** Listede adı görünen katılımcılar (erişim kaydı için; ekrana gitmez). */
      katilimciKimlikleri: string[];
      /** Süzgece uyan toplam kayıt. */
      toplam: number;
      /** Katılımcı araması hiçbir katılımcıyla eşleşmedi. */
      aramaEslesmedi: boolean;
      /** Arama sınırdan çok katılımcıyla eşleşti; ilk eşleşmeler kullanıldı. */
      aramaKesildi: boolean;
    };

async function adlariOku(
  kimlikler: readonly string[],
): Promise<Map<string, string> | null> {
  const ortak = (await sunucuIstemcisi()).schema("ortak");
  const adlar = new Map<string, string>();
  const parcalar: string[][] = [];
  for (let i = 0; i < kimlikler.length; i += PARCA)
    parcalar.push(kimlikler.slice(i, i + PARCA));
  const sonuclar = await Promise.all(
    parcalar.map((p) =>
      ortak.from("users").select("id, name, surname").in("id", p),
    ),
  );
  for (const { data, error } of sonuclar) {
    if (error) {
      console.error(`ortak.users okunamadı: ${error.message}`);
      return null;
    }
    for (const k of data) adlar.set(k.id, `${k.name} ${k.surname}`.trim());
  }
  return adlar;
}

/** Aramadaki her sözcüğü ad ya da soyadda içeren katılımcı kimlikleri. */
async function katilimciAra(
  metin: string,
): Promise<{ kimlikler: string[]; kesildi: boolean } | null> {
  const ortak = (await sunucuIstemcisi()).schema("ortak");
  let sorgu = ortak.from("users").select("id");
  for (const sozcuk of aramaSozcukleri(metin)) {
    sorgu = sorgu.or(`name.ilike.%${sozcuk}%,surname.ilike.%${sozcuk}%`);
  }
  const { data, error } = await sorgu.limit(KATILIMCI_ARAMA_SINIRI + 1);
  if (error) {
    console.error(`ortak.users aranamadı: ${error.message}`);
    return null;
  }
  return {
    kimlikler: data.slice(0, KATILIMCI_ARAMA_SINIRI).map((k) => k.id),
    kesildi: data.length > KATILIMCI_ARAMA_SINIRI,
  };
}

export async function erisimKayitlariniOku(
  suzgec: ErisimSuzgeci,
): Promise<ErisimKayitlariSonucu> {
  let katilimciKimlikleri: string[] | null = null;
  let aramaKesildi = false;
  if (suzgec.katilimci !== "") {
    const bulunan = await katilimciAra(suzgec.katilimci);
    if (bulunan === null) return { durum: "hata" };
    if (bulunan.kimlikler.length === 0) {
      return {
        durum: "tamam",
        satirlar: [],
        katilimciKimlikleri: [],
        toplam: 0,
        aramaEslesmedi: true,
        aramaKesildi: false,
      };
    }
    katilimciKimlikleri = bulunan.kimlikler;
    aramaKesildi = bulunan.kesildi;
  }

  const { alt, ust } = zamanAraligi(suzgec);
  const { ilk, son } = sayfaAraligi(suzgec.sayfa);
  const izleme = (await sunucuIstemcisi()).schema("izleme");
  let sorgu = izleme
    .from("participant_access_log")
    .select(
      "id, user_id, participant_id, accessed_at, screen, unmatched_record_id, event_id",
      { count: "exact" },
    );
  if (alt !== null) sorgu = sorgu.gte("accessed_at", alt);
  if (ust !== null) sorgu = sorgu.lt("accessed_at", ust);
  if (katilimciKimlikleri !== null)
    sorgu = sorgu.in("participant_id", katilimciKimlikleri);

  const { data, error, count } = await sorgu
    .order("accessed_at", { ascending: false })
    .order("id", { ascending: false })
    .range(ilk, son);
  if (error || data === null) {
    if (error) console.error(`erişim kaydı okunamadı: ${error.message}`);
    return { durum: "hata" };
  }

  const kayitlar: HamKayit[] = data;
  const kimlikler = [
    ...new Set(
      kayitlar.flatMap((k) =>
        k.participant_id === null ? [k.user_id] : [k.user_id, k.participant_id],
      ),
    ),
  ];
  const adlar =
    kimlikler.length === 0
      ? new Map<string, string>()
      : await adlariOku(kimlikler);
  if (adlar === null) return { durum: "hata" };

  return {
    durum: "tamam",
    satirlar: kayitlar.map((k) => kayitSatiri(k, adlar)),
    katilimciKimlikleri: [
      ...new Set(
        kayitlar.flatMap((k) =>
          k.participant_id === null ? [] : [k.participant_id],
        ),
      ),
    ],
    toplam: count ?? kayitlar.length,
    aramaEslesmedi: false,
    aramaKesildi,
  };
}
