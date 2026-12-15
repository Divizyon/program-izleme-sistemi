import type { ReactNode } from "react";

import { AcilirFiltre } from "@/components/AcilirFiltre";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import { EkipCokluSecim } from "@/components/EkipCokluSecim";
import { FiltreFormu } from "@/components/FiltreFormu";
import { FiltreleriSifirla } from "@/components/FiltreleriSifirla";
import { GizliFiltreAlanlari } from "@/components/GizliFiltreAlanlari";
import { Ikon } from "@/components/Ikon";
import {
  KatlanirTekliSecim,
  TekliSecimListesi,
} from "@/components/TekliSecimListesi";
import { IlkYuklemeHatasi } from "@/components/IlkYuklemeHatasi";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import { TarihAraligiSecici } from "@/components/TarihAraligiSecici";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
import { formatOran } from "@/lib/devam";
import {
  type AdresParametreleri,
  filtreyiDegistir,
  ORTAK_FILTRE_VARSAYILAN,
  ortakFiltreSorgusu,
} from "@/lib/ortak-filtre";
import { oturumuOku } from "@/lib/oturum";
import { okumaGuncellemesi } from "@/lib/son-guncelleme-oku";
import { formatGun } from "@/lib/tarih";
import { programSiniri } from "@/lib/tarih-araligi";

import { AktiflikGrafigi } from "./AktiflikGrafigi";
import { gunlukAktiflikErisimi } from "./erisim";
import {
  type Gorunum,
  gorunumuKur,
  GUN_PARAMETRESI,
  KARSILASTIR_PARAMETRESI,
} from "./gorunum";
import { gunlukAktiflikVerisiniOku } from "./veri";

const KART =
  "kart border border-border bg-card p-5 shadow-card motion-safe:animate-belir";

// Tablo: krem başlık bandı, Montserrat başlıklar, uçları yuvarlak (Ekip özeti
// tablosu). globals.css'teki thead taban stilinin yerine geçer.
const TABLO = "w-full border-separate border-spacing-0 text-left text-body-sm";
const BASLIK =
  "border-b-0 px-3 py-2 font-heading text-label whitespace-nowrap text-foreground";
const SATIR_SINIFI = `${SATIR} motion-safe:animate-belir [&>*]:border-b [&>*]:border-border [&>*]:px-3 [&>*]:py-2`;
const BOLUM_BASLIGI =
  "flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:bg-primary";

/** Satırlar sırayla belirir; uzun tablolarda gecikme 20. satırda durur. */
function satirGecikmesi(i: number) {
  return { animationDelay: `${120 + Math.min(i, 20) * 45}ms` };
}

/**
 * Katılım görünümünde Dijital Günlük aktifliği (E4-T01 · US-1, US-2, US-3).
 * Rol sunucuda kontrol edilir; Direktörlük dışındaki hesaplara ekran ve veri
 * hiç render edilmez. Tarayıcıya yalnızca gün ve ekip sayıları gider; kayıt
 * içeriği ve kişi düzeyi veri gitmez.
 */
