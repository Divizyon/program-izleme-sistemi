import type { ReactNode } from "react";

import { AcilirSecim } from "@/components/AcilirSecim";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import { FiltreFormu } from "@/components/FiltreFormu";
import { Ikon } from "@/components/Ikon";
import { oturumuOku } from "@/lib/oturum";
import { baslangicNotuMetni } from "@/lib/rapor-kurallari";

import { arsivFiltresiOku } from "./arsiv";
import { ArsivBolumu } from "./ArsivBolumu";
import { arsivKaydiniAc, arsivKayitlariniOku } from "./arsiv-verisi";
import { raporlarErisimi } from "./erisim";
import { aylikGostergeleriOku } from "./gosterge-verisi";
import {
  AYLIK_GOSTERGELER,
  gostergeListesi,
  type GostergeGrubuModeli,
} from "./gostergeler";
import { GostergeListesi } from "./GostergeListesi";
import {
  BOLUMLER,
  type BolumKodu,
  type RaporlarModeli,
  raporlarModeli,
} from "./model";
import { sprintOzeti } from "./sprint-ozeti";
import { sprintOzetiVerisiniOku } from "./sprint-verisi";
import { SprintOzetiBolumu } from "./SprintOzetiBolumu";
import { raporlarVerisiniOku } from "./veri";

/** Henüz içeriği bağlanmamış bölümün metni (E9-T02, E9-T05). */
export const BOLUM_ICERIGI_YOK = "İçerik sonraki adımda bağlanacak.";

const KART =
  "flex flex-col gap-4 rounded-md border border-border bg-card p-5 shadow-card motion-safe:animate-belir";

/**
 * Raporlar (E9-T01 · US-9.1.1, US-9.1.4). Rol sunucuda kontrol edilir;
 * yetkisi olmayan role ekran ve veri hiç render edilmez. Ekranda kişi adı ya
 * da kişi düzeyi sonuç yoktur. Ay adresten (?ay=) okunur; ay seçilmeden
 * gösterge listesi görünmez ve rapor alınamaz. Sprint özeti (E9-T04)
 * sprinti adresten (?sprint=) okur.
 */
export async function RaporlarEkrani({
  ay,
  sprint,
  arsiv = {},
}: {
  ay: string | string[] | undefined;
  sprint: string | string[] | undefined;
  /** E9-T07: arşiv filtresi ve seçilen kayıt (?arsiv_tur, ?arsiv_donem, ?arsiv). */
  arsiv?: {
    tur?: string | string[];
    donem?: string | string[];
    kayit?: string | string[];
  };
}) {
  const erisim = raporlarErisimi(await oturumuOku());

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

  // E9-T07: arşiv kayıtları ve seçilen kayıt öteki okumalarla aynı anda.
  const seciliKayit = Array.isArray(arsiv.kayit) ? arsiv.kayit[0] : arsiv.kayit;
  const [veri, sprintVerisi, arsivOkumasi, acikKayit] = await Promise.all([
    raporlarVerisiniOku(),
    sprintOzetiVerisiniOku(sprint),
    arsivKayitlariniOku(),
    seciliKayit ? arsivKaydiniAc(seciliKayit) : Promise.resolve(null),
  ]);
  const simdi = new Date();
  const model = raporlarModeli({
    ...veri,
    simdi,
    ayParametresi: ay,
  });
  const ozet = sprintOzeti({
    ...sprintVerisi,
    simdi,
    veriTarihi: veri.veriTarihi,
  });

  // E9-T02: ay seçildiyse göstergeler sunucuda okunur; liste yalnız değerleri alır.
  const gruplar =
    model.aylik.tur === "ay-secildi"
      ? gostergeListesi(
          AYLIK_GOSTERGELER,
          await aylikGostergeleriOku(model.aylik.ay),
        )
      : null;

  const icerikler: Record<BolumKodu, ReactNode> = {
    aylik: <AylikBolum model={model} gruplar={gruplar} />,
    sprint: (
      <SprintOzetiBolumu
        sprintler={sprintVerisi.sprintler}
        ozet={ozet}
        ay={model.seciliAy}
      />
    ),
    arsiv: (
      <ArsivBolumu
        okuma={arsivOkumasi}
        filtre={arsivFiltresiOku({ tur: arsiv.tur, donem: arsiv.donem })}
        acik={acikKayit}
        ay={model.seciliAy}
        sprint={ozet.tur === "secilmedi" ? null : String(ozet.sprint.id)}
      />
    ),
  };

  return (
    <main className="flex flex-1 flex-col gap-5 p-6">
      <header className="flex flex-wrap items-end justify-between gap-3 motion-safe:animate-belir">
        <BaslikIpucu
          baslik="Raporlar"
          aciklama={[
            "Aylık gösterge raporu, sprint özeti ve alınan raporların arşivi. Tarih ve saatler Türkiye saatine göredir.",
          ]}
        />
        <AySecici
          model={model}
          sprint={ozet.tur === "secilmedi" ? null : String(ozet.sprint.id)}
        />
      </header>

      {BOLUMLER.map((bolum) => (
        <section
          key={bolum.kod}
          aria-labelledby={`rapor-bolum-${bolum.kod}`}
          data-rapor-bolumu={bolum.kod}
          className={KART}
        >
          <h2
            id={`rapor-bolum-${bolum.kod}`}
            className="font-heading text-heading-md text-foreground"
          >
            {bolum.baslik}
          </h2>
          {icerikler[bolum.kod] ?? (
            <p className="text-body-md text-muted-foreground">
              {BOLUM_ICERIGI_YOK}
            </p>
          )}
        </section>
      ))}
    </main>
  );
}

