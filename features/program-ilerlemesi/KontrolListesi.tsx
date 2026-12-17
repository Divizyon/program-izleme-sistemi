import Link from "next/link";

import { BOLUM_BASLIGI, KUTU } from "@/components/gorunum";
import type { EkipSatiri } from "@/lib/program-ilerlemesi-secimi";
import { uyarilariOku } from "@/lib/supabase/uyari-deposu";

import {
  kontrolListesi,
  KONTROL_LISTESI_METINLERI as M,
} from "./kontrol-listesi";

/**
 * Kontrol listesi (E6-T06 · F6.2 AC-04, AC-05): açık "İlerleme yok" uyarıları
 * ve karar notundan "Kontrol edildi" durumu. Uyarı izni yoksa görünmez.
 * Not ekleme ve düzenleme Uyarılar ekranında (Epic 7 karar notu); uyarı
 * kapanınca satır buradan düşer, notu "Geçmiş uyarılar"da kalır.
 */
export async function KontrolListesi({
  ekipler,
}: {
  ekipler: readonly EkipSatiri[];
}) {
  const liste = kontrolListesi(
    await uyarilariOku(),
    new Map(ekipler.map((e) => [String(e.id), e.ad])),
  );
  if (liste.durum === "gizli") return null;

  return (
    <section
      aria-labelledby="kontrol-listesi-baslik"
      className={`${KUTU} flex flex-col gap-4`}
    >
      <h2 id="kontrol-listesi-baslik" className={BOLUM_BASLIGI}>
        {M.baslik}
      </h2>
      {liste.durum === "hata" ? (
        <p role="alert" className="text-body-md text-foreground">
          {M.okunamadi}
        </p>
      ) : liste.durum === "tur_kapali" ? (
        <p className="text-body-md text-foreground nokta-warning">
          {M.turKapali}
        </p>
      ) : liste.satirlar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">{M.bos}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {liste.satirlar.map((s) => (
            <li
              key={s.id}
              className="flex flex-col gap-1 border-b border-border pb-3 last:border-b-0 last:pb-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-body-md font-medium text-foreground">
                  {s.konu}
                </span>
                <span
                  className={`text-body-sm text-foreground ${s.kontrolEdildi ? "nokta-success" : "nokta-warning"}`}
                >
                  {s.kontrolEdildi ? M.kontrolEdildi : M.kontrolEdilmedi}
                </span>
              </div>
              <p className="text-body-sm text-muted-foreground">{s.aciklama}</p>
              {s.not && (
                <p className="text-body-sm whitespace-pre-line text-foreground">
                  {s.not}
                </p>
              )}
              <Link
                href={s.uyarilarAdresi}
                className="text-body-sm font-medium text-foreground underline decoration-primary"
              >
                {s.kontrolEdildi
                  ? "Notu düzenle"
                  : "Kontrol edildi olarak işaretle"}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
