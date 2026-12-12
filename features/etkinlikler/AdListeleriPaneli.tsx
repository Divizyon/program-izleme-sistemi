"use client";

import { useEffect, useState } from "react";

import { AdListeleriBolumu } from "./AdListeleri";
import {
  AD_LISTESI_METINLERI,
  AD_LISTESI_UYARILARI,
  type AdListeleri,
} from "./ad-listeleri";

// Etkinlik detay panelindeki ad listeleri · E10-T04. Panel bir etkinlik için
// açıldığında listeler sunucudan istenir; sunucu rolü kontrol eder, erişim
// kaydını yazar ve ancak ondan sonra adları verir. Kayıt yazılamazsa liste
// açılmaz, ekran nedenini yazar. Etkinlik değişince bileşen yeniden kurulur
// (`key`), her açılış ayrı bir istektir.

type Durum =
  | { tur: "yukleniyor" }
  | { tur: "tamam"; listeler: AdListeleri }
  | { tur: "hata"; metin: string };

export function AdListeleriPaneli({ etkinlikId }: { etkinlikId: string }) {
  const [durum, setDurum] = useState<Durum>({ tur: "yukleniyor" });

  useEffect(() => {
    const iptal = new AbortController();
    fetch(`/etkinlikler/${encodeURIComponent(etkinlikId)}/ad-listeleri`, {
      cache: "no-store",
      signal: iptal.signal,
    })
      .then(async (cevap) => {
        if (cevap.status === 200) {
          setDurum({
            tur: "tamam",
            listeler: (await cevap.json()) as AdListeleri,
          });
          return;
        }
        setDurum({
          tur: "hata",
          metin:
            AD_LISTESI_UYARILARI[cevap.status] ?? AD_LISTESI_METINLERI.hata,
        });
      })
      .catch(() => {
        if (!iptal.signal.aborted) {
          setDurum({ tur: "hata", metin: AD_LISTESI_METINLERI.hata });
        }
      });
    return () => iptal.abort();
  }, [etkinlikId]);

  if (durum.tur === "yukleniyor") {
    return (
      <p role="status" className="text-body-sm text-muted-foreground">
        {AD_LISTESI_METINLERI.yukleniyor}
      </p>
    );
  }
  if (durum.tur === "hata") {
    return (
      <p role="alert" className="text-body-md text-foreground">
        {durum.metin}
      </p>
    );
  }
  return <AdListeleriBolumu listeler={durum.listeler} />;
}
