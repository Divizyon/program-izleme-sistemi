import { PanoKarti, PanoMesaji } from "@/components/PanoKarti";
import type { EkipDurumuTuru } from "@/lib/ekip-durumu";
import { EKRANLAR } from "@/lib/yetki";

import { anaSayfaIlerlemesi } from "./ana-sayfa";

const SUTUN_RENGI: Partial<Record<EkipDurumuTuru, string>> = {
  geride: "bg-destructive",
  planinda: "bg-success",
};

/**
 * Ana sayfadaki "Sprint işleri" kartı (deneme/ui-ux). Program İlerlemesi'nin
 * Üretim sütunu (E6-T02, iş sayımı T-53.0): seçili sprintte her ekibin
 * tamamlanan / planlanan işi ve durumu (T-48.1). Üstte toplam, sağda Geride
 * ekiplerin gecikmiş kart sayısı. Her ekip bir satır: ad, iş sayısı, durum
 * ve yatay çubuk. Çubuğun dolu kısmı tamamlanan payı; rengi ekip durumu
 * (Geride kırmızı, Planında success: ana sayfada petrol), durum ayrıca yazılı.
 */
export async function SprintIsleriKarti({ sira = 0 }: { sira?: number }) {
  const veri = await anaSayfaIlerlemesi();
  if (veri.durum === "yetkisiz") return null;

  const ekipler =
    veri.durum === "tamam"
      ? veri.ekipler.flatMap((e) =>
          e.sutunlar?.uretim.durum === "var"
            ? [{ id: e.id, ad: e.ad, ...e.sutunlar.uretim }]
            : [],
        )
      : [];
  const tamamlanan = ekipler.reduce((t, e) => t + e.isSayisi.tamamlanan, 0);
  const toplam = ekipler.reduce((t, e) => t + e.isSayisi.toplam, 0);
  const gecikmis = ekipler.reduce(
    (t, e) =>
      t +
      (e.ekipDurumu?.durum === "geride"
        ? e.ekipDurumu.gecikmisKartlar.length
        : 0),
    0,
  );

  return (
    <PanoKarti
      baslik="Sprint işleri"
      adres={EKRANLAR.ekip_listesi.adres}
      adresAdi="Ekipler"
      sira={sira}
      sag={
        gecikmis > 0 ? (
          <span className="bg-destructive-subtle px-2.5 py-0.5 text-body-sm text-foreground tabular-nums nokta-destructive">
            {gecikmis} gecikmiş kart
          </span>
        ) : null
      }
    >
      {veri.durum === "hata" ? (
        <PanoMesaji hata>Sprint verisi alınamadı.</PanoMesaji>
      ) : veri.sprint === null ? (
        <PanoMesaji>Aktif sprint yok.</PanoMesaji>
      ) : ekipler.length === 0 ? (
        <PanoMesaji>Bu sprintte iş verisi olan ekip yok.</PanoMesaji>
      ) : (
        <>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-heading text-display text-foreground tabular-nums">
              {tamamlanan} / {toplam}
            </span>
            <span className="text-body-sm text-muted-foreground">
              iş tamamlandı · {veri.sprint.ad}
            </span>
          </p>
          <ul className="flex flex-col gap-4">
            {ekipler.map((e, i) => {
              const pay =
                e.isSayisi.toplam === 0
                  ? 0
                  : e.isSayisi.tamamlanan / e.isSayisi.toplam;
              const geride = e.ekipDurumu?.durum === "geride";
              return (
                <li key={e.id} className="flex min-w-0 flex-col gap-1.5">
                  <span className="flex items-baseline justify-between gap-3 text-body-sm">
                    <span className="truncate font-semibold text-foreground">
                      {e.ad}
                    </span>
                    <span className="shrink-0 whitespace-nowrap text-muted-foreground">
                      <span className="font-semibold text-foreground tabular-nums">
                        {e.isSayisi.tamamlanan} / {e.isSayisi.toplam}
                      </span>{" "}
                      ·{" "}
                      <span
                        className={
                          geride
                            ? "text-foreground nokta-destructive"
                            : undefined
                        }
                      >
                        {e.durumMetni}
                      </span>
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-2 overflow-hidden bg-muted"
                  >
                    <span
                      style={{
                        width: `${pay * 100}%`,
                        animationDelay: `${i * 60}ms`,
                      }}
                      className={`block h-full origin-left motion-safe:animate-dolum ${
                        (e.ekipDurumu && SUTUN_RENGI[e.ekipDurumu.durum]) ??
                        "cubuk-marka"
                      }`}
                    />
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </PanoKarti>
  );
}
