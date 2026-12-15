import Link from "next/link";

import { BaslikIpucu } from "@/components/BaslikIpucu";
import { Ikon } from "@/components/Ikon";
import { PlanSekmeleri } from "@/components/PlanSekmeleri";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
import { oturumuOku } from "@/lib/oturum";
import { SAYI_ADLARI, SAYI_TURLERI } from "@/lib/plan-gerceklesme";
import { formatGun } from "@/lib/tarih";
import { EKRANLAR } from "@/lib/yetki";

import { planOzetiErisimi } from "./erisim";
import {
  listeAnahtari,
  ozetAdresi,
  ozetGorunumu,
  seciliListe,
} from "./gorunum";
import { TarihSecici } from "./TarihSecici";
import { planOzetiVerisiniOku } from "./veri";

type Parametre = string | string[] | undefined;

const BAGLANTI_SINIFI =
  "text-foreground underline decoration-primary underline-offset-2 hover:decoration-2";

const KART =
  "flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir";

const TABLO = "w-full border-separate border-spacing-0 text-left text-body-md";

// Tek şerit başlık: krem bant, uçları yuvarlak (globals.css thead taban stilinin
// yerine geçer).
const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground first:rounded-s-xl last:rounded-e-xl";

const SATIR_HUCRELERI =
  "[&>*]:border-b [&>*]:border-border [&>*]:px-3 [&>*]:py-3";

// Tablodaki sayı: tıklanınca o sayının epic'leri listelenir.
const SAYI_BAGLANTISI =
  "inline-flex h-8 min-w-9 items-center justify-center rounded-full px-2.5 font-heading text-heading-sm text-foreground tabular-nums underline decoration-primary underline-offset-2 transition-[background-color,color] duration-200 ease-out hover:bg-brand hover:text-primary-foreground hover:no-underline motion-reduce:transition-none";

const gun = (g: string | null) => (g === null ? "—" : formatGun(g));

/** Kartın ClickUp adresi; kart detay ekranı (T-54.2) gelince oraya bağlanır. */
function clickupKartAdresi(kartId: string): string {
  return `https://app.clickup.com/t/${encodeURIComponent(kartId)}`;
}

/**
 * Sprint plan / gerçekleşme özeti (T-40.1, T-40.2, US-40). Değerlendirme
 * gününü (?tarih=, varsayılan bugün) kapsayan sprintlerde, proje başına:
 * başlangıçtaki toplam epic, o güne kadar planlanan, tamamlanan ve açık. Bir
 * sayıya tıklanınca o sayının kartları listelenir. Kural
 * lib/plan-gerceklesme.ts'te. Rol sunucuda kontrol edilir.
 */
