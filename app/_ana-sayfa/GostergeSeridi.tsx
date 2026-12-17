import type { ReactNode } from "react";

import { anaSayfaDestekTalepleri } from "@/features/gunluk-aktiflik/ana-sayfa";
import { anaSayfaHaftalikDevam } from "@/features/haftalik-grafik/ana-sayfa";
import { formatDegisim, YON_IKONLARI } from "@/lib/degisim";
import { formatOran } from "@/lib/devam";
import { yanitSuresiMetni } from "@/lib/yanit-suresi";

/**
 * Ana sayfanın üstündeki gösterge şeridi (deneme/ui-ux): haftalık devam ve
 * destek ilk yanıtı bir bakışta (Sprint işleri ve Etkinlik plan uyumu
 * 15 Aralık'ta kaldırıldı; ikisi de aşağıdaki kartlarda var). Yeni hesap ya da okuma yok; kartların kullandığı aynı
 * (istek başına bir kez okunan) veri. Yetkisi olmayan role o gösterge
 * çizilmez; hiçbiri yoksa şerit hiç çizilmez.
 */
export async function GostergeSeridi() {
  const [devam, destek] = await Promise.all([
    anaSayfaHaftalikDevam(),
    anaSayfaDestekTalepleri(),
  ]);

  const kutular: ReactNode[] = [];

  if (devam.durum !== "yetkisiz") {
    kutular.push(
      <Gosterge key="devam" etiket="Haftalık devam">
        {devam.durum === "tamam" && devam.veriVar ? (
          <>
            <Deger>{formatOran(devam.son?.oran ?? null)}</Deger>
            {devam.degisim && (
              <Alt>
                <span
                  className={
                    devam.degisim.yon === "dusus"
                      ? "font-semibold text-foreground"
                      : undefined
                  }
                >
                  <span aria-hidden="true">
                    {YON_IKONLARI[devam.degisim.yon]}{" "}
                  </span>
                  {formatDegisim(devam.degisim)}
                </span>{" "}
                · önceki haftaya göre
              </Alt>
            )}
          </>
        ) : (
          <Bos hata={devam.durum === "hata"} />
        )}
      </Gosterge>,
    );
  }

  if (destek.durum !== "yetkisiz") {
    const toplam = destek.durum === "tamam" ? destek.gorunum.toplam : null;
    kutular.push(
      <Gosterge
        key="destek"
        etiket="Destek ilk yanıt"
        rozet={
          toplam && toplam.bekleyen > 0 ? (
            <Rozet ton="warning">{toplam.bekleyen} bekliyor</Rozet>
          ) : null
        }
      >
        {toplam && toplam.gelen > 0 ? (
          <>
            <Deger>{yanitSuresiMetni(toplam.ortalamaYanitMs)}</Deger>
            <Alt>Ortalama · program başından</Alt>
          </>
        ) : (
          <Bos hata={destek.durum === "hata"} />
        )}
      </Gosterge>,
    );
  }

  if (kutular.length === 0) return null;
  return (
    <section
      aria-label="Özet göstergeler"
      className="flex flex-col gap-3 *:flex-1"
    >
      {kutular}
    </section>
  );
}

export function Gosterge({
  etiket,
  rozet,
  children,
}: {
  etiket: string;
  rozet?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="cerceve-pano flex w-full flex-col gap-1 bg-card px-3.5 py-2.5 text-foreground motion-safe:animate-belir">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-label font-semibold text-muted-foreground">
          {etiket}
        </h2>
        {rozet}
      </div>
      {children}
    </div>
  );
}

function Deger({ children }: { children: ReactNode }) {
  return (
    <p className="font-heading text-heading-lg text-foreground tabular-nums">
      {children}
    </p>
  );
}

function Alt({ children }: { children: ReactNode }) {
  return <p className="text-label text-muted-foreground">{children}</p>;
}

function Rozet({
  ton,
  children,
}: {
  ton: "warning" | "success";
  children: ReactNode;
}) {
  return (
    <span
      className={`shrink-0 px-2.5 py-0.5 text-label font-semibold text-foreground tabular-nums ${
        ton === "warning" ? "bg-warning-subtle" : "bg-success-subtle"
      }`}
    >
      {children}
    </span>
  );
}

function Bos({ hata }: { hata: boolean }) {
  return (
    <p className="text-body-sm text-muted-foreground">
      {hata ? "Veri alınamadı." : "Henüz veri yok."}
    </p>
  );
}
