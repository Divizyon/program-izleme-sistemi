import "server-only";

import { istanbulGunu } from "@/lib/devam";

import type { EkipOzetiGirdisi } from "./ozet";

// Ekip özet tablosunun verisi.
//
// Katılım Program İzleme'de tutulmaz, Dijital Günlük'ten etkinlik bazında
// okunur (PO kararı, 6 Aralık; pizle_gunluk_v1). AGENTS.md'ye göre görünüm
// yalnızca service_role'e açık; sunucuda, server-only bir dosyada okunur ve
// önce rol getUser() + ortak.has_permission ile kontrol edilir. Ekipler ve
// üyeler (joined_on, aktiflik) ortak.squads / ortak.squad_members'tan gelir.
//
// Görünüm dev'de henüz yok; bağlama T-1.1 ("Dijital Günlük'ten katılım
// durumunu oku") ile yapılacak. O zamana kadar ekip listesi boş döner, ekran
// "Henüz devam verisi yok." gösterir. Direktörlük toplu görünümü (T-23.1) de
// aynı şekilde bekliyor.

/** Veri okunamazsa null; ekran bunu söyler. */
export async function ekipOzetiVerisiniOku(): Promise<EkipOzetiGirdisi | null> {
  return {
    ekipler: [],
    devam: { etkinlikler: [], kayitlar: [], bugun: istanbulGunu(new Date()) },
  };
}
