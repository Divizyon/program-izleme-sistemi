"use client";

import { useActionState } from "react";

import { Ikon } from "@/components/Ikon";
import { URUN_HEDEFI_ARALIGI, type UrunHedefi } from "@/lib/urun-hedefi";

import { urunHedefiniKaydetEylemi } from "./actions";
import type { KaydetSonucu } from "./kaydet";
import { DUGME_BIRINCIL } from "@/components/gorunum";

const ALAN =
  "h-10 w-32 border border-border bg-card px-4 text-body-md text-foreground tabular-nums focus-visible:border-ring";

const BASLANGIC: KaydetSonucu = { durum: "bos" };

/**
 * Ürün hedefi formu (E6-T09). Doğrulama sunucuda (Server Action) yapılır;
 * geçersiz değerde uyarı alanın yanında görünür ve önceki hedef korunur.
 * Alan type="text": tarayıcının sayı alanı "2,5" gibi değerleri sessizce
 * boşaltıp uyarıyı göstermeden gönderirdi (kritik eşik formuyla aynı).
 */
export function UrunHedefiFormu({
  programAnahtari,
  mevcut,
}: {
  /** Program döneminin anahtarı: zincirin ilk iterasyonu. */
  programAnahtari: number;
  mevcut: UrunHedefi | null;
}) {
  const [sonuc, eylem, bekliyor] = useActionState(
    urunHedefiniKaydetEylemi,
    BASLANGIC,
  );
  const uyari = sonuc.durum === "uyari" ? sonuc.uyari : null;
  const varsayilanDeger =
    sonuc.durum === "uyari"
      ? sonuc.girilen
      : mevcut === null
        ? ""
        : String(mevcut);

  return (
    <form action={eylem} className="flex flex-col gap-3">
      <input type="hidden" name="program" value={programAnahtari} />
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 text-label text-muted-foreground">
          Ürün hedefi (adet)
          <input
            // Kayıttan sonra alan yeni değerle açılsın.
            key={`${programAnahtari}-${sonuc.durum}-${varsayilanDeger}`}
            name="hedef"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            defaultValue={varsayilanDeger}
            aria-invalid={uyari !== null}
            aria-describedby="hedef-aciklama hedef-uyari"
            className={ALAN}
          />
        </label>
        <button type="submit" disabled={bekliyor} className={DUGME_BIRINCIL}>
          <Ikon ad={bekliyor ? "yenile" : "tik"} className="size-4" />
          {bekliyor ? "Kaydediliyor…" : mevcut === null ? "Kaydet" : "Güncelle"}
        </button>
      </div>
      <p id="hedef-aciklama" className="text-body-sm text-muted-foreground">
        {URUN_HEDEFI_ARALIGI} bir tam sayı.
      </p>
      <div id="hedef-uyari" aria-live="polite">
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
            Ürün hedefi {sonuc.deger} olarak kaydedildi.
          </p>
        )}
      </div>
    </form>
  );
}
