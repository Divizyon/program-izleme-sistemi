"use client";

import { useActionState } from "react";

import { Ikon } from "@/components/Ikon";
import {
  KRITIK_ESIK_EN_AZ,
  KRITIK_ESIK_EN_COK,
  type KritikEsik,
} from "@/lib/kritik-esik";

import { kritikEsigiKaydetEylemi } from "./actions";
import type { KaydetSonucu } from "./kaydet";

const ALAN =
  "h-10 w-28 rounded-full border border-border bg-card px-4 text-body-md text-foreground tabular-nums transition-colors duration-200 hover:bg-muted focus-visible:border-ring motion-reduce:transition-none";

const BASLANGIC: KaydetSonucu = { durum: "bos" };

/**
 * Kritik eşik formu (T-25.1). Doğrulama sunucuda (Server Action) yapılır;
 * geçersiz değerde uyarı alanın yanında görünür ve önceki değer korunur.
 * Alan type="text": tarayıcının sayı alanı "85,5" gibi değerleri sessizce
 * boşaltıp uyarıyı göstermeden gönderirdi.
 */
export function KritikEsikFormu({ mevcut }: { mevcut: KritikEsik }) {
  const [sonuc, eylem, bekliyor] = useActionState(
    kritikEsigiKaydetEylemi,
    BASLANGIC,
  );
  const uyari = sonuc.durum === "uyari" ? sonuc.uyari : null;
  const varsayilanDeger =
    sonuc.durum === "uyari" ? sonuc.girilen : String(mevcut);

  return (
    <form action={eylem} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 text-body-sm font-medium text-muted-foreground">
          Kritik eşik (%)
          <input
            // Kayıttan sonra alan yeni değerle açılsın.
            key={`${sonuc.durum}-${varsayilanDeger}`}
            name="esik"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            defaultValue={varsayilanDeger}
            aria-invalid={uyari !== null}
            aria-describedby="esik-aciklama esik-uyari"
            className={ALAN}
          />
        </label>
        <button
          type="submit"
          disabled={bekliyor}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand ps-4 pe-5 text-body-md font-medium text-primary-foreground shadow-card transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-primary-hover active:translate-y-0 disabled:opacity-60 disabled:hover:translate-y-0 motion-reduce:transition-none"
        >
          <Ikon ad="tik" />
          {bekliyor ? "Kaydediliyor…" : "Kaydet"}
        </button>
      </div>
      <p id="esik-aciklama" className="text-body-sm text-muted-foreground">
        {KRITIK_ESIK_EN_AZ} ile {KRITIK_ESIK_EN_COK} arasında bir tam sayı.
      </p>
      <div id="esik-uyari" aria-live="polite">
        {uyari !== null && (
          <p
            role="alert"
            className="text-body-md text-foreground nokta-destructive"
          >
            {uyari}
          </p>
        )}
        {sonuc.durum === "hata" && (
          <p
            role="alert"
            className="text-body-md text-foreground nokta-destructive"
          >
            {sonuc.mesaj}
          </p>
        )}
        {(sonuc.durum === 401 || sonuc.durum === 403) && (
          <p
            role="alert"
            className="text-body-md text-foreground nokta-destructive"
          >
            {sonuc.durum === 401
              ? "Kaydetmek için giriş yapın."
              : "403 Yetkisiz Erişim"}
          </p>
        )}
        {sonuc.durum === "kaydedildi" && (
          <p
            role="status"
            className="text-body-md text-foreground nokta-success"
          >
            Kritik eşik %{sonuc.deger} olarak kaydedildi. Durum etiketleri yeni
            eşikle hesaplanıyor.
          </p>
        )}
      </div>
    </form>
  );
}
