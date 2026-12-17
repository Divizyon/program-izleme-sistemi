import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { ARSIV_PARAMETRELERI } from "@/features/raporlar/arsiv";
import { RaporlarEkrani } from "@/features/raporlar/RaporlarEkrani";

export const metadata: Metadata = {
  title: "Raporlar · Program İzleme Sistemi",
};

// Ay (?ay=) ve sprint (?sprint=) adresten okunur ve ekran oturuma bağlıdır; bu yüzden istek
// anında, Suspense içinde çizilir.
export default function Page(props: PageProps<"/raporlar">) {
  return (
    <Suspense fallback={<EkranIskeleti tur="tablo" />}>
      <Ekran searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Ekran({
  searchParams,
}: Pick<PageProps<"/raporlar">, "searchParams">) {
  const p = await searchParams;
  return (
    <RaporlarEkrani
      ay={p.ay}
      sprint={p.sprint}
      arsiv={{
        tur: p[ARSIV_PARAMETRELERI.tur],
        donem: p[ARSIV_PARAMETRELERI.donem],
        kayit: p[ARSIV_PARAMETRELERI.kayit],
      }}
    />
  );
}
