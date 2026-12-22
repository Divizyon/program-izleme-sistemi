"use client";

import { useEffect, useState } from "react";

import { Ikon } from "@/components/Ikon";
import { KisiFotografi } from "@/components/KisiFotografi";
import { formatOran } from "@/lib/devam";
import { formatGun } from "@/lib/tarih";

import type { EkipKarti, KisiKarti, KonuKarti as Kart } from "./konu-karti";

const KUTU = "rounded-bildirim-kutu border border-kabuk-cizgi p-4";

function Sayilar({
  sayilar,
}: {
  sayilar: readonly { ad: string; deger: string; alt?: string }[];
}) {
  return (
    <dl className="grid grid-cols-3 gap-3">
      {sayilar.map((s) => (
        <div key={s.ad} className="flex min-w-0 flex-col gap-0.5">
          <dt className="text-label text-muted-foreground">{s.ad}</dt>
          <dd className="font-heading text-heading-md font-extrabold tabular-nums">
            {s.deger}
          </dd>
          {s.alt ? (
            <dd className="text-label text-muted-foreground">{s.alt}</dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

function farkMetni(fark: number | null): string | undefined {
  if (fark === null) return undefined;
  if (fark === 0) return "Önceki sprintle aynı";
  return `Önceki sprintten ${Math.abs(fark)} puan ${fark > 0 ? "yüksek" : "düşük"}`;
}

function Ekip({ k }: { k: EkipKarti }) {
  return (
    <>
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-kabuk bg-muted">
          <Ikon ad="ekip" />
        </span>
        <span className="flex min-w-0 flex-col">
          <b className="text-body-lg font-bold">{k.ad}</b>
          <span className="text-body-sm text-muted-foreground">
            Ekip · {k.uye} kişi
          </span>
        </span>
      </div>
      <Sayilar
        sayilar={[
          { ad: "Devam", deger: formatOran(k.oran), alt: farkMetni(k.fark) },
          {
            ad: "Kritik kişi",
            deger: String(k.kritik),
            alt: `${k.uye} kişide`,
          },
          {
            ad: "Tamamlanan iş",
            deger: k.uretim
              ? `${k.uretim.tamamlanan} / ${k.uretim.plan}`
              : "Veri yok",
            alt: k.uretim ? "Bu haftaya kadar planlanan" : undefined,
          },
        ]}
      />
      {k.haftalik.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <span className="text-label text-muted-foreground">
            Haftalık devam
          </span>
          <ul className="flex gap-2">
            {k.haftalik.map((h) => (
              <li
                key={h.hafta}
                className="flex min-w-0 flex-1 flex-col gap-1 text-label tabular-nums"
              >
                <span
                  aria-hidden="true"
                  className="flex h-1.5 overflow-hidden rounded-menu-alt bg-gri-dolgu"
                >
                  <span
                    style={{ width: `${h.oran ?? 0}%` }}
                    className="bg-kehribar"
                  />
                </span>
                <span className="font-semibold">{formatOran(h.oran)}</span>
                <span className="text-muted-foreground">{h.hafta}. hafta</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
}

function Kisi({ k }: { k: KisiKarti }) {
  return (
    <>
      <div className="flex items-center gap-3">
        <KisiFotografi
          ad={k.ad}
          fotografAdresi={null}
          piksel={44}
          sinif="size-11"
        />
        <span className="flex min-w-0 flex-col">
          <b className="text-body-lg font-bold">{k.ad}</b>
          <span className="text-body-sm text-muted-foreground">
            Katılımcı{k.ekip ? ` · ${k.ekip}` : ""}
          </span>
        </span>
      </div>
      <Sayilar
        sayilar={[
          { ad: "Devam", deger: k.oranMetni },
          { ad: "Katıldı", deger: String(k.katildi), alt: "etkinlik" },
          {
            ad: "Katılmadı",
            deger: String(k.katilmadi),
            alt: k.mazeretli > 0 ? `${k.mazeretli} mazeretli` : "etkinlik",
          },
        ]}
      />
      {k.sonEtkinlikler.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <span className="text-label text-muted-foreground">
            Son etkinlikler
          </span>
          <ul className="flex flex-col gap-1 text-body-sm">
            {k.sonEtkinlikler.map((e) => (
              <li key={e.id} className="flex items-baseline gap-3">
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  {formatGun(e.gun)}
                </span>
                <span className="min-w-0 flex-1 truncate">{e.ad}</span>
                <span className="shrink-0 font-semibold">{e.sonuc}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
}

/** Okunmuş kart. */
export function KonuKartiGorunumu({ kart }: { kart: Kart }) {
  return (
    <section
      aria-label={kart.tur === "ekip" ? "Ekip kartı" : "Katılımcı kartı"}
      className={`flex flex-col gap-4 ${KUTU}`}
    >
      {kart.tur === "ekip" ? <Ekip k={kart} /> : <Kisi k={kart} />}
    </section>
  );
}

/**
 * Bildirimin ekibi ya da katılımcısı; ayrıntı açılınca okunur. Çağıran `key`
 * olarak uyarı kimliğini verir: bildirim değişince kart baştan okunur.
 */
export function KonuKarti({ uyariId }: { uyariId: string }) {
  const [kart, setKart] = useState<Kart | "hata" | null>(null);

  useEffect(() => {
    const iptal = new AbortController();
    fetch(`/uyarilar/konu/${uyariId}`, { signal: iptal.signal })
      .then(async (c) => setKart(c.ok ? ((await c.json()) as Kart) : "hata"))
      .catch(() => {
        if (!iptal.signal.aborted) setKart("hata");
      });
    return () => iptal.abort();
  }, [uyariId]);

  if (kart === null)
    return (
      <p
        role="status"
        className={`flex min-h-64 items-center justify-center text-body-sm text-muted-foreground ${KUTU}`}
      >
        Bilgiler yükleniyor…
      </p>
    );
  if (kart === "hata")
    return (
      <p role="alert" className={`text-body-sm ${KUTU}`}>
        Ekip ya da katılımcı bilgisi gösterilemiyor. Biraz sonra yeniden
        deneyin.
      </p>
    );
  return <KonuKartiGorunumu kart={kart} />;
}