export async function GunlukAktiflikEkrani({
  parametreler,
}: {
  parametreler: AdresParametreleri;
}) {
  const erisim = gunlukAktiflikErisimi(await oturumuOku());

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

  // Son güncelleme okumanın kendisinden (Performans 2); okumadan sonra.
  const veri = await gunlukAktiflikVerisiniOku();
  const sonGuncelleme = await okumaGuncellemesi("gunluk");
  const gorunum =
    veri.durum === "tamam" ? gorunumuKur(veri.girdi, parametreler) : null;

  return (
    <main className="flex flex-1 flex-col gap-5 p-6">
      <header className="motion-safe:animate-belir">
        <BaslikIpucu
          baslik="Günlük aktifliği"
          aciklama={[
            "Dijital Günlük'e kayıt bırakan katılımcıların oranı: o gün kayıt bırakan katılımcı sayısı ÷ o gün programa başlamış katılımcı sayısı.",
            "Aynı kişinin aynı gündeki kayıtları bir kez sayılır; gizli kayıtlar da sayılır, kayıt içeriği gösterilmez.",
            "Devre dışı katılımcılar ve silinen girdiler sayılmaz.",
          ]}
        />
      </header>

      <section
        style={{ animationDelay: "60ms" }}
        className={`flex flex-col gap-4 ${KART}`}
      >
        {veri.durum === "gorunum_yok" && (
          <p className="text-body-sm text-muted-foreground">
            Dijital Günlük aktiflik görünümü henüz yok; oranlar &quot;—&quot;
            görünüyor.
          </p>
        )}

        <OrtakYenileme
          hata={veri.durum === "hata"}
          sonGuncelleme={sonGuncelleme}
          kaynak="Dijital Günlük"
          bos={<IlkYuklemeHatasi metin="Günlük aktiflik oranları" />}
        >
          {veri.durum === "hata" ? null : veri.durum === "yetkisiz" ? (
            <p
              role="alert"
              className="text-body-md text-foreground nokta-destructive"
            >
              Katılım verisini görme izniniz yok.
            </p>
          ) : gorunum === null ? null : (
            <Icerik gorunum={gorunum} />
          )}
        </OrtakYenileme>
      </section>
    </main>
  );
}

/** Formda olmayan seçimler gönderilince kaybolmasın diye gizli alanlar. */
function GizliAlanlar({ sorgu }: { sorgu: string }) {
  return [...new URLSearchParams(sorgu)].map(([ad, deger], i) => (
    <input key={`${ad}-${i}`} type="hidden" name={ad} value={deger} />
  ));
}

/** Açılır filtrenin altındaki Sıfırla / Göster satırı. */
function GosterSatiri({ sifirla }: { sifirla?: ReactNode }) {
  return (
    <div className="flex items-center justify-end gap-2 border-t border-border px-1 pt-2">
      {sifirla}
      <button
        type="submit"
        className="group/goster inline-flex h-9 items-center justify-center gap-2 bg-brand ps-4 pe-3.5 text-body-md font-medium text-primary-foreground shadow-card transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-primary-hover active:translate-y-0 motion-reduce:transition-none"
      >
        Göster
        <span className="transition-transform duration-200 ease-out group-hover/goster:translate-x-0.5 motion-reduce:transition-none">
          <Ikon ad="ok" />
        </span>
      </button>
    </div>
  );
}

/**
 * Grafiğin filtresi (deneme/ui-ux): "Zaman içinde" başlığının sağında
 * "Filtrele" düğmesi; açılan kutu ekip filtresiyle aynı kavramda: başlıklı
 * liste, seçili satırda tik, altta "Göster". Öteki seçimler
 * (gün, ekip, tarih, sıralama) gizli alanla korunur.
 */
function GrafikFiltresi({ gorunum }: { gorunum: Gorunum }) {
  const gun = gorunum.seciliGun
    ? `&${GUN_PARAMETRESI}=${encodeURIComponent(gorunum.seciliGun)}`
    : "";
  return (
    <FiltreFormu>
      <AcilirFiltre
        etkinSayisi={gorunum.karsilastirilan ? 1 : 0}
        sol={<h2 className={BOLUM_BASLIGI}>Zaman içinde</h2>}
      >
        <GizliAlanlar sorgu={`${ortakFiltreSorgusu(gorunum.filtre)}${gun}`} />
        <div className="flex flex-col gap-2 divide-y divide-border">
          <fieldset className="flex flex-col gap-2 pb-2">
            <legend className="flex w-full items-center justify-between px-2 pb-2 font-heading text-heading-sm text-foreground">
              Grafikte karşılaştır
              <span className="font-sans text-body-sm font-normal text-muted-foreground">
                {gorunum.karsilastirilan ? "1 ekip" : "Yalnız program"}
              </span>
            </legend>
            <TekliSecimListesi
              name={KARSILASTIR_PARAMETRESI}
              secili={gorunum.karsilastirilan ?? ""}
              secenekler={[
                { deger: "", etiket: "Yalnızca program geneli" },
                ...gorunum.ekipAdlari.map((ad) => ({ deger: ad, etiket: ad })),
              ]}
            />
          </fieldset>
          <GosterSatiri />
        </div>
      </AcilirFiltre>
    </FiltreFormu>
  );
}

