"use client";

import {
  createContext,
  useContext,
  useId,
  useState,
  type ReactNode,
} from "react";

import { Ikon } from "@/components/Ikon";

/**
 * Haftalık talep tablosunda "Ortalama yanıt süresi" başlığı düğmedir
 * (deneme/ui-ux): basınca tablonun altında süre grafiği açılır, yine basınca
 * kapanır. Grafik sunucuda çizilir ve buraya `children` olarak gelir.
 */
const Durum = createContext<{
  acik: boolean;
  degistir: () => void;
  panelId: string;
} | null>(null);

function useDurum() {
  const d = useContext(Durum);
  if (d === null) throw new Error("SureGrafigiAlani dışında kullanılamaz.");
  return d;
}

export function SureGrafigiAlani({ children }: { children: ReactNode }) {
  const [acik, setAcik] = useState(false);
  const panelId = useId();
  return (
    <Durum.Provider
      value={{ acik, degistir: () => setAcik((a) => !a), panelId }}
    >
      {children}
    </Durum.Provider>
  );
}

export function SureGrafigiDugmesi({ children }: { children: ReactNode }) {
  const { acik, degistir, panelId } = useDurum();
  return (
    <button
      type="button"
      onClick={degistir}
      aria-expanded={acik}
      aria-controls={panelId}
      className={`ms-auto inline-flex items-center gap-1 px-2 py-1 text-right font-heading text-label transition-colors duration-200 ease-out motion-reduce:transition-none ${
        acik
          ? "bg-secili text-secili-yazi"
          : "border border-border bg-card text-foreground hover:bg-muted"
      }`}
    >
      {children}
      <Ikon
        ad="asagi"
        className={`size-3 transition-transform duration-200 ease-out motion-reduce:transition-none ${acik ? "rotate-180" : ""}`}
      />
    </button>
  );
}

export function SureGrafigiPaneli({ children }: { children: ReactNode }) {
  const { acik, panelId } = useDurum();
  return (
    <div id={panelId} hidden={!acik} className="motion-safe:animate-belir">
      {children}
    </div>
  );
}
