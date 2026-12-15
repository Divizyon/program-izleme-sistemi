import "server-only";

import { istanbulGunu } from "@/lib/devam";
import type { Kaynak, KaynakOkumasi } from "@/lib/kaynak-durumu";
import { kaynakOkumalariniOku } from "@/lib/kaynak-durumu-oku";
import { iterasyondanProgram, programKapsami } from "@/lib/program-secimi";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import type { UstBilgiGirdisi } from "./ozet";

// Direktörlük özetinin verisi (E8-T01): aktif programın dönemi ve kartların
// kaynaklarının import_log'daki son çalışması. İkisi de kullanıcının
// oturumuyla, RLS altında ve aynı anda okunur; service_role kullanılmaz. Kişi
// verisi okunmaz.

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

/** Özetin verisi: program ve kaynak okumaları birbirini beklemez. */
export async function ozetVerisiniOku(): Promise<{
  program: UstBilgiGirdisi;
  kaynaklar: Record<Kaynak, KaynakOkumasi>;
}> {
  const [program, kaynaklar] = await Promise.all([
    programiOku(),
    kaynakOkumalariniOku(),
  ]);
  return { program, kaynaklar };
}
