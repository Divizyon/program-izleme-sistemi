"use client";

import Link from "next/link";

import { sifirlaGorunurMu, sifirlamaSorgusu } from "@/lib/filtreleri-sifirla";
import type { OrtakFiltre } from "@/lib/ortak-filtre";

import { Ikon } from "./Ikon";
import { useGuncelFiltre } from "./useGuncelFiltre";

/**
 * 'Filtreleri Sıfırla' · T-38.1 (AC-38.1, AC-38.2). Filtre çubuğunda yalnızca
 * bir filtre varsayılandan farklıysa görünür. Tıklanınca ekip, tarih ve devam
 * filtresi varsayılana döner; adres değiştiği için veri sunucuda yeniden
 * okunur. Bağlantı olduğu için JavaScript gerektirmez; varken tam sayfa
 * yüklemesi yapmaz (next/link, T-0.18). Sıralama korunur;
 * tarayıcıda değiştiyse güncel hâli (T-0.16).
 */
export function FiltreleriSifirla({
  filtre,
  gorunur = sifirlaGorunurMu(filtre),
}: {
  filtre: OrtakFiltre;
  /** Verilmezse T-38.1 kuralı; ekran başka bir kural verebilir (ör. T-39.1). */
  gorunur?: boolean;
}) {
  const guncel = useGuncelFiltre(filtre);
  if (!gorunur) return null;
  const sorgu = sifirlamaSorgusu(guncel);
  return <SifirlamaBaglantisi href={sorgu === "" ? "?" : `?${sorgu}`} />;
}

/**
 * 'Filtreleri Sıfırla' bağlantısının görünümü. Ortak filtreyi kullanmayan
 * ekranlar (ör. Uyarılar) kendi sıfırlama adresiyle kullanır.
 */
export function SifirlamaBaglantisi({ href }: { href: string }) {
  return (
    <Link
      href={href}
      scroll={false}
      prefetch={false}
      className="group/sifirla inline-flex h-10 items-center justify-center gap-2 ps-3.5 pe-4 text-body-md font-medium text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground motion-reduce:transition-none"
    >
      <span className="transition-transform duration-300 ease-out group-hover/sifirla:rotate-90 motion-reduce:transition-none">
        <Ikon ad="kapat" />
      </span>
      Filtreleri Sıfırla
    </Link>
  );
}
