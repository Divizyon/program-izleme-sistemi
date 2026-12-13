"use client";

import Link from "next/link";

import {
  filtreyiDegistir,
  ortakFiltreSorgusu,
  type OrtakFiltre,
} from "@/lib/ortak-filtre";

import { useGuncelFiltre } from "./useGuncelFiltre";

/**
 * "Yalnızca Kritik Durumdakileri Göster" · T-28.1 (US-28). Tek tıklık filtre;
 * açıkken Kritik ve Sınırda satırlar kalır. Durum adreste tutulur
 * (?devam=kritik, T-35.0); diğer filtreler korunur. Bağlantı olduğu için
 * JavaScript gerektirmez; varken tam sayfa yüklemesi yapmaz (next/link, T-0.18). Tarayıcıda değişen sıralamayı taşır (T-0.16).
 */
export function KritikFiltresiDugmesi({
  filtre: sunucuFiltresi,
}: {
  filtre: OrtakFiltre;
}) {
  const filtre = useGuncelFiltre(sunucuFiltresi);
  const acik = filtre.devamFiltresi;
  const sorgu = ortakFiltreSorgusu(
    filtreyiDegistir(filtre, { devamFiltresi: !acik }),
  );
  return (
    <Link
      href={sorgu === "" ? "?" : `?${sorgu}`}
      scroll={false}
      prefetch={false}
      className={
        acik
          ? "inline-flex h-8 items-center justify-center gap-1 rounded-sm bg-primary px-3 text-body-md font-medium text-primary-foreground hover:bg-primary-hover"
          : "inline-flex h-8 items-center justify-center gap-1 rounded-sm bg-muted px-3 text-body-md font-medium text-foreground hover:bg-muted-hover"
      }
    >
      {acik && <span aria-hidden="true">✓</span>}
      Yalnızca Kritik Durumdakileri Göster
      <span className="sr-only">
        {acik ? " (açık, kapatmak için seçin)" : " (kapalı)"}
      </span>
    </Link>
  );
}
