"use client";

import { useActionState } from "react";

import { esikMetni } from "@/lib/yetkinlik-esigi";

import { yetkinlikEsiginiKaydetEylemi } from "./actions";
import type { EsikKaydetSonucu } from "./kaydet";

const ALAN =
  "w-20 rounded-sm border-2 border-border bg-muted px-2 py-1 text-body-md text-foreground tabular-nums focus-visible:border-ring";

const BASLANGIC: EsikKaydetSonucu = { durum: "bos" };

/**
 * Bir yetkinliğin eşik formu (E5-T06). Doğrulama sunucuda (Server Action);
 * geçersiz değerde uyarı alanın yanında görünür, önceki eşik korunur.
 * Alan type="text": "0,25" gibi değerler sayı alanında sessizce boşalırdı.
 */
export function EsikFormu({
  yetkinlikId,
  yetkinlikAdi,
  mevcut,
}: {
  yetkinlikId: string;
  yetkinlikAdi: string;
  mevcut: number;
}) {
  const [sonuc, eylem, bekliyor] = useActionState(
    yetkinlikEsiginiKaydetEylemi,
    BASLANGIC,
  );
  const uyari = sonuc.durum === "uyari" ? sonuc.uyari : null;
  const deger = sonuc.durum === "uyari" ? sonuc.girilen : esikMetni(mevcut);
  const uyariId = `esik-uyari-${yetkinlikId}`;

  return (
    <form action={eylem} className="flex flex-col gap-1">
      <input type="hidden" name="yetkinlik" value={yetkinlikId} />
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor={`esik-${yetkinlikId}`}>
          {yetkinlikAdi} eşiği
        </label>
        <input
          id={`esik-${yetkinlikId}`}
          // Kayıttan sonra alan yeni değerle açılsın.
          key={`${sonuc.durum}-${deger}`}
          name="esik"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          defaultValue={deger}
          aria-invalid={uyari !== null}
          aria-describedby={uyariId}
          className={ALAN}
        />
        <button
          type="submit"
          disabled={bekliyor}
          className="inline-flex h-8 items-center justify-center rounded-sm bg-primary px-3 text-body-md text-primary-foreground hover:bg-primary-hover font-medium disabled:opacity-60"
        >
          {bekliyor ? "Kaydediliyor…" : "Kaydet"}
          <span className="sr-only">: {yetkinlikAdi}</span>
        </button>
      </div>
      <div id={uyariId} aria-live="polite">
        {uyari !== null && (
          <p
            role="alert"
            className="text-body-sm text-foreground nokta-destructive"
          >
            {uyari}
          </p>
        )}
        {sonuc.durum === "hata" && (
          <p
            role="alert"
            className="text-body-sm text-foreground nokta-destructive"
          >
            {sonuc.mesaj}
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
            Eşik {esikMetni(sonuc.deger)} olarak kaydedildi. İşaretler yeni
            eşikle hesaplanıyor.
          </p>
        )}
      </div>
    </form>
  );
}
