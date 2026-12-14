import { DurumEtiketiRozeti } from "@/components/DurumEtiketi";
import { SiralamaBasligi } from "@/components/SiralamaBasligi";
import { SiralanabilirTablo } from "@/components/SiralanabilirTablo";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
import type { DegisimYonu } from "@/lib/degisim";
import { DEVAM_SIRALAMA_ALANI } from "@/lib/devam-siralamasi";
import type { Durum } from "@/lib/durum";
import type { OrtakFiltre } from "@/lib/ortak-filtre";
import { SUREKLI_DUSUS_ETIKETI } from "@/lib/surekli-dusus";

import type { DurumluEkipOzetiSatiri } from "./ozet";

export const BOS_MESAJI = "Henüz ekip yok.";

const TABLO = "w-full border-separate border-spacing-0 text-left text-body-md";

// Başlık hücresi: büyük, koyu, Montserrat. Satır başlığı krem zeminli bir
// bant; ilk ve son hücre yuvarlak köşeli. globals.css'teki thead taban
// stilinin (12px, gri, alt çizgi) yerine geçer.
const BASLIK =
  "border-b-0 px-4 py-3 font-heading text-heading-sm text-foreground first:rounded-s-xl last:rounded-e-xl";

/**
 * Ekip özet tablosu (T-20.1). Ekip adı, mentor, katılımcı sayısı, ekip
 * ortalaması, durum etiketi (T-26.1) ve sürekli düşüş eğilimi (T-33.1) çizilir; katılımcı adı, kişi bazlı
 * sayı ya da katılımcı bağlantısı yok.
 *
 * Satırlar sırayla hafifçe yükselerek belirir; ortalama devamın yanındaki
 * çubuk açılışta soldan dolar. Hareketi azaltma tercihinde ikisi de kapalı.
 */
export function OzetTablosu({
  satirlar,
  filtre,
  esik,
}: {
  satirlar: readonly DurumluEkipOzetiSatiri[];
  /** Verilirse "Ortalama Devam" başlığı sıralanabilir (T-29.1). */
  filtre?: OrtakFiltre;
  /** Kritik eşik; verilirse Kritik çubuğu eşiğin altına indikçe koyulaşır. */
  esik?: number;
}) {
  if (satirlar.length === 0) {
    return <p className="text-body-md text-muted-foreground">{BOS_MESAJI}</p>;
  }

  const baslik = (
    <thead>
      <tr className="bg-krem">
        <th scope="col" className={BASLIK}>
          Ekip
        </th>
        <th scope="col" className={BASLIK}>
          Mentor
        </th>
        <th scope="col" className={`${BASLIK} text-right`}>
          Katılımcı
        </th>
        {filtre ? (
          <SiralamaBasligi
            filtre={filtre}
            alan={DEVAM_SIRALAMA_ALANI}
            className={BASLIK}
          >
            Ortalama Devam
          </SiralamaBasligi>
        ) : (
          <th scope="col" className={BASLIK}>
            Ortalama Devam
          </th>
        )}
        <th scope="col" className={BASLIK}>
          Durum
        </th>
        <th scope="col" className={`${BASLIK} text-right`}>
          Haftalık Değişim
        </th>
      </tr>
    </thead>
  );

  const satir = (s: DurumluEkipOzetiSatiri, i: number) => (
    <tr
      key={s.ekipId}
      style={{ animationDelay: `${120 + i * 45}ms` }}
      className={`${SATIR} motion-safe:animate-belir [&>td]:border-b [&>td]:border-border`}
    >
      <td className={`px-4 py-3 ${ILK_HUCRE}`}>
        <span className={`flex items-center gap-3 ${ILK_HUCRE_ICERIK}`}>
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-muted font-heading text-heading-sm text-foreground transition-colors duration-200 group-hover/satir:bg-primary group-hover/satir:text-primary-foreground"
          >
            {s.ad.charAt(0).toLocaleUpperCase("tr")}
          </span>
          <span className="font-medium text-foreground">{s.ad}</span>
        </span>
      </td>
      <td
        className={
          s.mentorMetni === "—"
            ? "px-4 py-3 text-muted-foreground"
            : "px-4 py-3 text-foreground"
        }
      >
        {s.mentorMetni}
      </td>
      <td className="px-4 py-3 text-right tabular-nums">{s.katilimciSayisi}</td>
      <td className="px-4 py-3">
        <OranHucresi
          oran={s.oran}
          metin={s.oranMetni}
          durum={s.durum}
          esik={esik}
        />
      </td>
      <td className="px-4 py-3">
        <DurumEtiketiRozeti durum={s.durum} />
      </td>
      <td className="px-4 py-3 text-right">
        <DegisimHucresi satir={s} />
      </td>
    </tr>
  );

  return (
    <div className="-mx-1 overflow-x-auto px-1">
      {filtre ? (
        // Sıralama tarayıcıda (T-0.16); satırlar sunucuda ilk sıralamayla
        // gelir.
        <SiralanabilirTablo
          filtre={filtre}
          className={TABLO}
          baslik={baslik}
          satirlar={satirlar.map((s, i) => ({
            anahtar: s.ekipId,
            devam: { oran: s.oran, devamsiz: s.devamsizEtkinlik },
            satir: satir(s, i),
          }))}
        />
      ) : (
        <table className={TABLO}>
          {baslik}
          <tbody>{satirlar.map(satir)}</tbody>
        </table>
      )}
    </div>
  );
}

