"use client";

import { useState, useTransition } from "react";

import type { AcikUcluCevap } from "@/lib/envanter-ilerlemesi";

import { acikUcluCevaplariGoster } from "./actions";

// E5-T11: katılımcının envanterdeki açık uçlu ve puanlanmayan sorularının
// cevapları. Cevaplar sayfayla gelmez; düğmeye her basışta sunucudan okunur ve
// erişim kaydına yazılır (acik-uclu.ts). Yalnız katılımcı düzeyinde.

const DUGME =
  "inline-flex cursor-pointer items-center gap-1 text-body-sm font-medium text-foreground underline decoration-primary disabled:cursor-wait disabled:opacity-60";

const HATA_METINLERI: Record<number, string> = {
  400: "İstek geçersiz.",
  401: "Görmek için giriş yapın.",
  403: "Bu cevapları görme yetkiniz yok.",
  502: "Cevaplar okunamadı. Tekrar deneyin.",
  503: "Erişim kaydı yazılamadığı için cevaplar gösterilmiyor. Tekrar deneyin.",
};

const cevapYaz = (c: string[] | null) =>
  c === null || c.length === 0 ? "—" : c.join(", ");

export function AcikUcluCevaplar({
  kisiId,
  iterasyonId,
  ad,
}: {
  kisiId: string;
  iterasyonId: number;
  ad: string;
}) {
  const [cevaplar, setCevaplar] = useState<AcikUcluCevap[] | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [bekliyor, baslat] = useTransition();

  const goster = () =>
    baslat(async () => {
      const sonuc = await acikUcluCevaplariGoster(kisiId, iterasyonId);
      if (sonuc.durum === 200) {
        setCevaplar(sonuc.cevaplar);
        setHata(null);
      } else {
        setCevaplar(null);
        setHata(HATA_METINLERI[sonuc.durum]);
      }
    });

  return (
    <li className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-body-md font-medium text-foreground">{ad}</span>
        {cevaplar === null ? (
          <button
            type="button"
            className={DUGME}
            onClick={goster}
            disabled={bekliyor}
            aria-label={`${ad} · açık uçlu soruları göster`}
          >
            {bekliyor ? "Yükleniyor…" : "Açık uçlu soruları göster"}
          </button>
        ) : (
          <button
            type="button"
            className={DUGME}
            onClick={() => setCevaplar(null)}
          >
            Gizle
          </button>
        )}
      </div>
      <div aria-live="polite">
        {hata && <p className="text-body-sm text-foreground">{hata}</p>}
        {cevaplar !== null &&
          (cevaplar.length === 0 ? (
            <p className="text-body-sm text-muted-foreground">
              Yayımlanmış envanterde açık uçlu cevap yok.
            </p>
          ) : (
            <dl className="flex flex-col gap-2">
              {cevaplar.map((c) => (
                <div key={`${c.bolum}|${c.soru}`} className="flex flex-col">
                  <dt className="text-body-sm text-muted-foreground">
                    {c.bolum} · {c.soru}
                  </dt>
                  <dd className="text-body-sm text-foreground">
                    Başlangıç: {cevapYaz(c.baslangic)} · Bitiş:{" "}
                    {cevapYaz(c.bitis)}
                  </dd>
                </div>
              ))}
            </dl>
          ))}
      </div>
    </li>
  );
}
