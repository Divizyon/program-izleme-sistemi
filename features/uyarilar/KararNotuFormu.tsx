"use client";

import { useActionState } from "react";

import { Ikon } from "@/components/Ikon";
import { KARAR_NOTU_EN_UZUN } from "@/lib/uyari-karar";

import { kararNotuKaydetEylemi } from "./actions";
import type { KararNotuSonucu } from "./karar-notu";

const ALAN =
  "min-h-24 w-72 max-w-full rounded-xl border border-border bg-card px-3 py-2 text-body-md text-foreground focus-visible:border-ring";

const BASLANGIC: KararNotuSonucu = { durum: "bos" };

/**
 * Karar notu formu (E7-T07). Açık ya da kapanmış uyarıya not eklenir ya da
 * not düzenlenir; doğrulama sunucuda (Server Action) yapılır. Boş not
 * kaydedilmez ve önceki not korunur. Form açılır bir bölümde durur ki
 * tablo dar kalsın.
 */
export function KararNotuFormu({
  uyariId,
  mevcut,
}: {
  uyariId: number;
  /** Notun son hali; yoksa null. */
  mevcut: string | null;
}) {
  const [sonuc, eylem, bekliyor] = useActionState(
    kararNotuKaydetEylemi,
    BASLANGIC,
  );
  const alanKimligi = `karar-notu-${uyariId}`;
  const uyari = sonuc.durum === "uyari" ? sonuc.uyari : null;
  const hata = sonuc.durum === "hata" ? sonuc.mesaj : null;
  const varsayilan = sonuc.durum === "uyari" ? sonuc.girilen : (mevcut ?? "");

  return (
    <details className="group/not" open={uyari !== null || hata !== null}>
      <summary className="inline-flex cursor-pointer items-center gap-1 text-body-sm font-medium text-foreground underline decoration-primary">
        {mevcut === null ? "Not ekle" : "Notu düzenle"}
      </summary>
      <form action={eylem} className="mt-2 flex flex-col gap-2">
        <input type="hidden" name="uyari" value={uyariId} />
        <label htmlFor={alanKimligi} className="sr-only">
          Karar notu
        </label>
        <textarea
          // Kayıttan sonra alan notun son haliyle açılsın.
          key={`${sonuc.durum}-${varsayilan}`}
          id={alanKimligi}
          name="not"
          defaultValue={varsayilan}
          maxLength={KARAR_NOTU_EN_UZUN}
          aria-invalid={uyari !== null}
          aria-describedby={`${alanKimligi}-durum`}
          className={ALAN}
        />
        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={bekliyor}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-brand ps-3.5 pe-4 text-body-sm font-medium text-primary-foreground shadow-card transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-primary-hover disabled:translate-y-0 disabled:opacity-60 motion-reduce:transition-none"
          >
            <Ikon ad={bekliyor ? "yenile" : "tik"} className="size-4" />
            {bekliyor ? "Kaydediliyor…" : "Kaydet"}
          </button>
        </div>
        <div id={`${alanKimligi}-durum`} aria-live="polite">
          {uyari !== null && (
            <p
              role="alert"
              className="text-body-sm text-foreground nokta-destructive"
            >
              {uyari}
            </p>
          )}
          {hata !== null && (
            <p
              role="alert"
              className="text-body-sm text-foreground nokta-destructive"
            >
              {hata}
            </p>
          )}
          {(sonuc.durum === 401 || sonuc.durum === 403) && (
            <p
              role="alert"
              className="text-body-sm text-foreground nokta-destructive"
            >
              {sonuc.durum === 401
                ? "Kaydetmek için giriş yapın."
                : "403 Yetkisiz Erişim"}
            </p>
          )}
          {sonuc.durum === "kaydedildi" && (
            <p
              role="status"
              className="text-body-sm text-foreground nokta-success"
            >
              Karar notu kaydedildi.
            </p>
          )}
        </div>
      </form>
    </details>
  );
}
