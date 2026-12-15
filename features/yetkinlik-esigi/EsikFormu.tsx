"use client";

import { useActionState } from "react";

import { Ikon } from "@/components/Ikon";
import { esikMetni } from "@/lib/yetkinlik-esigi";

import { yetkinlikEsiginiKaydetEylemi } from "./actions";
import type { EsikKaydetSonucu } from "./kaydet";

const ALAN =
  "h-10 w-24 rounded-full border border-border bg-card px-4 text-body-md text-foreground tabular-nums transition-colors duration-200 ease-out hover:bg-muted focus-visible:border-ring aria-invalid:border-destructive motion-reduce:transition-none";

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
    <form action={eylem} className="flex flex-col gap-1.5">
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
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand ps-4 pe-5 text-body-md font-medium text-primary-foreground shadow-card transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-primary-hover active:translate-y-0 disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none"
        >
          {!bekliyor && <Ikon ad="tik" />}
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
