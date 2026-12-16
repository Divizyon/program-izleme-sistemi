import Link from "next/link";

import { Ikon } from "@/components/Ikon";

/**
 * "Özete dön" bağlantısı (E8-T10, IZL-US8.3.1). Adres `guvenliGeriAdresi()`
 * ile doğrulanmış olmalıdır (lib/geri-adresi.ts); null ise (adreste geçerli
 * `geri` yok, ör. menüden açılmış) hiçbir şey çizilmez. Görünüm, ekranlardaki
 * diğer geri bağlantılarıyla aynıdır ("Ekip listesine dön" gibi).
 */
export function OzeteDon({ adres }: { adres: string | null }) {
  if (adres === null) return null;
  return (
    <Link
      href={adres}
      data-ozete-don
      className="group/geri inline-flex w-fit items-center gap-1.5 py-1 text-body-sm text-muted-foreground transition-colors duration-200 hover:text-foreground motion-reduce:transition-none"
    >
      <Ikon
        ad="ok"
        className="size-4 rotate-180 transition-transform duration-200 ease-out group-hover/geri:-translate-x-0.5 motion-reduce:transition-none"
      />
      Özete dön
    </Link>
  );
}
