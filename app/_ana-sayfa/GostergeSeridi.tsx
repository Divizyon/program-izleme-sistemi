import type { ReactNode } from "react";

import { anaSayfaEtkinlikleri } from "@/features/etkinlikler/ana-sayfa";
import { ayBasligi } from "@/features/etkinlikler/etkinlikler";
import { anaSayfaDestekTalepleri } from "@/features/gunluk-aktiflik/ana-sayfa";
import { anaSayfaHaftalikDevam } from "@/features/haftalik-grafik/ana-sayfa";
import {
  anaSayfaIlerlemesi,
  sprintIsOzeti,
} from "@/features/program-ilerlemesi/ana-sayfa";
import { formatDegisim, YON_IKONLARI } from "@/lib/degisim";
import { formatOran } from "@/lib/devam";
import { yanitSuresiMetni } from "@/lib/yanit-suresi";

/**
 * Ana sayfanın üstündeki gösterge şeridi (deneme/ui-ux): dört kartın baş
 * sayısı bir bakışta. Yeni hesap ya da okuma yok; kartların kullandığı aynı
 * (istek başına bir kez okunan) veri. Yetkisi olmayan role o gösterge
 * çizilmez; hiçbiri yoksa şerit hiç çizilmez.
 */
export async function GostergeSeridi() {
  const [devam, ilerleme, etkinlikler, destek] = await Promise.all([
    anaSayfaHaftalikDevam(),
    anaSayfaIlerlemesi(),
    anaSayfaEtkinlikleri(),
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

  if (ilerleme.durum !== "yetkisiz") {
    const is =
      ilerleme.durum === "tamam" && ilerleme.sprint
        ? sprintIsOzeti(ilerleme.ekipler)
        : null;
    kutular.push(
      <Gosterge
        key="sprint"
        etiket="Sprint işleri"
        rozet={
          is && is.gecikmis > 0 ? (
            <Rozet ton="warning">{is.gecikmis} gecikmiş kart</Rozet>
          ) : null
        }
      >
        {is && is.toplam > 0 ? (
          <>
            <Deger>
              {is.tamamlanan}
              <span className="text-heading-md text-muted-foreground">
                {" "}
                / {is.toplam}
              </span>
            </Deger>
            <span aria-hidden="true" className="h-2 overflow-hidden bg-muted">
              <span
                className="block h-full origin-left cubuk-marka motion-safe:animate-dolum"
                style={{ width: `${(is.tamamlanan / is.toplam) * 100}%` }}
              />
            </span>
          </>
        ) : (
          <Bos hata={ilerleme.durum === "hata"} />
        )}
      </Gosterge>,
    );
  }

  if (etkinlikler.durum !== "yetkisiz") {
    kutular.push(
      <Gosterge
        key="etkinlik"
        etiket="Etkinlik plan uyumu"
        rozet={
          etkinlikler.durum === "tamam" ? (
            <Rozet ton="success">
              {ayBasligi(etkinlikler.filtre.baslangic)}
            </Rozet>
          ) : null
        }
      >
        {etkinlikler.durum === "tamam" &&
        etkinlikler.plan.uyumYuzdesi !== null ? (
          <>
            <Deger>%{etkinlikler.plan.uyumYuzdesi}</Deger>
            <Alt>
              {etkinlikler.plan.gerceklesen} / {etkinlikler.plan.planlanan}{" "}
              etkinlik gerçekleşti
            </Alt>
          </>
        ) : (
          <Bos hata={etkinlikler.durum === "hata"} />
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
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
    >
      {kutular}
    </section>
  );
}

function Gosterge({
  etiket,
  rozet,
  children,
}: {
  etiket: string;
  rozet?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="cerceve-pano flex min-w-0 flex-col gap-3 bg-card p-5 text-foreground motion-safe:animate-belir">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-body-sm font-semibold text-muted-foreground">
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
    <p className="font-heading text-display text-foreground tabular-nums">
      {children}
    </p>
  );
}

function Alt({ children }: { children: ReactNode }) {
  return <p className="text-body-sm text-muted-foreground">{children}</p>;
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