/**
 * Ekipler tablosunun filtresi (deneme/ui-ux): "Ekipler" başlığının sağında
 * "Filtrele" düğmesi; açılan kutuda ekiplerin günü, ekip seçimi ve tarih
 * aralığı. Grafikte karşılaştırılan ekip gizli alanla korunur.
 */
function EkipFiltresi({ gorunum }: { gorunum: Gorunum }) {
  const { filtre } = gorunum;
  const sinir = programSiniri(gorunum.programGunleri);
  // Rozet: gün dışındaki etkin filtreler (ekip seçimi, özel tarih aralığı).
  const etkinSayisi =
    (filtre.ekipler.length > 0 ? 1 : 0) +
    (filtre.tarih.tur === "aralik" ? 1 : 0);
  return (
    <FiltreFormu>
      <AcilirFiltre
        etkinSayisi={etkinSayisi}
        sol={<h2 className={BOLUM_BASLIGI}>Ekipler</h2>}
      >
        {gorunum.karsilastirilan && (
          <input
            type="hidden"
            name={KARSILASTIR_PARAMETRESI}
            value={gorunum.karsilastirilan}
          />
        )}
        <GizliFiltreAlanlari filtre={filtre} />
        <div className="flex flex-col gap-2 divide-y divide-border">
          <KatlanirTekliSecim
            baslik="Ekiplerin günü"
            ikon="takvim"
            name={GUN_PARAMETRESI}
            secili={gorunum.seciliGun ?? ""}
            secenekler={gorunum.gunSecenekleri.map((gun) => ({
              deger: gun,
              etiket: formatGun(gun),
            }))}
          />
          <EkipCokluSecim
            // Anahtar filtre değişince bileşeni sıfırlar; ön ek, iki seçicinin
            // anahtarı boşken çakışmasını önler.
            key={`ekip:${filtre.ekipler.join("|")}`}
            secenekler={gorunum.ekipAdlari}
            secili={filtre.ekipler}
          />
          <TarihAraligiSecici
            key={`tarih:${ortakFiltreSorgusu(
              filtreyiDegistir(ORTAK_FILTRE_VARSAYILAN, {
                tarih: filtre.tarih,
              }),
            )}`}
            tarih={filtre.tarih}
            sinir={sinir}
          />
          <GosterSatiri sifirla={<FiltreleriSifirla filtre={filtre} />} />
        </div>
      </AcilirFiltre>
    </FiltreFormu>
  );
}

