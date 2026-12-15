import Link from "next/link";

import { BaslikIpucu } from "@/components/BaslikIpucu";
import { IlkYuklemeHatasi } from "@/components/IlkYuklemeHatasi";
import { KayanSecim } from "@/components/KayanSecim";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import { haftalikDevam } from "@/lib/haftalik-devam";
import { oturumuOku } from "@/lib/oturum";
import { okumaGuncellemesi } from "@/lib/son-guncelleme-oku";
import { sprintBazliDevam } from "@/lib/sprint-devam";
import { EKRANLAR } from "@/lib/yetki";

import { haftalikGrafikErisimi } from "./erisim";
import { HaftalikGrafik } from "./HaftalikGrafik";
import type { DevamGorunumu } from "./gorunum";
import { SprintGrafigi } from "./SprintGrafigi";
import { grafikVerisiniOku } from "./veri";

const GORUNUMLER: { anahtar: DevamGorunumu; ad: string; adres: string }[] = [
  { anahtar: "hafta", ad: "Haftalık", adres: EKRANLAR.haftalik_grafik.adres },
  {
    anahtar: "sprint",
    ad: "Sprint",
    adres: `${EKRANLAR.haftalik_grafik.adres}?gorunum=sprint`,
  },
];

function GorunumSecici({ aktif }: { aktif: DevamGorunumu }) {
  return (
    <KayanSecim
      aria-label="Devam görünümü"
      className="inline-flex w-fit items-center gap-1 rounded-full bg-muted p-1 motion-safe:animate-belir"
    >
      {GORUNUMLER.map(({ anahtar, ad, adres }) => {
        const secili = anahtar === aktif;
        return (
          <Link
            key={anahtar}
            href={adres}
            prefetch={false}
            aria-current={secili ? "page" : undefined}
            className={`inline-flex h-8 items-center rounded-full px-4 text-body-sm font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 ease-out motion-reduce:transition-none ${
              secili
                ? "bg-card font-semibold text-foreground shadow-card"
                : "text-muted-foreground hover:bg-card/60 hover:text-foreground"
            }`}
          >
            {ad}
          </Link>
        );
      })}
    </KayanSecim>
  );
}

/**
 * Haftalık ortalama devam grafiği ekranı (T-30.1 · US-30). Rol sunucuda
 * kontrol edilir; yetkisi olmayan role ekran ve veri hiç render edilmez.
 * Grafikte yalnızca haftalık toplam oranlar var; kişi bazlı veri yok.
 */
export async function HaftalikGrafikEkrani({
  gorunum = "hafta",
}: {
  gorunum?: DevamGorunumu;
}) {
  const erisim = haftalikGrafikErisimi(await oturumuOku());

  if (erisim !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          {erisim === 401
            ? "Bu ekranı görmek için giriş yapın."
            : "403 Yetkisiz Erişim"}
        </p>
      </main>
    );
  }

  const veri = await grafikVerisiniOku();
  // Son güncelleme okumanın kendisinden (Performans 2); okumadan sonra.
  const sonGuncelleme = await okumaGuncellemesi("gunluk");
  const noktalar = veri && gorunum === "hafta" ? haftalikDevam(veri) : [];
  const sprintler = veri && gorunum === "sprint" ? sprintBazliDevam(veri) : [];
  const veriVar =
    gorunum === "hafta"
      ? noktalar.some((n) => n.oran !== null)
      : sprintler.some((n) => n.oran !== null);

  return (
    <main className="flex flex-1 flex-col gap-5 p-6">
      <header className="motion-safe:animate-belir">
        <BaslikIpucu
          baslik={gorunum === "hafta" ? "Haftalık devam" : "Sprint bazlı devam"}
          aciklama={[
            gorunum === "hafta"
              ? "Program başından bugüne her hafta için ortalama devam oranı (Pazartesi–Pazar, Türkiye saati)."
              : "Programın her sprinti için ortalama devam oranı ve önceki sprinte göre değişim; sprint tarihleri Ortak Veri'den.",
            "Oranlar etkinlik bazında ortak devam kuralıyla hesaplanır; kişi bazlı veri gösterilmez.",
          ]}
        />
      </header>

      <GorunumSecici aktif={gorunum} />

      <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir">
        <OrtakYenileme
          hata={veri === null}
          sonGuncelleme={sonGuncelleme}
          kaynak="Dijital Günlük"
          bos={<IlkYuklemeHatasi metin="Ortalama devam" />}
        >
          {veri === null ? null : !veriVar ? (
            <p className="text-body-md text-muted-foreground">
              Henüz devam verisi yok.
            </p>
          ) : gorunum === "hafta" ? (
            <HaftalikGrafik noktalar={noktalar} />
          ) : (
            <SprintGrafigi noktalar={sprintler} />
          )}
        </OrtakYenileme>
      </section>
    </main>
  );
}