function AySecici({
  model,
  sprint,
}: {
  model: RaporlarModeli;
  sprint: string | null;
}) {
  return (
    <FiltreFormu className="flex flex-wrap items-end gap-3">
      {/* Seçili sprint ay değişince korunur (E9-T04). */}
      {sprint && <input type="hidden" name="sprint" value={sprint} />}
      <label className="flex flex-col gap-1.5 text-label text-muted-foreground">
        Ay
        <AcilirSecim
          name="ay"
          required
          varsayilan={model.seciliAy ?? ""}
          yerTutucu="Ay seçin"
          disabled={!model.secilebilirAyVar}
          secenekler={model.secenekler.map((s) => ({
            deger: s.deger,
            etiket: s.etiket,
            devreDisi: s.devreDisi,
          }))}
        />
      </label>
      <button
        type="submit"
        disabled={!model.secilebilirAyVar}
        className="group/goster inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand ps-5 pe-4 text-body-md font-medium text-primary-foreground shadow-card transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-primary-hover disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none"
      >
        Göster
        <span className="transition-transform duration-200 ease-out group-hover/goster:translate-x-0.5 motion-reduce:transition-none">
          <Ikon ad="ok" />
        </span>
      </button>
    </FiltreFormu>
  );
}

function AylikBolum({
  model,
  gruplar,
}: {
  model: RaporlarModeli;
  gruplar: GostergeGrubuModeli[] | null;
}) {
  const { aylik } = model;
  if (aylik.tur === "ay-secilmedi") {
    return (
      <p
        data-rapor-not="ay-secin"
        className="text-body-md text-muted-foreground"
      >
        {model.secilebilirAyVar
          ? aylik.metin
          : (model.secenekler[0]?.etiket ?? aylik.metin)}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="text-body-md text-foreground" data-rapor-not="ay">
        {aylik.ad}
      </p>
      {aylik.devam && (
        <p
          role="status"
          data-rapor-not="ay-tamamlanmadi"
          className="text-body-sm text-foreground nokta-warning"
        >
          {aylik.devam.metin} · {aylik.devam.veriTarihi}
        </p>
      )}
      {aylik.baslangic && (
        <p
          data-rapor-not="veri-baslangici"
          className="text-body-sm text-muted-foreground"
        >
          {baslangicNotuMetni(aylik.baslangic)}
        </p>
      )}
      {gruplar !== null && (
        <GostergeListesi key={aylik.ay} gruplar={gruplar} ay={aylik.ay} />
      )}
    </div>
  );
}
