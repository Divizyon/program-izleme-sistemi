"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";

import { SonGuncellemeBilgisi } from "@/components/SonGuncellemeBilgisi";
import type { SonGuncellemeVerisi } from "@/lib/son-guncelleme";
import {
  korunanIcerik,
  YENILEME_METINLERI,
  yenilemeGorunumu,
} from "@/lib/yenileme";

const DUGME_SINIFI =
  "inline-flex h-8 items-center justify-center rounded-sm bg-muted px-3 text-body-sm font-medium text-foreground hover:bg-muted-hover disabled:opacity-60";

/**
 * Ortak yenileme ve hata davranışı (T-52.2, AC-52.3, AC-58.4).
 *
 * Sunucu ekranı veriyi okur ve çizdiği içeriği `children` olarak verir;
 * okuma başarısızsa `hata` true ve `children` null olur. Bileşen son başarılı
 * içeriği tutar: "Yenile" ya da "Tekrar dene" sayfayı sunucudan yeniden ister
 * (router.refresh), istemci durumu korunduğu için başarısız yenilemede önceki
 * veri ekranda kalır. Önceki veri yoksa (ilk yükleme hatası) `bos` gösterilir;
 * bos içinde sayılar "—" yazılır.
 */
export function OrtakYenileme({
  hata,
  sonGuncelleme,
  children,
  bos,
  kaynak,
}: {
  /** Hata metninde geçen kaynak adı (ör. "Dijital Günlük", T-13.1). */
  kaynak?: string;
  hata: boolean;
  sonGuncelleme: SonGuncellemeVerisi;
  children: ReactNode | null;
  bos: ReactNode;
}) {
  const router = useRouter();
  const [yenileniyor, baslat] = useTransition();
  // Son başarılı içerik. Render sırasında güncellenir (önceki props'tan
  // türeyen durum): yeni içerik geldiyse onu, gelmediyse öncekini tutar.
  const [onceki, setOnceki] = useState<ReactNode | null>(children);
  const korunan = korunanIcerik(onceki, hata ? null : children);
  if (korunan !== onceki) setOnceki(korunan);

  const gorunum = yenilemeGorunumu(hata, korunan !== null, kaynak);
  const yenile = () => baslat(() => router.refresh());

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <SonGuncellemeBilgisi
            bilgi={sonGuncelleme}
            etiket={YENILEME_METINLERI.sonBasarili}
          />
          {sonGuncelleme.durum === "var" &&
            sonGuncelleme.sonuc === "partial" && (
              <p className="text-body-sm text-foreground nokta-warning">
                {YENILEME_METINLERI.kismi}
              </p>
            )}
        </div>
        {!gorunum.uyari && (
          <button
            type="button"
            onClick={yenile}
            disabled={yenileniyor}
            className={DUGME_SINIFI}
          >
            {yenileniyor
              ? YENILEME_METINLERI.yenileniyor
              : YENILEME_METINLERI.yenile}
          </button>
        )}
      </div>

      {gorunum.uyari && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-sm bg-destructive-subtle px-3 py-2"
        >
          <p className="text-body-md text-foreground nokta-destructive">
            {gorunum.uyari}
          </p>
          <button
            type="button"
            onClick={yenile}
            disabled={yenileniyor}
            className={DUGME_SINIFI}
          >
            {yenileniyor
              ? YENILEME_METINLERI.yenileniyor
              : YENILEME_METINLERI.tekrarDene}
          </button>
        </div>
      )}

      {gorunum.icerik === "bos" ? bos : korunan}
    </div>
  );
}
