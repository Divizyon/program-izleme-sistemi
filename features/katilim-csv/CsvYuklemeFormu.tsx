"use client";

import { useActionState } from "react";

import { csvYukle } from "./actions";
import { HataRaporu, UyariRaporu } from "./HataRaporu";
import type { CsvYuklemeSonucu } from "./kaydetme";

export function CsvYuklemeFormu() {
  const [sonuc, gonder, gonderiliyor] = useActionState(csvYukle, null);

  return (
    <div className="flex flex-col gap-6">
      <form action={gonder} className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-label text-muted-foreground">
          CSV dosyası
          <input
            type="file"
            name="dosya"
            accept=".csv,text/csv"
            required
            className="rounded-sm border border-border bg-card px-3 py-2 text-body-md text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          />
        </label>
        <button
          type="submit"
          disabled={gonderiliyor}
          className="rounded-sm bg-primary px-4 py-2 text-body-md text-primary-foreground hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
        >
          {gonderiliyor ? "Yükleniyor…" : "Yükle"}
        </button>
      </form>

      {sonuc && <Sonuc sonuc={sonuc} />}
    </div>
  );
}

function Sonuc({ sonuc }: { sonuc: CsvYuklemeSonucu }) {
  switch (sonuc.durum) {
    case "yetkisiz":
      return (
        <p role="alert" className="text-body-md text-destructive">
          {sonuc.kod === 401
            ? "Oturumunuz sona ermiş. Yeniden giriş yapın."
            : "403 Yetkisiz Erişim"}
        </p>
      );
    case "dosya_hatasi":
      return (
        <p role="alert" className="text-body-md text-destructive">
          {sonuc.mesaj}
        </p>
      );
    case "dosya_reddedildi":
      return (
        <section className="flex flex-col gap-3">
          <p role="alert" className="text-body-md text-destructive">
            Dosya işlenemedi; hiçbir satır alınmadı.
          </p>
          <HataRaporu hatalar={sonuc.hatalar} />
        </section>
      );
    case "kayit_hatasi":
      return (
        <section className="flex flex-col gap-3">
          <p role="alert" className="text-body-md text-destructive">
            {sonuc.mesaj}
          </p>
          <HataRaporu hatalar={sonuc.hatalar} />
        </section>
      );
    case "kaydedildi":
      return (
        <section className="flex flex-col gap-3">
          <h2 className="text-heading-md">Yükleme sonucu</h2>
          <p className="text-body-md">
            <span className="text-success">
              {sonuc.kaydedilenSayisi} satır kaydedildi
            </span>
            {sonuc.reddedilenSatirSayisi > 0 && (
              <>
                {" · "}
                <span className="text-destructive">
                  {sonuc.reddedilenSatirSayisi} satır reddedildi
                </span>
              </>
            )}
            {sonuc.uyarilar.length > 0 && (
              <>
                {" · "}
                <span className="text-warning">
                  {sonuc.uyarilar.length} uyarı
                </span>
              </>
            )}
          </p>
          <UyariRaporu uyarilar={sonuc.uyarilar} />
          <HataRaporu hatalar={sonuc.hatalar} />
        </section>
      );
  }
}
