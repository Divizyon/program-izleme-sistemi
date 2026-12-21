import { redirect } from "next/navigation";

// Selçuk, 20 Ara: Direktörlük Özeti artık açılış panosu (/). Eski aylık
// özet ekranı (features/direktorluk-ozeti) menüden kalktı; zil, rapor ve kart
// bağlantıları kırılmasın diye bu adres /'e yönlenir.
export default function Page() {
  redirect("/");
}
