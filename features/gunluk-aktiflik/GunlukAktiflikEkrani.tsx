import { AcilirFiltre } from "@/components/AcilirFiltre";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import { EkipCokluSecim } from "@/components/EkipCokluSecim";
import { FiltreFormu } from "@/components/FiltreFormu";
import { FiltreleriSifirla } from "@/components/FiltreleriSifirla";
import { Ikon } from "@/components/Ikon";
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
import { TalepBolumu } from "./TalepBolumu";
import { gunlukAktiflikVerisiniOku } from "./veri";

const ALAN =
  "h-10 rounded-full border border-border bg-card px-4 text-body-md text-foreground transition-colors duration-200 hover:bg-muted focus-visible:border-ring motion-reduce:transition-none";
const ETIKET =
  "flex flex-col gap-1.5 text-body-sm font-medium text-muted-foreground";

const KART =
  "rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir";

// Tablo: krem başlık bandı, Montserrat başlıklar, uçları yuvarlak (Ekip özeti
// tablosu). globals.css'teki thead taban stilinin yerine geçer.
const TABLO = "w-full border-separate border-spacing-0 text-left text-body-md";
const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground first:rounded-s-xl last:rounded-e-xl";
const SATIR_SINIFI = `${SATIR} motion-safe:animate-belir [&>*]:border-b [&>*]:border-border [&>*]:px-3 [&>*]:py-3`;
const BOLUM_BASLIGI =
  "flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:rounded-full before:bg-primary";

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

      {gorunum && (
        <section aria-label="Filtreler" className={KART}>
          <Filtreler gorunum={gorunum} />
        </section>
      )}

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

      {/* E4-T03: talep sayıları ve yanıt süresi; kendi okuması ve hatası. */}
      <TalepBolumu parametreler={parametreler} sira={2} />
    </main>
  );
}

function Filtreler({ gorunum }: { gorunum: Gorunum }) {
  const { filtre } = gorunum;
  const sinir = programSiniri(gorunum.programGunleri);
  // Kutudaki etkin filtreler: ekip seçimi ve özel tarih aralığı.
  const etkinSayisi =
    (filtre.ekipler.length > 0 ? 1 : 0) +
    (filtre.tarih.tur === "aralik" ? 1 : 0);
  // Gün ve karşılaştırma seçimi her zaman görünür; ekip ve tarih "Filtrele"
  // ile açılan kutuda. Hepsi aynı formda gönderilir.
  return (
    <FiltreFormu>
      <AcilirFiltre
        etkinSayisi={etkinSayisi}
        sol={
          <div className="flex flex-wrap items-end gap-3">
            <label className={ETIKET}>
              Ekiplerin günü
              <select
                name={GUN_PARAMETRESI}
                defaultValue={gorunum.seciliGun ?? ""}
                className={`${ALAN} tabular-nums`}
              >
                {gorunum.gunSecenekleri.map((gun) => (
                  <option key={gun} value={gun}>
                    {formatGun(gun)}
                  </option>
                ))}
              </select>
            </label>
            <label className={ETIKET}>
              Grafikte karşılaştır
              <select
                name={KARSILASTIR_PARAMETRESI}
                defaultValue={gorunum.karsilastirilan ?? ""}
                className={ALAN}
              >
                <option value="">Yalnızca program geneli</option>
                {gorunum.ekipAdlari.map((ad) => (
                  <option key={ad} value={ad}>
                    {ad}
                  </option>
                ))}
              </select>
            </label>
          </div>
        }
        sag={
          <>
            <FiltreleriSifirla filtre={filtre} />
            <button
              type="submit"
              className="group/goster inline-flex h-9 items-center justify-center gap-2 rounded-full bg-brand ps-4 pe-3.5 text-body-md font-medium text-primary-foreground shadow-card transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-primary-hover active:translate-y-0 motion-reduce:transition-none"
            >
              Göster
              <span className="transition-transform duration-200 ease-out group-hover/goster:translate-x-0.5 motion-reduce:transition-none">
                <Ikon ad="ok" />
              </span>
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-2 divide-y divide-border">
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
          <h2 className={BOLUM_BASLIGI}>Ekipler</h2>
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
                            className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-muted font-heading text-heading-sm text-foreground transition-colors duration-200 group-hover/satir:bg-primary group-hover/satir:text-primary-foreground"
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

      <section className="flex flex-col gap-3 border-t border-border pt-5">
        <h2 className={BOLUM_BASLIGI}>Zaman içinde</h2>
        <AktiflikGrafigi seriler={gorunum.grafik} />
      </section>
    </div>
  );
}