const CUBUK_RENGI: Record<Durum, string> = {
  kritik: "bg-destructive",
  sinirda: "bg-warning",
  normal: "bg-success",
};

// Kritik çubuk eşiğin bu kadar puan altında en koyu tonuna ulaşır; en koyu
// ton, kırmızının siyahla en fazla bu oranda karışımıdır. Yalnızca görsel;
// sınıflandırma değişmez (durum lib/durum.ts'ten gelir).
const KOYULASMA_ARALIGI = 30;
const EN_FAZLA_KOYULUK = 60;

function kritikKoyulugu(oran: number, esik: number | undefined): number {
  if (esik === undefined) return 0;
  const fark = Math.max(0, esik - oran);
  return Math.round(Math.min(1, fark / KOYULASMA_ARALIGI) * EN_FAZLA_KOYULUK);
}

/**
 * Yüzde ve yanında soldan dolan ince çubuk. Çubuğun rengi durumu izler:
 * Normal yeşil, Sınırda sarı, Kritik kırmızı; Kritik eşikten uzaklaştıkça
 * koyulaşır. Durum her zaman Durum sütununda yazılı; renk tek başına anlam
 * taşımaz.
 */
function OranHucresi({
  oran,
  metin,
  durum,
  esik,
}: {
  oran: number | null;
  metin: string;
  durum: Durum | null;
  esik?: number;
}) {
  if (oran === null) {
    return <span className="text-muted-foreground tabular-nums">{metin}</span>;
  }
  const genislik = Math.max(0, Math.min(100, oran));
  const koyuluk = durum === "kritik" ? kritikKoyulugu(oran, esik) : 0;
  return (
    <span className="flex min-w-32 items-center gap-3">
      <span className="w-14 shrink-0 font-medium tabular-nums">{metin}</span>
      <span
        aria-hidden="true"
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
      >
        <span
          className={`block h-full origin-left rounded-full motion-safe:animate-dolum ${durum ? CUBUK_RENGI[durum] : "bg-primary"}`}
          style={{
            width: `${genislik}%`,
            ...(koyuluk > 0 && {
              backgroundColor: `color-mix(in srgb, var(--color-destructive), black ${koyuluk}%)`,
            }),
          }}
        />
      </span>
    </span>
  );
}

const DEGISIM_ZEMINI: Record<DegisimYonu, string> = {
  artis: "bg-success-subtle nokta-success",
  dusus: "bg-destructive-subtle nokta-destructive",
  degismedi: "bg-muted",
};

function DegisimHucresi({ satir: s }: { satir: DurumluEkipOzetiSatiri }) {
  return (
    <span className="inline-flex flex-col items-end gap-1">
      {s.degisim === null ? (
        <span className="text-muted-foreground tabular-nums">
          {s.degisimMetni}
        </span>
      ) : (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-body-sm text-foreground ${DEGISIM_ZEMINI[s.degisim.yon]}`}
        >
          {s.degisimIkonu && (
            <span aria-hidden="true" className="me-1">
              {s.degisimIkonu}
            </span>
          )}
          <span className="tabular-nums">{s.degisimMetni}</span>
        </span>
      )}
      {s.surekliDususMetni && (
        <span className="flex flex-col items-end gap-0.5 text-body-sm">
          <span className="inline-flex items-center rounded-full bg-warning-subtle px-2.5 py-0.5 text-label text-foreground nokta-warning">
            {SUREKLI_DUSUS_ETIKETI}
          </span>
          <span className="tabular-nums text-muted-foreground">
            {s.surekliDususMetni}
          </span>
        </span>
      )}
    </span>
  );
}
