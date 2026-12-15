import { AcilirSecim } from "@/components/AcilirSecim";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import { Ikon } from "@/components/Ikon";
import { SayacKarti } from "@/components/SayacKarti";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
import { gunlukTalepVerisiniGetir } from "@/lib/supabase/gunluk-talep-deposu";
import { type AdresParametreleri, ortakFiltreyiOku } from "@/lib/ortak-filtre";
import { formatKisaGun, formatTarihSaat } from "@/lib/tarih";
import { yanitSuresiMetni } from "@/lib/yanit-suresi";

import {
  SureGrafigiAlani,
  SureGrafigiDugmesi,
  SureGrafigiPaneli,
} from "./SureGrafigiAcici";
import { TalepGrafigi } from "./TalepGrafigi";
import {
  TALEP_METINLERI as M,
  TALEP_TURU_PARAMETRESI,
  TALEP_TURU_SECENEKLERI,
  talepGorunumu,
  talepTuruSecimi,
  type TalepSayilari,
} from "./talep-sayilari";

// Alt başlık (h3): küçük Montserrat.
const ALT_BASLIK = "font-heading text-heading-sm text-foreground";

// Başlık hücresi: krem bant, Montserrat; uçları yuvarlak (Ekip özeti tablosu).
const BASLIK =
  "border-b-0 px-2 py-2 align-bottom font-heading text-label text-foreground";

/**
 * Katılım görünümünde talep sayıları ve yanıt süresi (E4-T03 · US-5).
 * Ekranın rol kontrolünden sonra render edilir; talep okumasının kendi izni
 * (has_permission) okumada sorulur. Bu bölümün verisi okunamazsa yalnızca
 * burada mesaj çıkar, aktiflik bölümleri etkilenmez. Tarayıcıya yalnızca
 * sayı ve süre gider.
 */