export async function PlanOzetiEkrani({
  liste,
  tarih,
}: {
  liste: Parametre;
  /** Değerlendirme tarihi (?tarih=YYYY-MM-DD, T-40.2); yoksa bugün. */
  tarih?: Parametre;
}) {
  const erisim = planOzetiErisimi(await oturumuOku());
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

  const veri = await planOzetiVerisiniOku(tarih);
  const gecmisMi = veri.durum === "tamam" && veri.secilenGun !== veri.bugun;
  const gorunum = ozetGorunumu(
    veri.durum === "hata"
      ? veri
      : {
          durum: "tamam",
          bugun: veri.bugun,
          secilenGun: veri.secilenGun,
          programVar: veri.program !== null,
          aktifSprintler: veri.aktifSprintler,
          etiketler: veri.etiketler,
          guncelDurumlar: veri.guncelDurumlar,
        },
  );
  const secili = seciliListe(gorunum, liste);
  const sayiAdi = (tur: (typeof SAYI_TURLERI)[number]) =>
    tur === "planlanan" && gecmisMi
      ? "Seçilen güne kadar planlanan"
      : SAYI_ADLARI[tur];
  const projeAdi = (ekip: string | null) =>
    ekip === null
      ? "Ekibi eşleşmemiş"
      : veri.durum === "tamam"
        ? (veri.ekipAdlari.get(ekip) ?? ekip)
        : ekip;

  return (
    <main className="flex flex-1 flex-col gap-5 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3 motion-safe:animate-belir">
        <BaslikIpucu
          baslik="Plan ve gerçekleşme"
          aciklama={[
            `${
              gecmisMi
                ? "Seçilen günü kapsayan sprintlerde sprint başında planlanan epic'ler, o güne kadar teslimi planlananlar ve bunların kaçının o gün tamamlanmış olduğu."
                : "Aktif sprintlerde sprint başında planlanan epic'ler, bugüne kadar teslimi planlananlar ve bunların kaçının tamamlandığı."
            } Her epic bir kez sayılır.`,
          ]}
        />
        {veri.durum === "tamam" && (
          <p className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-body-sm text-muted-foreground tabular-nums">
            <Ikon ad="takvim" className="size-4" />
            {veri.program ? `${veri.program.ad} · ` : ""}
            {gecmisMi
              ? `Seçilen gün: ${formatGun(veri.secilenGun)} (Bugün: ${formatGun(veri.bugun)})`
              : `Bugün: ${formatGun(veri.bugun)}`}
          </p>
        )}
      </header>

      <div className="flex flex-wrap items-end justify-between gap-3 motion-safe:animate-belir">
        <PlanSekmeleri aktif="ozet" />
        {veri.durum === "tamam" && (
          <TarihSecici secilenGun={veri.secilenGun} bugun={veri.bugun} />
        )}
      </div>

      {gorunum.tur === "mesaj" ? (
        <Kutu>
          <p className="text-body-md text-muted-foreground">{gorunum.metin}</p>
        </Kutu>
      ) : (
        <Kutu>
          <div className="-mx-1 overflow-x-auto px-1">
            <table className={TABLO}>
              <thead>
                <tr className="bg-krem">
                  <th scope="col" className={BASLIK}>
                    Proje
                  </th>
                  <th scope="col" className={BASLIK}>
                    Sprint
                  </th>
                  <th scope="col" className={BASLIK}>
                    Tarih aralığı
                  </th>
                  {SAYI_TURLERI.map((tur) => (
                    <th
                      key={tur}
                      scope="col"
                      className={`${BASLIK} text-right`}
                    >
                      {sayiAdi(tur)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {gorunum.sprintler.flatMap((s, si) => {
                  const aralik = `${formatGun(s.sprint.baslangic)} – ${formatGun(s.sprint.bitis)}`;
                  if (s.tur === "mesaj") {
                    return [
                      <tr
                        key={s.sprint.id}
                        style={{ animationDelay: `${120 + si * 45}ms` }}
                        className={`${SATIR} motion-safe:animate-belir ${SATIR_HUCRELERI}`}
                      >
                        <td className={`text-muted-foreground ${ILK_HUCRE}`}>
                          <span className={`flex ${ILK_HUCRE_ICERIK}`}>—</span>
                        </td>
                        <td className="text-foreground">{s.sprint.ad}</td>
                        <td className="whitespace-nowrap text-muted-foreground tabular-nums">
                          {aralik}
                        </td>
                        <td
                          colSpan={SAYI_TURLERI.length}
                          className="text-muted-foreground"
                        >
                          {s.metin}
                        </td>
                      </tr>,
                    ];
                  }
                  return s.projeler.map((p) => (
                    <tr
                      key={`${s.sprint.id}-${p.ekip ?? "-"}`}
                      style={{ animationDelay: `${120 + si * 45}ms` }}
                      className={`${SATIR} motion-safe:animate-belir ${SATIR_HUCRELERI}`}
                    >
                      <th
                        scope="row"
                        className={`text-left font-medium text-foreground ${ILK_HUCRE}`}
                      >
                        <span
                          className={`flex items-center gap-3 ${ILK_HUCRE_ICERIK}`}
                        >
                          <span
                            aria-hidden="true"
                            className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-muted font-heading text-heading-sm text-foreground transition-colors duration-200 group-hover/satir:bg-primary group-hover/satir:text-primary-foreground"
                          >
                            {projeAdi(p.ekip).charAt(0).toLocaleUpperCase("tr")}
                          </span>
                          {projeAdi(p.ekip)}
                        </span>
                      </th>
                      <td>
                        <Link
                          prefetch={false}
                          href={
                            veri.durum === "tamam" && gecmisMi
                              ? `/program/plan?sprint=${s.sprint.id}&tarih=${veri.secilenGun}`
                              : `/program/plan?sprint=${s.sprint.id}`
                          }
                          className={BAGLANTI_SINIFI}
                        >
                          {s.sprint.ad}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap text-muted-foreground tabular-nums">
                        {aralik}
                      </td>
                      {SAYI_TURLERI.map((tur) => (
                        <td key={tur} className="text-right tabular-nums">
                          <Link
                            prefetch={false}
                            href={
                              veri.durum === "tamam"
                                ? ozetAdresi({
                                    secilenGun: veri.secilenGun,
                                    bugun: veri.bugun,
                                    liste: listeAnahtari(
                                      s.sprint.id,
                                      p.ekip,
                                      tur,
                                    ),
                                  })
                                : `?liste=${encodeURIComponent(listeAnahtari(s.sprint.id, p.ekip, tur))}#kart-listesi`
                            }
                            aria-label={`${projeAdi(p.ekip)} · ${s.sprint.ad} · ${sayiAdi(tur)}: ${p.kartlar[tur].length} epic`}
                            className={SAYI_BAGLANTISI}
                          >
                            {p.kartlar[tur].length}
                          </Link>
                        </td>
                      ))}
                    </tr>
                  ));
                })}
              </tbody>
            </table>
          </div>
          <p className="text-body-sm text-muted-foreground">
            Tamamlanan + Açık = {sayiAdi("planlanan")}. Teslim tarihi{" "}
            {gecmisMi ? "seçilen günden" : "bugünden"} sonra olan epic, erken
            kapansa da planlananlara girmez. Sayıya tıklayınca epic&apos;ler
            listelenir.
          </p>
        </Kutu>
      )}

      {gorunum.tur === "ozet" && liste !== undefined && secili === null && (
        <Kutu>
          <p className="text-body-md text-muted-foreground">
            Seçilen liste bulunamadı. Tablodan bir sayı seçin.
          </p>
        </Kutu>
      )}

      {secili && (
        <section id="kart-listesi" className={KART}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:rounded-full before:bg-primary">
              {projeAdi(secili.ekip)} · {secili.sprint.ad} ·{" "}
              {sayiAdi(secili.tur)} ({secili.kartlar.length})
            </h2>
            <Link
              href={
                veri.durum === "tamam"
                  ? ozetAdresi({
                      secilenGun: veri.secilenGun,
                      bugun: veri.bugun,
                    })
                  : EKRANLAR.plan_ozeti.adres
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-body-sm font-medium text-foreground transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-muted motion-reduce:transition-none"
            >
              <Ikon ad="kapat" className="size-4" />
              Listeyi kapat
            </Link>
          </div>
          {secili.kartlar.length === 0 ? (
            <p className="text-body-md text-muted-foreground">
              Bu sayıda epic yok.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {secili.kartlar.map((k) => (
                <li
                  key={k.id}
                  className="flex flex-col gap-0.5 rounded-xl border border-border px-4 py-3 transition-colors duration-200 hover:bg-primary/6 motion-reduce:transition-none"
                >
                  <a
                    href={clickupKartAdresi(k.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`text-body-md ${BAGLANTI_SINIFI}`}
                  >
                    {k.ad}
                  </a>
                  <span className="text-body-sm text-muted-foreground">
                    <span className="font-mono">{k.id}</span> · ilk teslim{" "}
                    {gun(k.ilkTeslimTarihi)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {gorunum.tur === "ozet" && (
        <p className="text-body-sm text-muted-foreground">
          Sprint adına tıklayınca o sprintin başlangıç planı açılır.
        </p>
      )}
    </main>
  );
}

function Kutu({ children }: { children: React.ReactNode }) {
  return <section className={KART}>{children}</section>;
}
