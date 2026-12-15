import Link from "next/link";

import { oturumuOku } from "@/lib/oturum";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";
import { EKRANLAR } from "@/lib/yetki";

import { erisimKayitlariErisimi } from "./erisim";
import {
  ARAMA_EN_COK_KARAKTER,
  bugun,
  sayfaSayisi,
  SAYFA_BOYUTU,
  sorguMetni,
  suzgecOzeti,
  suzgeciOku,
  type SorguParametreleri,
} from "./sorgu";
import { goruntulemeyiKaydet } from "./kayit-yazimi";
import { erisimKayitlariniOku } from "./veri";

export const METINLER = {
  baslik: "Erişim kayıtları",
  aciklama:
    "Kişi düzeyindeki sonuçları kimin, ne zaman ve hangi ekrandan görüntülediği. Kayıtlar yalnızca eklenir; bu ekrandan değiştirilemez ya da silinemez.",
  hata: "Erişim kayıtları okunamadı.",
  kayitYazilamadi:
    "Erişim kaydı yazılamadığı için erişim kayıtları gösterilemiyor.",
  bos: "Bu süzgece uyan erişim kaydı yok.",
  aramaEslesmedi: "Bu ada uyan katılımcı bulunamadı.",
} as const;

const ALAN =
  "h-10 rounded-full border border-border bg-card px-4 text-body-md text-foreground focus-visible:border-ring";
const BASLIK =
  "border-b-0 px-3 py-2.5 text-left font-heading text-heading-sm whitespace-nowrap text-foreground first:rounded-s-xl last:rounded-e-xl";
const BAGLANTI =
  "text-foreground underline decoration-primary underline-offset-2 hover:decoration-2";

/**
 * Erişim kayıtları (E5-T09 · US-5.5.3). Rol sunucuda kontrol edilir; yetkisi
 * olmayan role ekran ve veri hiç render edilmez. Kayıtlar kullanıcının
 * oturumuyla RLS altında okunur. Ekranda değiştirme ya da silme yok. Ekran
 * katılımcı adlarını gösterdiği için açılışı da kayda geçer (Kural 5): adı
 * görünen her katılımcı için kayıt yazılır, yazılamazsa liste gösterilmez.
 */
