import { SAYI_YOK } from "@/lib/yenileme";

/**
 * İlk yükleme hatasında (önceki veri yok) tablonun yerinde duran boş hâl:
 * sayılar "—" (T-52.2, AC-52.3).
 */
export function IlkYuklemeHatasi({ metin }: { metin: string }) {
  return (
    <p className="text-body-md text-muted-foreground">
      {metin}: {SAYI_YOK}
    </p>
  );
}
