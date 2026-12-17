import { BaslikIpucu } from "@/components/BaslikIpucu";
import { IlkYuklemeHatasi } from "@/components/IlkYuklemeHatasi";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import { ETKINLIK_METINLERI } from "@/lib/etkinlik-verisi";
import { oturumuOku } from "@/lib/oturum";
import { uyarilariOku } from "@/lib/supabase/uyari-deposu";
import { okumaGuncellemesi } from "@/lib/son-guncelleme-oku";

import { LumaAktarimFormu } from "../luma-aktarimi/LumaAktarimFormu";

import { etkinliklerErisimi } from "./erisim";
import { etkinlikUyarilari } from "./etkinlik-uyarilari";
import { EtkinlikGorunumu } from "./EtkinlikGorunumu";
import { etkinliklerVerisiniOku } from "./veri";
import { SAYFA } from "@/components/gorunum";

/** Sayfa başlığı ve açıklaması; ekran ve iskeleti ortak. */
export const ETKINLIKLER_BASLIGI = {
  baslik: "Etkinlikler",
  aciklama: [
    "Programın etkinlikleri, planlanan ve gerçekleşen sayısıyla.",
    "Planlanan bitiş saati geçen etkinlik Gerçekleşti sayılır. Saatler Türkiye saatidir.",
  ],
} as const;

function Yetkisiz({ kod }: { kod: 401 | 403 | 404 }) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <p
        role="alert"
        className="text-heading-md text-foreground nokta-destructive"
      >
        {kod === 401
          ? "Bu ekranı görmek için giriş yapın."
          : "403 Yetkisiz Erişim"}
      </p>
    </main>
  );
}

/**
 * Etkinlikler ekranı (T10.2 · US-10.1.1, 10.1.2, 10.1.3, 10.1.5). Rol
 * sunucuda kontrol edilir; Direktörlük dışındaki girişe ekran ve veri hiç
 * render edilmez. Veri T10.1'in etkinlik modelinden gelir; son başarılı veri
 * OrtakYenileme ile ekranda tutulur.
 */
export async function EtkinliklerEkrani() {
  const erisim = etkinliklerErisimi(await oturumuOku());
  if (erisim !== 200) return <Yetkisiz kod={erisim} />;

  const simdi = new Date();
  // Uyarılar kendi iznini (izleme · alerts · read) kendisi kontrol eder.
  const [veri, uyariOkumasi] = await Promise.all([
    etkinliklerVerisiniOku(),
    uyarilariOku(),
  ]);
  // Son güncelleme okumanın kendisinden (Performans 2); okumadan sonra.
  const sonGuncelleme = await okumaGuncellemesi("gunluk");
  if (veri.durum === "yetkisiz") return <Yetkisiz kod={403} />;

  return (
    <main className={SAYFA}>
      <header className="flex flex-col gap-3 motion-safe:animate-belir">
        <BaslikIpucu {...ETKINLIKLER_BASLIGI} />
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-body-sm text-muted-foreground">
          {veri.kaynaklar.map((k) => (
            <li key={k.kaynak} className="inline-flex items-center gap-1">
              {k.ad}:{" "}
              <span className="text-foreground tabular-nums">
                {k.sonGuncellemeMetni}
              </span>
            </li>
          ))}
        </ul>
        {veri.uyarilar.length > 0 && (
          <ul className="flex flex-col gap-2">
            {veri.uyarilar.map((u) => (
              <li
                key={u}
                className="w-fit text-body-sm text-foreground nokta-warning"
              >
                {u}
              </li>
            ))}
          </ul>
        )}
      </header>

      <OrtakYenileme
        hata={veri.veriDurumu === "guncellenemedi"}
        sonGuncelleme={sonGuncelleme}
        kaynak="gunluk"
        bos={<IlkYuklemeHatasi metin="Etkinlikler" />}
      >
        {veri.veriDurumu === "henuz_alinmadi" ? (
          <div className="flex flex-wrap items-start gap-5">
            <LumaAktarimFormu etkinlikler={veri.aktarimEtkinlikleri} />
            <p className="text-body-md text-muted-foreground">
              {ETKINLIK_METINLERI.henuzAlinmadi}
            </p>
          </div>
        ) : veri.etkinlikler === null ? (
          <LumaAktarimFormu etkinlikler={veri.aktarimEtkinlikleri} />
        ) : (
          <EtkinlikGorunumu
            etkinlikler={veri.etkinlikler}
            sprintler={veri.sprintler}
            ekipAdlari={veri.ekipAdlari}
            simdiIlk={simdi.toISOString()}
            acikUyarilar={
              uyariOkumasi.durum === "tamam"
                ? etkinlikUyarilari(uyariOkumasi.acik)
                : undefined
            }
            solEki={<LumaAktarimFormu etkinlikler={veri.aktarimEtkinlikleri} />}
          />
        )}
      </OrtakYenileme>
    </main>
  );
}
