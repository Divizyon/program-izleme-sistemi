import { FiltreFormu } from "@/components/FiltreFormu";
import { EkipCokluSecim } from "@/components/EkipCokluSecim";
import { FiltreleriSifirla } from "@/components/FiltreleriSifirla";
import { IlkYuklemeHatasi } from "@/components/IlkYuklemeHatasi";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import { TarihAraligiSecici } from "@/components/TarihAraligiSecici";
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
  "rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring";
const ETIKET = "flex flex-col gap-1 text-label text-muted-foreground";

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
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">Günlük aktifliği</h1>
        <p className="text-body-md text-muted-foreground">
          Dijital Günlük&apos;e kayıt bırakan katılımcıların oranı: o gün kayıt
          bırakan katılımcı sayısı ÷ o gün programa başlamış katılımcı sayısı.
          Aynı kişinin aynı gündeki kayıtları bir kez sayılır; gizli kayıtlar da
          sayılır, kayıt içeriği gösterilmez. Devre dışı katılımcılar ve silinen
          girdiler sayılmaz.
        </p>
      </header>

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
        {gorunum && <Filtreler gorunum={gorunum} />}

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
      <TalepBolumu parametreler={parametreler} />
    </main>
  );
}

function Filtreler({ gorunum }: { gorunum: Gorunum }) {
  const { filtre } = gorunum;
  const sinir = programSiniri(gorunum.programGunleri);
  return (
    <FiltreFormu className="flex flex-wrap items-end gap-3">
      <EkipCokluSecim
        // Anahtar filtre değişince bileşeni sıfırlar; ön ek, iki seçicinin
        // anahtarı boşken çakışmasını önler.
        key={`ekip:${filtre.ekipler.join("|")}`}
        secenekler={gorunum.ekipAdlari}
        secili={filtre.ekipler}
      />
      <TarihAraligiSecici
        key={`tarih:${ortakFiltreSorgusu(
          filtreyiDegistir(ORTAK_FILTRE_VARSAYILAN, { tarih: filtre.tarih }),
        )}`}
        tarih={filtre.tarih}
        sinir={sinir}
      />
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
      <button
        type="submit"
        className="inline-flex h-8 items-center justify-center rounded-sm bg-primary px-3 text-body-md font-medium text-primary-foreground hover:bg-primary-hover"
      >
        Göster
      </button>
      <FiltreleriSifirla filtre={filtre} />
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
      <section className="flex flex-col gap-2">
        <h2 className="font-heading text-heading-md">Program günleri</h2>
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
          <table className="w-full text-left text-body-md">
            <caption className="sr-only">
              Program günlerine göre Günlük aktifliği
            </caption>
            <thead className="text-label text-muted-foreground">
              <tr className="border-b border-border">
                <th scope="col" className="px-3 py-2">
                  Gün
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Kayıt bırakan
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Programa başlamış
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Oran
                </th>
              </tr>
            </thead>
            <tbody>
              {gorunum.gunler.map((g) => (
                <tr key={g.gun} className="border-b border-border">
                  <th
                    scope="row"
                    className="px-3 py-2 font-normal tabular-nums"
                  >
                    {formatGun(g.gun)}
                  </th>
                  {g.gelecek ? (
                    <td colSpan={3} className="px-3 py-2">
                      <span className="sr-only">Henüz gelmedi</span>
                    </td>
                  ) : (
                    <>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {g.kisiSayisi}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {g.payda}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {formatOran(g.oran)}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-heading text-heading-md">Ekipler</h2>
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
          <table className="w-full text-left text-body-md">
            <caption className="sr-only">
              Seçilen günde ekiplerin Günlük aktifliği
            </caption>
            <thead className="text-label text-muted-foreground">
              <tr className="border-b border-border">
                <th scope="col" className="px-3 py-2">
                  Ekip
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Kayıt bırakan / üye
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Oran
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Aralık ortalaması
                </th>
              </tr>
            </thead>
            <tbody>
              {gorunum.ekipSatirlari.map((e) => (
                <tr key={e.ad} className="border-b border-border">
                  <th scope="row" className="px-3 py-2 font-normal">
                    {e.ad}
                  </th>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {e.kisiSayisi} / {e.uyeSayisi}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatOran(e.oran)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatOran(e.ortalama)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-heading text-heading-md">Zaman içinde</h2>
        <AktiflikGrafigi seriler={gorunum.grafik} />
      </section>
    </div>
  );
}
