"use client";

import Link from "next/link";

import {
  filtreyiDegistir,
  ortakFiltreSorgusu,
  type OrtakFiltre,
} from "@/lib/ortak-filtre";

import { Ikon } from "./Ikon";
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
      className={dugmeSinifi(acik)}
    >
      <KritikFiltresiIcerigi acik={acik} />
    </Link>
  );
}

function dugmeSinifi(acik: boolean): string {
  return `group/filtre inline-flex h-9 items-center justify-center gap-2 ps-3 pe-4 text-body-md font-medium transition-[background-color,translate,box-shadow] duration-200 ease-out hover:-translate-y-px active:translate-y-0 motion-reduce:transition-none ${
    acik
      ? "bg-secili text-secili-yazi shadow-card hover:bg-secili-2"
      : "border border-border bg-card text-foreground hover:bg-muted hover:shadow-card"
  }`;
}

function KritikFiltresiIcerigi({ acik }: { acik: boolean }) {
  return (
    <>
      <span
        className={`flex size-5 items-center justify-center transition-colors duration-200 ${
          acik
            ? "bg-secili-yazi text-secili"
            : "bg-muted text-muted-foreground group-hover/filtre:bg-card group-hover/filtre:text-foreground"
        }`}
      >
        <Ikon ad={acik ? "tik" : "filtre"} className="size-3" />
      </span>
      Yalnızca Kritik Durumdakileri Göster
      <span className="sr-only">
        {acik ? " (açık, kapatmak için seçin)" : " (kapalı)"}
      </span>
    </>
  );
}

/** Ekran yüklenirken aynı düğme (kapalı hâli), tıklanmaz. */
export function KritikFiltresiIskeleti() {
  return (
    <span aria-hidden="true" className={dugmeSinifi(false)}>
      <KritikFiltresiIcerigi acik={false} />
    </span>
  );
}
