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
 * ekiplerin gecikmiş kart sayısı. Sütunun dolu kısmı tamamlanan payı;
 * rengi ekip durumu (Geride kırmızı, Planında yeşil), durum ayrıca yazılı.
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
          <span className="rounded-full bg-destructive-subtle px-2.5 py-0.5 text-body-sm text-foreground tabular-nums nokta-destructive">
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
          <ul className="flex h-44 items-end gap-3">
            {ekipler.map((e, i) => {
              const pay =
                e.isSayisi.toplam === 0
                  ? 0
                  : e.isSayisi.tamamlanan / e.isSayisi.toplam;
              return (
                <li
                  key={e.id}
                  className="flex h-full min-w-0 flex-1 flex-col items-center gap-1.5"
                >
                  <span className="text-label text-foreground tabular-nums">
                    {e.isSayisi.tamamlanan}/{e.isSayisi.toplam}
                  </span>
                  <span className="relative flex w-full flex-1 items-end overflow-hidden rounded-t-xl rounded-b-md bg-muted">
                    <span
                      style={{
                        height: `${Math.max(pay * 100, 2)}%`,
                        animationDelay: `${i * 60}ms`,
                      }}
                      className={`block w-full origin-bottom rounded-t-xl motion-safe:animate-belir ${
                        (e.ekipDurumu && SUTUN_RENGI[e.ekipDurumu.durum]) ??
                        "bg-brand"
                      }`}
                    />
                  </span>
                  <span
                    className="w-full truncate text-center text-label text-muted-foreground"
                    title={`${e.ad} · ${e.durumMetni}`}
                  >
                    {e.ad}
                  </span>
                  <span className="text-label text-foreground">
                    {e.durumMetni}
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
