"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";

import { Ikon } from "@/components/Ikon";
import { SonGuncellemeBilgisi } from "@/components/SonGuncellemeBilgisi";
import type { ClickUpUyarisi } from "@/lib/clickup-guncelleme-uyarisi";
import type { SonGuncellemeVerisi } from "@/lib/son-guncelleme";
import {
  korunanIcerik,
  YENILEME_METINLERI,
  yenilemeGorunumu,
} from "@/lib/yenileme";

const DUGME_SINIFI =
  "group/yenile inline-flex h-9 items-center justify-center gap-2 rounded-full border border-border bg-card ps-3 pe-4 text-body-sm font-medium text-foreground transition-[background-color,translate,box-shadow] duration-200 ease-out hover:-translate-y-px hover:bg-muted hover:shadow-card active:translate-y-0 disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none";

/** Yenile ikonu: fare üstündeyken yarım tur döner, yenilenirken sürekli. */
function YenileIkonu({ donuyor }: { donuyor: boolean }) {
  return (
    <span
      className={`text-muted-foreground transition-transform duration-500 ease-out group-hover/yenile:rotate-180 motion-reduce:transition-none ${
        donuyor ? "motion-safe:animate-spin" : ""
      }`}
    >
      <Ikon ad="yenile" />
    </span>
  );
}

/**
 * Ortak yenileme ve hata davranışı (T-52.2, AC-52.3, AC-58.4).
 *
 * Sunucu ekranı veriyi okur ve çizdiği içeriği `children` olarak verir;
 * okuma başarısızsa `hata` true ve `children` null olur. Bileşen son başarılı
 * içeriği tutar: "Yenile" ya da "Tekrar dene" sayfayı sunucudan yeniden ister
 * (router.refresh), istemci durumu korunduğu için başarısız yenilemede önceki
 * veri ekranda kalır. Önceki veri yoksa (ilk yükleme hatası) `bos` gösterilir;
 * bos içinde sayılar "—" yazılır.
 *
 * `kaynakUyarisi` yalnızca ClickUp verisi gösteren ekranlarda verilir
 * (E4-T08): son ClickUp senkronu başarısızsa ya da kısmiyse uyarı çıkar ve
 * genel kısmi metninin yerini alır. Verilmezse davranış değişmez.
 */
export function OrtakYenileme({
  hata,
  sonGuncelleme,
  children,
  bos,
  kaynak,
  kaynakUyarisi,
}: {
  /** Hata metninde geçen kaynak adı (ör. "Dijital Günlük", T-13.1). */
  kaynak?: string;
  hata: boolean;
  sonGuncelleme: SonGuncellemeVerisi;
  children: ReactNode | null;
  bos: ReactNode;
  /** Son ClickUp senkronunun uyarısı (E4-T08); yalnızca ClickUp ekranları. */
  kaynakUyarisi?: ClickUpUyarisi;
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
          {kaynakUyarisi === undefined
            ? sonGuncelleme.durum === "var" &&
              sonGuncelleme.sonuc === "partial" && (
                <p className="text-body-sm text-foreground nokta-warning">
                  {YENILEME_METINLERI.kismi}
                </p>
              )
            : kaynakUyarisi.tur !== "yok" && (
                <p
                  role="status"
                  className={`text-body-sm text-foreground ${
                    kaynakUyarisi.tur === "basarisiz"
                      ? "nokta-destructive"
                      : "nokta-warning"
                  }`}
                >
                  {kaynakUyarisi.metin}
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
            <YenileIkonu donuyor={yenileniyor} />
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
            <YenileIkonu donuyor={yenileniyor} />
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
