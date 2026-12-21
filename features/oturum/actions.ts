"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import { donusAdresi } from "./donus";

/** Çıkış yalnızca bu cihazdan (T-0.12). */
const CIKIS_KAPSAMI = "local" as const;

export type GirisSonucu = { hata: string } | null;

const girisSemasi = z.object({
  eposta: z.email(),
  parola: z.string().min(1),
});

// Hangi alanın yanlış olduğu söylenmez; hesabın var olup olmadığı öğrenilemez.
const GIRIS_HATASI = "E-posta ya da parola hatalı.";

/** E-posta ve parolayla giriş. Kayıt yok; hesaplar davetle açılır. */
export async function girisYap(
  _onceki: GirisSonucu,
  form: FormData,
): Promise<GirisSonucu> {
  const girdi = girisSemasi.safeParse({
    eposta: form.get("eposta"),
    parola: form.get("parola"),
  });
  if (!girdi.success) return { hata: GIRIS_HATASI };

  const supabase = await sunucuIstemcisi();
  const { error } = await supabase.auth.signInWithPassword({
    email: girdi.data.eposta,
    password: girdi.data.parola,
  });
  if (error) return { hata: GIRIS_HATASI };

  redirect(donusAdresi(form.get("sonra")));
}

/**
 * Oturumu yalnızca bu cihazda kapatır ve girişe döner. Aynı hesabın başka
 * cihaz ya da tarayıcıdaki oturumları açık kalır (Selçuk, 10 Aralık; T-0.12).
 * Supabase'in varsayılanı "global" olduğu için kapsam açıkça verilir.
 */
export async function cikisYap(): Promise<void> {
  const supabase = await sunucuIstemcisi();
  await supabase.auth.signOut({ scope: CIKIS_KAPSAMI });
  redirect("/giris");
}