export async function ErisimKayitlariEkrani({
  parametreler,
}: {
  parametreler: SorguParametreleri;
}) {
  const oturum = await oturumuOku();
  const erisim = erisimKayitlariErisimi(oturum);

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

  const suzgec = suzgeciOku(parametreler);
  const sonuc = await erisimKayitlariniOku(suzgec);
  const kaydedildi =
    sonuc.durum === "tamam" &&
    (await goruntulemeyiKaydet(sonuc.katilimciKimlikleri, {
      oturum,
      erisimDeposu: erisimKaydiDeposu,
    }));
  const adres = EKRANLAR.erisim_kayitlari.adres;
  const bugunGunu = bugun();

  return (
    <main className="flex flex-1 flex-col gap-5 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">{METINLER.baslik}</h1>
        <p className="max-w-3xl text-body-md text-muted-foreground">
          {METINLER.aciklama}
        </p>
      </header>

      <form
        method="get"
        action={adres}
        className="flex flex-wrap items-end gap-4 rounded-2xl border border-border bg-card p-5 shadow-card"
      >
        <label className="flex flex-col gap-1 text-label text-muted-foreground">
          Başlangıç günü
          <input
            type="date"
            name="baslangic"
            defaultValue={suzgec.baslangic ?? ""}
            max={suzgec.bitis ?? bugunGunu}
            className={ALAN}
          />
        </label>
        <label className="flex flex-col gap-1 text-label text-muted-foreground">
          Bitiş günü
          <input
            type="date"
            name="bitis"
            defaultValue={suzgec.bitis ?? ""}
            min={suzgec.baslangic ?? undefined}
            max={bugunGunu}
            className={ALAN}
          />
        </label>
        <label className="flex flex-col gap-1 text-label text-muted-foreground">
          Katılımcı (ad ya da soyad)
          <input
            type="search"
            name="katilimci"
            defaultValue={suzgec.katilimci}
            maxLength={ARAMA_EN_COK_KARAKTER}
            autoComplete="off"
            className={`${ALAN} w-64`}
          />
        </label>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="h-10 rounded-full bg-primary ps-4 pe-5 font-medium text-primary-foreground shadow-card hover:bg-primary-hover"
          >
            Süz
          </button>
          <Link href={adres} className={BAGLANTI}>
            Süzgeci temizle
          </Link>
        </div>
      </form>

      {suzgec.uyari !== null && (
        <p role="status" className="text-body-md text-foreground nokta-warning">
          {suzgec.uyari}
        </p>
      )}

      {sonuc.durum === "hata" || !kaydedildi ? (
        <p
          role="alert"
          className="text-body-md text-foreground nokta-destructive"
        >
          {sonuc.durum === "hata" ? METINLER.hata : METINLER.kayitYazilamadi}
        </p>
      ) : (
        <section
          aria-label="Erişim kayıtları listesi"
          className="flex flex-col gap-3"
        >
          <p className="text-body-md text-muted-foreground">
            {sonuc.toplam} kayıt · {suzgecOzeti(suzgec)} · en yeni üstte
            {sonuc.aramaKesildi &&
              " · arama çok sayıda katılımcıyla eşleşti, ilk eşleşenler gösteriliyor; aramayı daraltın"}
          </p>

          {sonuc.satirlar.length === 0 ? (
            <p className="text-body-md text-muted-foreground">
              {sonuc.aramaEslesmedi ? METINLER.aramaEslesmedi : METINLER.bos}
            </p>
          ) : (
            <div className="-mx-1 overflow-x-auto px-1">
              <table className="w-full border-separate border-spacing-0 text-left text-body-md">
                <caption className="sr-only">
                  Erişim kayıtları, en yeniden eskiye
                </caption>
                <thead>
                  <tr className="bg-krem">
                    {[
                      "Tarih ve saat",
                      "Görüntüleyen",
                      "Görüntülenen katılımcı",
                      "Ekran",
                    ].map((b) => (
                      <th key={b} scope="col" className={BASLIK}>
                        {b}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sonuc.satirlar.map((k) => (
                    <tr
                      key={k.id}
                      className="[&>*]:border-b [&>*]:border-border [&>*]:px-3 [&>*]:py-3"
                    >
                      <td className="whitespace-nowrap tabular-nums">
                        <time dateTime={k.zamanIso}>{k.zaman}</time>
                      </td>
                      <td>{k.goruntuleyen}</td>
                      <td>{k.katilimci}</td>
                      <td>{k.ekran}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Sayfalama adres={adres} suzgec={suzgec} toplam={sonuc.toplam} />
        </section>
      )}
    </main>
  );
}

function Sayfalama({
  adres,
  suzgec,
  toplam,
}: {
  adres: string;
  suzgec: ReturnType<typeof suzgeciOku>;
  toplam: number;
}) {
  const son = sayfaSayisi(toplam);
  if (son <= 1) return null;
  return (
    <nav aria-label="Sayfalar" className="flex items-center gap-4 text-body-md">
      {suzgec.sayfa > 1 && (
        <Link
          href={`${adres}${sorguMetni(suzgec, suzgec.sayfa - 1)}`}
          className={BAGLANTI}
        >
          Önceki
        </Link>
      )}
      <span className="text-muted-foreground tabular-nums">
        Sayfa {suzgec.sayfa} / {son} · sayfada en çok {SAYFA_BOYUTU} kayıt
      </span>
      {suzgec.sayfa < son && (
        <Link
          href={`${adres}${sorguMetni(suzgec, suzgec.sayfa + 1)}`}
          className={BAGLANTI}
        >
          Sonraki
        </Link>
      )}
    </nav>
  );
}
