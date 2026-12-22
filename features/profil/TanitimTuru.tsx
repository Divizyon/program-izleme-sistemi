"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import { DUGME_BIRINCIL } from "@/components/gorunum";

import { ADIMLAR, balonYeri, PAY, turuGorulduYap } from "./tur";

// Tanıtım turu · 207. Sayfa kararır, anlatılan öğe aydınlık kalır; okla bağlı
// balon ve ışık bir sonraki öğeye kayar. Yerel <dialog>: odak içeride kalır,
// Esc turu atlar, arkası etkisizdir. Hedefi ekranda olmayan adım atlanır
// (ör. telefonda kapalı menü). Yerler doğrudan stile yazılır: ölçüm çizimden
// sonra yapılır, yeniden çizim gerekmez.

const hedefiBul = (ad: string) =>
  document.querySelector<HTMLElement>(`[data-tur="${ad}"]`);

function gorunur(ad: string): boolean {
  const kutu = hedefiBul(ad)?.getBoundingClientRect();
  return kutu !== undefined && kutu.width > 0 && kutu.height > 0;
}

const IKINCIL =
  "inline-flex h-10 items-center justify-center border border-border bg-card px-4 text-body-md font-medium text-foreground transition-colors duration-200 hover:bg-muted motion-reduce:transition-none";

export function TanitimTuru({ kapat }: { kapat: () => void }) {
  const pencere = useRef<HTMLDialogElement>(null);
  const isikRef = useRef<HTMLDivElement>(null);
  const balonRef = useRef<HTMLDivElement>(null);
  const okRef = useRef<HTMLSpanElement>(null);
  const ileriRef = useRef<HTMLButtonElement>(null);
  const baslikId = useId();
  const metinId = useId();
  const [adimlar] = useState(() => ADIMLAR.filter((a) => gorunur(a.hedef)));
  const [no, setNo] = useState(0);
  const adim = adimlar[no];
  const hedef = adim?.hedef;
  const son = no === adimlar.length - 1;

  const yerlestir = useCallback(() => {
    const kutu = hedef && hedefiBul(hedef)?.getBoundingClientRect();
    const [isik, balon, ok] = [
      isikRef.current,
      balonRef.current,
      okRef.current,
    ];
    if (!kutu || !isik || !balon || !ok) return;
    const alan = {
      sol: kutu.left - PAY,
      ust: kutu.top - PAY,
      en: kutu.width + 2 * PAY,
      boy: kutu.height + 2 * PAY,
    };
    const yer = balonYeri(
      alan,
      { en: balon.offsetWidth, boy: balon.offsetHeight },
      { en: window.innerWidth, boy: window.innerHeight },
    );
    Object.assign(isik.style, {
      left: `${alan.sol}px`,
      top: `${alan.ust}px`,
      width: `${alan.en}px`,
      height: `${alan.boy}px`,
    });
    Object.assign(balon.style, { left: `${yer.sol}px`, top: `${yer.ust}px` });
    Object.assign(ok.style, {
      left: `${yer.ok.sol}px`,
      top: `${yer.ok.ust}px`,
    });
    ok.dataset.taraf = yer.taraf;
  }, [hedef]);

  useEffect(() => {
    // Anlatılacak öğe yoksa tur görülmüş sayılmaz, sessizce kapanır.
    if (adimlar.length === 0) kapat();
  }, [adimlar, kapat]);

  useLayoutEffect(() => {
    const d = pencere.current;
    if (!d || !hedef) return;
    if (!d.open) {
      d.showModal();
      ileriRef.current?.focus();
    }
    hedefiBul(hedef)?.scrollIntoView({ block: "nearest" });
    yerlestir();
    window.addEventListener("resize", yerlestir);
    window.addEventListener("scroll", yerlestir, true);
    return () => {
      window.removeEventListener("resize", yerlestir);
      window.removeEventListener("scroll", yerlestir, true);
    };
  }, [hedef, yerlestir]);

  if (!adim) return null;

  function git(yeni: number) {
    if (yeni < 0 || yeni >= adimlar.length) return;
    // İlk yerleşim kaymaz; kayma ilk geçişle başlar.
    if (pencere.current) pencere.current.dataset.kayar = "true";
    setNo(yeni);
    // "Geri" ilk adımda kalkar; odak hep "İleri"de durur.
    ileriRef.current?.focus();
  }

  function tus(e: KeyboardEvent) {
    if (e.key === "ArrowRight") git(no + 1);
    else if (e.key === "ArrowLeft") git(no - 1);
  }

  const bitir = () => pencere.current?.close();

  return (
    <dialog
      ref={pencere}
      aria-labelledby={baslikId}
      aria-describedby={metinId}
      onClose={() => {
        turuGorulduYap();
        kapat();
      }}
      onKeyDown={tus}
      className="group/tur fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 text-foreground backdrop:bg-transparent"
    >
      <div
        ref={isikRef}
        aria-hidden="true"
        className="tur-isigi pointer-events-none absolute rounded-lg duration-300 ease-out group-data-[kayar=true]/tur:transition-[left,top,width,height] motion-reduce:transition-none!"
      />
      <div
        ref={balonRef}
        className="absolute flex w-75 flex-col gap-3 rounded-lg border border-border bg-card p-5 shadow-md duration-300 ease-out group-data-[kayar=true]/tur:transition-[left,top] motion-reduce:transition-none!"
      >
        <span
          ref={okRef}
          aria-hidden="true"
          className="absolute size-3 rotate-45 border-border bg-card data-[taraf=alt]:border-t data-[taraf=alt]:border-l data-[taraf=sag]:border-b data-[taraf=sag]:border-l data-[taraf=ust]:border-r data-[taraf=ust]:border-b"
        />
        <div aria-live="polite" className="flex flex-col gap-2">
          <p className="text-label text-muted-foreground tabular-nums">
            {no + 1} / {adimlar.length}
          </p>
          <h2
            id={baslikId}
            className="font-heading text-heading-md text-foreground"
          >
            {adim.baslik}
          </h2>
          <p id={metinId} className="text-body-md text-muted-foreground">
            {adim.metin}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!son && (
            <button
              type="button"
              onClick={bitir}
              className="h-10 text-body-md text-muted-foreground underline decoration-gri-dolgu underline-offset-4 hover:text-foreground"
            >
              Turu atla
            </button>
          )}
          <span className="flex-1" />
          {no > 0 && (
            <button
              type="button"
              onClick={() => git(no - 1)}
              className={IKINCIL}
            >
              Geri
            </button>
          )}
          <button
            ref={ileriRef}
            type="button"
            onClick={son ? bitir : () => git(no + 1)}
            className={DUGME_BIRINCIL}
          >
            {son ? "Bitir" : "İleri"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