function Icerik({ gorunum }: { gorunum: Gorunum }) {
  const kapsam =
    gorunum.filtre.ekipler.length > 0
      ? gorunum.filtre.ekipler.join(", ")
      : "Program geneli";
  const aralikMetni = gorunum.aralik
    ? `${formatGun(gorunum.aralik.baslangic)} – ${formatGun(gorunum.aralik.bitis)}`
    : "—";

  return (
    <div className="flex flex-col gap-6">
      {/* Grafik en üstte, tabloların üstünde (deneme/ui-ux). */}
      <section className="flex flex-col gap-3 border-b border-border pb-5">
        <GrafikFiltresi gorunum={gorunum} />
        <AktiflikGrafigi seriler={gorunum.grafik} />
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="flex min-w-0 flex-col gap-3">
          <h2 className={BOLUM_BASLIGI}>Program günleri</h2>
          <p className="text-body-sm text-muted-foreground">
            Gösterilen: <span className="text-foreground">{kapsam}</span>
            {gorunum.filtre.ekipler.length === 0 &&
              " · ekiplerle eşleşmeyen kayıtlar kişi sayısına girer, orana girmez"}
          </p>
          {gorunum.gunler.length === 0 ? (
            <p className="text-body-md text-muted-foreground">
              Bu aralıkta program günü yok.
            </p>
          ) : (
            <div className="-mx-1 overflow-x-auto px-1">
              <table className={TABLO}>
                <caption className="sr-only">
                  Program günlerine göre Günlük aktifliği
                </caption>
                <thead>
                  <tr className="bg-krem">
                    <th scope="col" className={BASLIK}>
                      Gün
                    </th>
                    <th scope="col" className={`${BASLIK} text-right`}>
                      Kayıt bırakan
                    </th>
                    <th scope="col" className={`${BASLIK} text-right`}>
                      Programa başlamış
                    </th>
                    <th scope="col" className={`${BASLIK} text-right`}>
                      Oran
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {gorunum.gunler.map((g, i) => (
                    <tr
                      key={g.gun}
                      style={satirGecikmesi(i)}
                      className={SATIR_SINIFI}
                    >
                      <th
                        scope="row"
                        className={`font-normal tabular-nums ${ILK_HUCRE}`}
                      >
                        <span
                          className={`flex items-center gap-2 ${ILK_HUCRE_ICERIK}`}
                        >
                          {formatGun(g.gun)}
                        </span>
                      </th>
                      {g.gelecek ? (
                        <td colSpan={3}>
                          <span className="sr-only">Henüz gelmedi</span>
                        </td>
                      ) : (
                        <>
                          <td className="text-right tabular-nums">
                            {g.kisiSayisi}
                          </td>
                          <td className="text-right tabular-nums">{g.payda}</td>
                          <td className="text-right font-medium tabular-nums">
                            {formatOran(g.oran)}
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="flex min-w-0 flex-col gap-3">
          <EkipFiltresi gorunum={gorunum} />
          <p className="text-body-sm text-muted-foreground">
            Gün:{" "}
            <span className="text-foreground">
              {gorunum.seciliGun ? formatGun(gorunum.seciliGun) : "—"}
            </span>{" "}
            · Ortalama aralığı:{" "}
            <span className="text-foreground">{aralikMetni}</span> (gün başına
            ortalama oran)
          </p>
          {gorunum.ekipSatirlari.length === 0 ? (
            <p className="text-body-md text-muted-foreground">
              Gösterilecek ekip yok.
            </p>
          ) : (
            <div className="-mx-1 overflow-x-auto px-1">
              <table className={TABLO}>
                <caption className="sr-only">
                  Seçilen günde ekiplerin Günlük aktifliği
                </caption>
                <thead>
                  <tr className="bg-krem">
                    <th scope="col" className={BASLIK}>
                      Ekip
                    </th>
                    <th scope="col" className={`${BASLIK} text-right`}>
                      Kayıt bırakan / üye
                    </th>
                    <th scope="col" className={`${BASLIK} text-right`}>
                      Oran
                    </th>
                    <th scope="col" className={`${BASLIK} text-right`}>
                      Aralık ortalaması
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {gorunum.ekipSatirlari.map((e, i) => (
                    <tr
                      key={e.ad}
                      style={satirGecikmesi(i)}
                      className={SATIR_SINIFI}
                    >
                      <th
                        scope="row"
                        className={`font-medium text-foreground ${ILK_HUCRE}`}
                      >
                        <span
                          className={`flex items-center gap-3 ${ILK_HUCRE_ICERIK}`}
                        >
                          <span
                            aria-hidden="true"
                            className="flex size-7 shrink-0 items-center justify-center bg-muted font-heading text-label text-foreground transition-colors duration-200 group-hover/satir:bg-primary group-hover/satir:text-primary-foreground"
                          >
                            {e.ad.charAt(0).toLocaleUpperCase("tr")}
                          </span>
                          {e.ad}
                        </span>
                      </th>
                      <td className="text-right tabular-nums">
                        {e.kisiSayisi} / {e.uyeSayisi}
                      </td>
                      <td className="text-right font-medium tabular-nums">
                        {formatOran(e.oran)}
                      </td>
                      <td className="text-right tabular-nums">
                        {formatOran(e.ortalama)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
