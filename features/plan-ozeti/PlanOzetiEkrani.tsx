import Link from "next/link";

import { PlanSekmeleri } from "@/components/PlanSekmeleri";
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
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">Plan ve gerçekleşme</h1>
        <p className="text-body-md text-muted-foreground">
          {gecmisMi
            ? "Seçilen günü kapsayan sprintlerde sprint başında planlanan epic'ler, o güne kadar teslimi planlananlar ve bunların kaçının o gün tamamlanmış olduğu."
            : "Aktif sprintlerde sprint başında planlanan epic'ler, bugüne kadar teslimi planlananlar ve bunların kaçının tamamlandığı."}{" "}
          Her epic bir kez sayılır.
        </p>
        {veri.durum === "tamam" && (
          <p className="text-body-sm text-muted-foreground">
            {veri.program ? `${veri.program.ad} · ` : ""}
            {gecmisMi
              ? `Seçilen gün: ${formatGun(veri.secilenGun)} (Bugün: ${formatGun(veri.bugun)})`
              : `Bugün: ${formatGun(veri.bugun)}`}
          </p>
        )}
      </header>

      <PlanSekmeleri aktif="ozet" />

      {veri.durum === "tamam" && (
        <TarihSecici secilenGun={veri.secilenGun} bugun={veri.bugun} />
      )}

      {gorunum.tur === "mesaj" ? (
        <Kutu>
          <p className="text-body-md text-muted-foreground">{gorunum.metin}</p>
        </Kutu>
      ) : (
        <Kutu>
          <table className="w-full text-body-md">
            <thead>
              <tr className="border-b border-border text-left text-label text-muted-foreground">
                <th scope="col" className="px-3 py-2">
                  Proje
                </th>
                <th scope="col" className="px-3 py-2">
                  Sprint
                </th>
                <th scope="col" className="px-3 py-2">
                  Tarih aralığı
                </th>
                {SAYI_TURLERI.map((tur) => (
                  <th key={tur} scope="col" className="px-3 py-2 text-right">
                    {sayiAdi(tur)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {gorunum.sprintler.flatMap((s) => {
                const aralik = `${formatGun(s.sprint.baslangic)} – ${formatGun(s.sprint.bitis)}`;
                if (s.tur === "mesaj") {
                  return [
                    <tr key={s.sprint.id} className="border-b border-border">
                      <td className="px-3 py-2">—</td>
                      <td className="px-3 py-2">{s.sprint.ad}</td>
                      <td className="px-3 py-2 tabular-nums">{aralik}</td>
                      <td
                        colSpan={SAYI_TURLERI.length}
                        className="px-3 py-2 text-muted-foreground"
                      >
                        {s.metin}
                      </td>
                    </tr>,
                  ];
                }
                return s.projeler.map((p) => (
                  <tr
                    key={`${s.sprint.id}-${p.ekip ?? "-"}`}
                    className="border-b border-border hover:bg-muted"
                  >
                    <th scope="row" className="px-3 py-2 text-left font-medium">
                      {projeAdi(p.ekip)}
                    </th>
                    <td className="px-3 py-2">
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
                    <td className="px-3 py-2 tabular-nums">{aralik}</td>
                    {SAYI_TURLERI.map((tur) => (
                      <td
                        key={tur}
                        className="px-3 py-2 text-right tabular-nums"
                      >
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
                          className={BAGLANTI_SINIFI}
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
        <section
          id="kart-listesi"
          className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card"
        >
          <h2 className="text-heading-sm">
            {projeAdi(secili.ekip)} · {secili.sprint.ad} · {sayiAdi(secili.tur)}{" "}
            ({secili.kartlar.length})
          </h2>
          {secili.kartlar.length === 0 ? (
            <p className="text-body-md text-muted-foreground">
              Bu sayıda epic yok.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {secili.kartlar.map((k) => (
                <li key={k.id} className="flex flex-col">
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
          <Link
            href={
              veri.durum === "tamam"
                ? ozetAdresi({
                    secilenGun: veri.secilenGun,
                    bugun: veri.bugun,
                  })
                : EKRANLAR.plan_ozeti.adres
            }
            className={`text-body-sm ${BAGLANTI_SINIFI}`}
          >
            Listeyi kapat
          </Link>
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
  return (
    <section className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card">
      {children}
    </section>
  );
}
