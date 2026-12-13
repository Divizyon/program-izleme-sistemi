import { gunlukTalepVerisiniGetir } from "@/lib/supabase/gunluk-talep-deposu";
import { type AdresParametreleri, ortakFiltreyiOku } from "@/lib/ortak-filtre";
import { formatGun, formatTarihSaat } from "@/lib/tarih";
import { yanitSuresiMetni } from "@/lib/yanit-suresi";

import { TalepGrafigi } from "./TalepGrafigi";
import {
  TALEP_METINLERI as M,
  TALEP_TURU_PARAMETRESI,
  TALEP_TURU_SECENEKLERI,
  talepGorunumu,
  talepTuruSecimi,
  type TalepSayilari,
} from "./talep-sayilari";

const ALAN =
  "rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring";

/**
 * Katılım görünümünde talep sayıları ve yanıt süresi (E4-T03 · US-5).
 * Ekranın rol kontrolünden sonra render edilir; talep okumasının kendi izni
 * (has_permission) okumada sorulur. Bu bölümün verisi okunamazsa yalnızca
 * burada mesaj çıkar, aktiflik bölümleri etkilenmez. Tarayıcıya yalnızca
 * sayı ve süre gider.
 */
export async function TalepBolumu({
  parametreler,
}: {
  parametreler: AdresParametreleri;
}) {
  const okuma = await gunlukTalepVerisiniGetir();
  const okumaAni = new Date();
  const tur = talepTuruSecimi(parametreler[TALEP_TURU_PARAMETRESI]);
  const { tarih } = ortakFiltreyiOku(parametreler, { ekipler: [] });
  const gorunum =
    okuma.durum === "tamam" ? talepGorunumu(okuma, tur, tarih) : null;

  return (
    <section
      aria-labelledby="talepler-baslik"
      className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="talepler-baslik" className="font-heading text-heading-md">
          {M.baslik}
        </h2>
        {gorunum && (
          <p className="text-body-sm text-muted-foreground">
            {M.sonOkuma}:{" "}
            <span className="tabular-nums text-foreground">
              {formatTarihSaat(okumaAni)}
            </span>
          </p>
        )}
      </div>
      <p className="text-body-sm text-muted-foreground">{M.aciklama}</p>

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

          <div className="flex flex-col gap-2">
            <h3 className="text-label text-muted-foreground">{M.toplam}</h3>
            <Sayilar s={gorunum.toplam} />
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="text-label text-muted-foreground">{M.grafik}</h3>
            <TalepGrafigi haftalar={gorunum.grafik} />
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="text-label text-muted-foreground">{M.haftalik}</h3>
            <table className="w-full text-left text-body-md">
              <caption className="sr-only">Haftalık talep sayıları</caption>
              <thead className="text-label text-muted-foreground">
                <tr className="border-b border-border">
                  <th scope="col" className="px-3 py-2">
                    {M.hafta}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    {M.gelen}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    {M.yanitlanan}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    {M.bekleyen}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    {M.ortalama}
                  </th>
                </tr>
              </thead>
              <tbody>
                {gorunum.haftalar.map((h) => (
                  <tr key={h.baslangic} className="border-b border-border">
                    <th
                      scope="row"
                      className="px-3 py-2 font-normal tabular-nums"
                    >
                      {formatGun(h.baslangic)} – {formatGun(h.bitis)}
                    </th>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {h.gelen}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {h.yanitlanan}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {h.bekleyen}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {yanitSuresiMetni(h.ortalamaYanitMs)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
      {kutular.map(([etiket, deger]) => (
        <div
          key={etiket}
          className="flex flex-col gap-1 rounded-md border border-border p-3"
        >
          <dt className="text-label text-muted-foreground">{etiket}</dt>
          <dd className="font-heading text-heading-md tabular-nums">{deger}</dd>
        </div>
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
      <label className="flex flex-col gap-1 text-label text-muted-foreground">
        Talep türü
        <select
          name={TALEP_TURU_PARAMETRESI}
          defaultValue={secili ?? ""}
          className={ALAN}
        >
          {TALEP_TURU_SECENEKLERI.map((s) => (
            <option key={s.deger} value={s.deger}>
              {s.ad}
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
    </form>
  );
}
