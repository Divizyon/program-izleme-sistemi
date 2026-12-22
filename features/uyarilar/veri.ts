import "server-only";

import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { uyarilariOku } from "@/lib/supabase/uyari-deposu";
import type { UyariKonusu } from "@/lib/uyari";

import type { UyariOkumasi } from "./erisim";
import {
  katilimciKimlikleri,
  notYazanKimlikleri,
  uyariVerisiOlustur,
} from "./liste";
import { konuAnahtari } from "./zil";

// Uyarılar sayfasının verisi (E7-T04). Uyarılar, türler ve son hesaplama
// E7-T01'in uyarilariOku'sundan; tablolara burada gidilmez. Ekip ve
// katılımcı adları kayıtta tutulmaz (squad_ref = ortak.squads.id, konu
// kimliği = ortak.users.id); kullanıcının oturumuyla ortak.squads ve
// ortak.users'tan okunur (RLS). Ekip adları uyarılarla aynı anda; katılımcı
// adları kimlikler belli olunca okunur. Adların gösterilip gösterilmeyeceğine
// erişim kaydı karar verir (erisim.ts).

const PARCA = 100;

/** Ekip kimliği → ad; okunamazsa boş (ekranda "Ekip <kimlik>" yazar). */
async function ekipAdlariniOku(): Promise<Map<string, string>> {
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .schema("ortak")
    .from("squads")
    .select("id, name");
  if (error || !data) return new Map();
  return new Map(data.map((s) => [String(s.id), s.name]));
}

/** Katılımcı kimliği → "Ad Soyad"; okunamazsa boş (ad yerine yalnız ekip). */
async function kisiAdlariniOku(
  kimlikler: readonly string[],
): Promise<Map<string, string>> {
  const adlar = new Map<string, string>();
  if (kimlikler.length === 0) return adlar;
  const ortak = (await sunucuIstemcisi()).schema("ortak");
  const parcalar: string[][] = [];
  for (let i = 0; i < kimlikler.length; i += PARCA) {
    parcalar.push(kimlikler.slice(i, i + PARCA));
  }
  // Parçalar birbirini beklemez.
  const sonuclar = await Promise.all(
    parcalar.map((parca) =>
      ortak.from("users").select("id, name, surname").in("id", parca),
    ),
  );
  for (const { data, error } of sonuclar) {
    if (error || !data) return new Map();
    for (const k of data) adlar.set(k.id, `${k.name} ${k.surname}`.trim());
  }
  return adlar;
}

/** Zil penceresindeki ekip ve katılımcı adları (konuAnahtari ile). */
export async function konuAdlariniOku(
  konular: readonly UyariKonusu[],
): Promise<Map<string, string>> {
  const kisiler = konular.filter((k) => k.tur === "katilimci");
  const [ekipAdlari, kisiAdlari] = await Promise.all([
    konular.some((k) => k.tur === "ekip")
      ? ekipAdlariniOku()
      : new Map<string, string>(),
    kisiAdlariniOku([...new Set(kisiler.map((k) => k.id))]),
  ]);
  return new Map(
    konular.flatMap((k) => {
      const ad = (k.tur === "ekip" ? ekipAdlari : kisiAdlari).get(k.id);
      return ad ? [[konuAnahtari(k), ad] as const] : [];
    }),
  );
}

export async function uyariVerisiniOku(): Promise<UyariOkumasi> {
  const [sonuc, ekipAdlari] = await Promise.all([
    uyarilariOku(),
    ekipAdlariniOku().catch(() => new Map<string, string>()),
  ]);
  if (sonuc.durum !== "tamam") return sonuc;
  // Katılımcı adları ve karar notunu yazanların adları (E7-T07) birbirini
  // beklemez. Yazan Direktörlük kullanıcısıdır; adı erişim kaydına bağlı
  // değildir (erisim.ts yalnız katılımcı adlarını gizler).
  const [kisiAdlari, notYazanAdlari] = await Promise.all([
    kisiAdlariniOku(katilimciKimlikleri(sonuc)).catch(
      () => new Map<string, string>(),
    ),
    kisiAdlariniOku(notYazanKimlikleri(sonuc)).catch(
      () => new Map<string, string>(),
    ),
  ]);
  return {
    durum: "tamam",
    veri: uyariVerisiOlustur(sonuc, ekipAdlari, kisiAdlari, notYazanAdlari),
  };
}
