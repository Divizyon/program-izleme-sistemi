import "server-only";

import { istanbulGunu } from "@/lib/devam";
import type { Kaynak, KaynakOkumasi } from "@/lib/kaynak-durumu";
import { kaynakOkumalariniOku } from "@/lib/kaynak-durumu-oku";
import { iterasyondanProgram, programKapsami } from "@/lib/program-secimi";
import { gunlukTalepVerisiniGetir } from "@/lib/supabase/gunluk-talep-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import type { DestekOkumasi } from "./destek-karti";
import type { UstBilgiGirdisi } from "./ozet";

// Direktörlük özetinin verisi (E8-T01): aktif programın dönemi ve kartların
// kaynaklarının import_log'daki son çalışması. İkisi de kullanıcının
// oturumuyla, RLS altında ve aynı anda okunur. Destek kartının talep sayıları
// (E8-T04) Günlük talep okumasından gelir (izin ve import_log orada; service_role
// yalnız o depoda). Kişi verisi okunmaz: talepten yalnız sayı ve süre alınır.

/** Okuma başarısızsa { durum: "hata" }; ekran bunu üst bilgide söyler. */
async function programiOku(): Promise<UstBilgiGirdisi> {
  const bugun = istanbulGunu(new Date());
  const ortak = (await sunucuIstemcisi()).schema("ortak");
  const { data, error } = await ortak
    .from("iterations")
    .select("id, name, starts_on, ends_on");
  if (error) return { durum: "hata" };
  return {
    durum: "tamam",
    kapsam: programKapsami(data.map(iterasyondanProgram), bugun),
  };
}

/** Talep okuması özel durumla bitse de kart yalnız hata metni gösterir. */
async function destekiOku(): Promise<DestekOkumasi> {
  try {
    return await gunlukTalepVerisiniGetir();
  } catch {
    return { durum: "hata" };
  }
}

/** Özetin verisi: program, kaynak ve talep okumaları birbirini beklemez. */
export async function ozetVerisiniOku(): Promise<{
  program: UstBilgiGirdisi;
  kaynaklar: Record<Kaynak, KaynakOkumasi>;
  destek: DestekOkumasi;
}> {
  const [program, kaynaklar, destek] = await Promise.all([
    programiOku(),
    kaynakOkumalariniOku(),
    destekiOku(),
  ]);
  return { program, kaynaklar, destek };
}
