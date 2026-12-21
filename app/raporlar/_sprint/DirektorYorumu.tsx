"use client";

import {
  createContext,
  useContext,
  useId,
  useState,
  type ReactNode,
} from "react";

// Sprint kapanışındaki direktör yorumu (Sprint raporu V1). Yorum sayfada
// yazılır ve PDF önizlemesine aynen geçer; kaydedilmez (kayıt yeri PO'ya
// soruldu). Sayfadan çıkınca silinir.

const Yorum = createContext<{
  metin: string;
  degistir: (metin: string) => void;
}>({ metin: "", degistir: () => {} });

export function YorumSaglayici({ children }: { children: ReactNode }) {
  const [metin, degistir] = useState("");
  return (
    <Yorum.Provider value={{ metin, degistir }}>{children}</Yorum.Provider>
  );
}

/** PDF'e giden yorum; boşsa "Yorum eklenmedi.". */
export function useYorum(): string {
  const { metin } = useContext(Yorum);
  return metin.trim() ? metin : "Yorum eklenmedi.";
}

export function YorumAlani() {
  const { metin, degistir } = useContext(Yorum);
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="font-heading text-body-md font-bold text-foreground"
      >
        Direktör yorumu
      </label>
      <textarea
        id={id}
        value={metin}
        onChange={(e) => degistir(e.target.value)}
        rows={4}
        maxLength={1000}
        placeholder="Kısa yorumunuzu yazın"
        className="w-full resize-none rounded-md border border-border bg-card px-3 py-2.5 text-body-md text-foreground transition-colors duration-200 placeholder:text-muted-foreground focus-visible:border-ring motion-reduce:transition-none"
      />
      <p className="text-body-sm text-muted-foreground">
        Yorum PDF&apos;e eklenir; sayfadan çıkınca silinir.
      </p>
    </div>
  );
}
