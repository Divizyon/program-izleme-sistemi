import { redirect } from "next/navigation";

import { degerlendirmeAdresi } from "@/lib/degerlendirme-sayfalari";

// Animasyon programının ayrı bir sayfası henüz yok; eski adres boş ekran yerine
// değerlendirme sonuçlarını açar (Sıla Aktaş, 23 Aralık).
export default function Page() {
  redirect(degerlendirmeAdresi("animasyon", "genel"));
}
