"use client";

import { useActionState } from "react";

import { Ikon } from "@/components/Ikon";
import type { AyarKaydetSonucu } from "@/lib/uyari-ayarlari";

import { uyariAyariniKaydetEylemi } from "./actions";

const BASLANGIC: AyarKaydetSonucu = { durum: "bos" };

const ALAN =
  "h-10 w-28 rounded-full border border-border bg-card px-4 text-body-md text-foreground tabular-nums transition-colors duration-200 hover:bg-muted focus-visible:border-ring motion-reduce:transition-none";

const ANA_DUGME =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand ps-4 pe-5 text-body-md font-medium text-primary-foreground shadow-card transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-primary-hover active:translate-y-0 disabled:opacity-60 disabled:hover:translate-y-0 motion-reduce:transition-none";

const IKINCIL_DUGME =
  "inline-flex h-9 items-center justify-center gap-2 rounded-full border border-border bg-card px-4 text-body-sm font-medium text-foreground transition-[background-color,translate] duration-200 ease-out hover:-translate-y-px hover:bg-muted active:translate-y-0 disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none";

function SonucMetni({ sonuc }: { sonuc: AyarKaydetSonucu }) {
  if (sonuc.durum === "bos") return null;
  if (sonuc.durum === "kaydedildi") {
    return (
      <p role="status" className="text-body-sm text-foreground nokta-success">
        {sonuc.mesaj}
      </p>
    );
  }
  const metin =
    sonuc.durum === "uyari"
      ? sonuc.uyari
      : sonuc.durum === "hata"
        ? sonuc.mesaj
        : sonuc.durum === 401
          ? "Kaydetmek için giriş yapın."
          : "403 Yetkisiz Erişim";
  return (
    <p role="alert" className="text-body-sm text-foreground nokta-destructive">
      {metin}
    </p>
  );
}

/** Türü aç / kapat (AC-06.1–06.3). */
export function TurAcKapat({
  tur,
  ad,
  acik,
  duzenlenebilir,
}: {
  tur: string;
  ad: string;
  acik: boolean;
  duzenlenebilir: boolean;
}) {
  const [sonuc, eylem, bekliyor] = useActionState(
    uyariAyariniKaydetEylemi,
    BASLANGIC,
  );
  return (
    <form action={eylem} className="flex flex-col items-start gap-1.5">
      <input type="hidden" name="islem" value="ac_kapat" />
      <input type="hidden" name="tur" value={tur} />
      <input type="hidden" name="acik" value={acik ? "false" : "true"} />
      <div className="flex items-center gap-3">
        <span
          className={`text-body-sm font-medium text-foreground ${
            acik ? "nokta-success" : "nokta-notr"
          }`}
        >
          {acik ? "Açık" : "Kapalı"}
        </span>
        {duzenlenebilir && (
          <button
            type="submit"
            disabled={bekliyor}
            aria-label={`${ad} türünü ${acik ? "kapat" : "aç"}`}
            className={IKINCIL_DUGME}
          >
            {bekliyor ? "Kaydediliyor…" : acik ? "Kapat" : "Aç"}
          </button>
        )}
      </div>
      <div aria-live="polite">
        <SonucMetni sonuc={sonuc} />
      </div>
    </form>
  );
}

/**
 * Düzenlenebilir eşik (AC-07.1–07.7). Doğrulama sunucuda; geçersiz değerde
 * uyarı alanın yanında görünür ve önceki değer korunur. "Varsayılana dön"
 * aynı formun ikinci gönder düğmesidir (islem alanı düğmeden gelir).
 * Alan type="text": tarayıcının sayı alanı "12,5" gibi değerleri sessizce
 * boşaltırdı.
 */
export function EsikFormu({
  kimlik,
  tur,
  ad,
  deger,
  varsayilanMetni,
  aralikMetni,
  islem,
  varsayilanIslem,
  duzenlenebilir,
}: {
  kimlik: string;
  tur?: string;
  ad: string;
  deger: number;
  varsayilanMetni: string;
  aralikMetni: string;
  islem: "esik" | "devam_esik";
  varsayilanIslem: "varsayilan" | "devam_varsayilan";
  duzenlenebilir: boolean;
}) {
  const [sonuc, eylem, bekliyor] = useActionState(
    uyariAyariniKaydetEylemi,
    BASLANGIC,
  );
  const uyari = sonuc.durum === "uyari";
  const alanDegeri = uyari ? sonuc.girilen : String(deger);
  const aciklama = `${kimlik}-aciklama`;
  const geriBildirim = `${kimlik}-sonuc`;

  return (
    <form action={eylem} className="flex flex-col gap-2">
      {tur && <input type="hidden" name="tur" value={tur} />}
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 text-body-sm font-medium text-muted-foreground">
          {ad}
          <input
            // Kayıttan sonra alan yeni değerle açılsın.
            key={`${sonuc.durum}-${alanDegeri}`}
            name="deger"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            defaultValue={alanDegeri}
            readOnly={!duzenlenebilir}
            aria-invalid={uyari}
            aria-describedby={`${aciklama} ${geriBildirim}`}
            className={ALAN}
          />
        </label>
        {duzenlenebilir && (
          <>
            <button
              type="submit"
              name="islem"
              value={islem}
              disabled={bekliyor}
              className={ANA_DUGME}
            >
              <Ikon ad="tik" />
              {bekliyor ? "Kaydediliyor…" : "Kaydet"}
            </button>
            <button
              type="submit"
              name="islem"
              value={varsayilanIslem}
              disabled={bekliyor}
              className={IKINCIL_DUGME}
            >
              Varsayılana dön
            </button>
          </>
        )}
      </div>
      <p id={aciklama} className="text-body-sm text-muted-foreground">
        {aralikMetni} Varsayılan: {varsayilanMetni}.
      </p>
      <div id={geriBildirim} aria-live="polite">
        <SonucMetni sonuc={sonuc} />
      </div>
    </form>
  );
}