export async function TalepBolumu({
  parametreler,
  sira = 0,
  baslikli = true,
}: {
  parametreler: AdresParametreleri;
  /** Sayfadaki sırası; kart sira × 60 ms gecikmeyle belirir. */
  sira?: number;
  /** Sayfanın kendi başlığı "Talepler" ise kart başlığı yazılmaz. */
  baslikli?: boolean;
}) {
  const okuma = await gunlukTalepVerisiniGetir();
  const okumaAni = new Date();
  const tur = talepTuruSecimi(parametreler[TALEP_TURU_PARAMETRESI]);
  const { tarih } = ortakFiltreyiOku(parametreler, { ekipler: [] });
  const gorunum =
    okuma.durum === "tamam" ? talepGorunumu(okuma, tur, tarih) : null;

  return (
    <section
      aria-label={M.baslik}
      style={{ animationDelay: `${sira * 60}ms` }}
      className="kart flex flex-col gap-5 border border-border bg-card p-5 shadow-card motion-safe:animate-belir"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {baslikli ? (
          <BaslikIpucu duzey={2} baslik={M.baslik} aciklama={[M.aciklama]} />
        ) : (
          <span />
        )}
        {gorunum && (
          <p className="inline-flex items-center gap-1.5 bg-muted px-3 py-1 text-body-sm text-muted-foreground">
            {M.sonOkuma}:{" "}
            <span className="font-medium tabular-nums text-foreground">
              {formatTarihSaat(okumaAni)}
            </span>
          </p>
        )}
      </div>

      {okuma.durum === "yetkisiz" ? (
        <p
          role="alert"
          className="text-body-md text-foreground nokta-destructive"
        >
          {M.yetkisiz}
        </p>
      ) : okuma.durum === "hata" ? (
        <p
          role="alert"
          className="text-body-md text-foreground nokta-destructive"
        >
          {okuma.mesaj}
        </p>
      ) : gorunum === null ? (
        <p className="text-body-md text-muted-foreground">{M.veriYok}</p>
      ) : (
        <>
          <TurSecimi parametreler={parametreler} secili={tur} />

          <div className="flex flex-col gap-3">
            <h3 className={ALT_BASLIK}>{M.toplam}</h3>
            <Sayilar s={gorunum.toplam} />
          </div>

          {/* Solda alt alta iki grafik, sağında haftalık tablo; sayfanın
              enini doldurmak zorunda değil (deneme/ui-ux). */}
          <div className="grid max-w-6xl grid-cols-1 items-start gap-8 xl:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-3">
              <h3 className={ALT_BASLIK}>{M.grafik}</h3>
              <TalepGrafigi haftalar={gorunum.grafik} />
            </div>

            <SureGrafigiAlani>
              <div className="flex min-w-0 flex-col gap-3">
                <h3 className={ALT_BASLIK}>{M.haftalik}</h3>
                <div className="-mx-1 overflow-x-auto px-1">
                  <table className="w-full border-separate border-spacing-0 text-left text-body-sm">
                    <caption className="sr-only">
                      Haftalık talep sayıları
                    </caption>
                    <thead>
                      <tr className="bg-krem">
                        <th scope="col" className={BASLIK}>
                          {M.hafta}
                        </th>
                        <th scope="col" className={`${BASLIK} text-right`}>
                          {M.gelen}
                        </th>
                        <th scope="col" className={`${BASLIK} text-right`}>
                          {M.yanitlanan}
                        </th>
                        <th scope="col" className={`${BASLIK} text-right`}>
                          {M.bekleyen}
                        </th>
                        <th scope="col" className={`${BASLIK} text-right`}>
                          <SureGrafigiDugmesi>{M.ortalama}</SureGrafigiDugmesi>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {gorunum.haftalar.map((h, i) => (
                        <tr
                          key={h.baslangic}
                          style={{
                            animationDelay: `${120 + Math.min(i, 20) * 45}ms`,
                          }}
                          className={`${SATIR} motion-safe:animate-belir [&>*]:border-b [&>*]:border-border [&>*]:px-2 [&>*]:py-2`}
                        >
                          <th
                            scope="row"
                            className={`font-normal whitespace-nowrap tabular-nums ${ILK_HUCRE}`}
                          >
                            <span
                              className={`flex items-center gap-2 ${ILK_HUCRE_ICERIK}`}
                            >
                              {formatKisaGun(h.baslangic)} –{" "}
                              {formatKisaGun(h.bitis)}
                            </span>
                          </th>
                          <td className="text-right tabular-nums">{h.gelen}</td>
                          <td className="text-right tabular-nums">
                            {h.yanitlanan}
                          </td>
                          <td className="text-right tabular-nums">
                            {h.bekleyen}
                          </td>
                          <td className="text-right font-medium whitespace-nowrap tabular-nums">
                            {yanitSuresiMetni(h.ortalamaYanitMs)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <SureGrafigiPaneli>
                  <TalepGrafigi haftalar={gorunum.grafik} gorunum="sure" />
                </SureGrafigiPaneli>
              </div>
            </SureGrafigiAlani>
          </div>
        </>
      )}
    </section>
  );
}

function Sayilar({ s }: { s: TalepSayilari }) {
  const kutular: [string, string][] = [
    [M.gelen, String(s.gelen)],
    [M.yanitlanan, String(s.yanitlanan)],
    [M.bekleyen, String(s.bekleyen)],
    [M.ortalama, yanitSuresiMetni(s.ortalamaYanitMs)],
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {kutular.map(([etiket, deger], i) => (
        <SayacKarti key={etiket} sira={i} etiket={etiket} deger={deger} />
      ))}
    </dl>
  );
}

/**
 * Tür seçimi kendi formunda; ekranın öteki filtreleri gizli alanlarla
 * korunur, yalnızca talep türü değişir.
 */
function TurSecimi({
  parametreler,
  secili,
}: {
  parametreler: AdresParametreleri;
  secili: string | null;
}) {
  const korunan = Object.entries(parametreler).flatMap(([ad, deger]) =>
    ad === TALEP_TURU_PARAMETRESI || deger === undefined
      ? []
      : (Array.isArray(deger) ? deger : [deger]).map((d) => [ad, d] as const),
  );
  return (
    <form method="get" className="flex flex-wrap items-end gap-3">
      {korunan.map(([ad, d], i) => (
        <input key={`${ad}-${i}`} type="hidden" name={ad} value={d} />
      ))}
      <label className="flex flex-col gap-1.5 text-body-sm font-medium text-muted-foreground">
        Talep türü
        <AcilirSecim
          name={TALEP_TURU_PARAMETRESI}
          varsayilan={secili ?? ""}
          secenekler={TALEP_TURU_SECENEKLERI.map((s) => ({
            deger: s.deger,
            etiket: s.ad,
          }))}
        />
      </label>
      <button
        type="submit"
        className="group/goster inline-flex h-10 items-center justify-center gap-2 bg-brand ps-5 pe-4 text-body-md font-medium text-primary-foreground shadow-card transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-primary-hover active:translate-y-0 motion-reduce:transition-none"
      >
        Göster
        <span className="transition-transform duration-200 ease-out group-hover/goster:translate-x-0.5 motion-reduce:transition-none">
          <Ikon ad="ok" />
        </span>
      </button>
    </form>
  );
}
