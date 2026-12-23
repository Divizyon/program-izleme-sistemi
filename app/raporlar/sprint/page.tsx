import { redirect } from "next/navigation";
import { Suspense } from "react";

import { EKRANLAR } from "@/lib/yetki";

// Sprint raporu Yazılım Programı › Program Raporu oldu (Sıla Aktaş, 23 Aralık
// 2026); eski bağlantılar seçili sprintle oraya gider.
export default function Page(props: PageProps<"/raporlar/sprint">) {
  return (
    <Suspense>
      <Yonlendir searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Yonlendir({
  searchParams,
}: Pick<PageProps<"/raporlar/sprint">, "searchParams">): Promise<never> {
  const { sprint } = await searchParams;
  const { adres } = EKRANLAR.program_raporu;
  redirect(
    typeof sprint === "string"
      ? `${adres}?${new URLSearchParams({ sprint })}`
      : adres,
  );
}
