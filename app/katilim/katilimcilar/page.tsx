import { redirect } from "next/navigation";

import { EKRANLAR } from "@/lib/yetki";

// "Katılım" ekranı kalktı (Sıla Aktaş, 22 Aralık 2026); eski bağlantılar
// katılımcı listesine gider. Kişi ayrıntısı ([id]) yerinde duruyor.
export default function Page() {
  redirect(EKRANLAR.katilimci_tum_listesi.adres);
}
