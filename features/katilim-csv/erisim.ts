import type { ErisimDurumu, Oturum } from "@/lib/yetki";

// CSV yükleme ekranı, şablon indirme ve yükleme işlemi aynı kontrolden geçer.
//
// Ekran kimseye açık değil (Selçuk, 7 Aralık). PO katılımın Dijital Günlük'ten
// okunmasına karar verdi; T-1.3 ve T-1.4 silindi. Kural: kapsam daralınca
// merge olmuş kod geri alınmaz, gösterim daraltılır. Bu yüzden kod duruyor ama
// rol matrisinde (lib/yetki.ts) ekran yok ve her oturuma 403 dönüyor.

export function csvYuklemeErisimi(oturum: Oturum): ErisimDurumu {
  return oturum === null ? 401 : 403;
}
