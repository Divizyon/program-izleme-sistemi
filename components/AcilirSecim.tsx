"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";

import { Ikon } from "./Ikon";

/**
 * Açılır seçim (deneme/ui-ux; React Bits "GlideSelect" uyarlaması,
 * bağımlılıksız). Yerel `<select>` yerine kullanılır: düğmeye basınca altında
 * küçük bir liste açılır, satırlar sırayla belirir (liste-ogesi), fare
 * satırlar üzerinde gezerken vurgu satırdan satıra kayar, seçili satırın
 * sağında tik durur.
 *
 * Form içinde `name` verilirse değer gizli bir alanla gönderilir (GET
 * filtre formları aynen çalışır; `required` da denetlenir). Form dışında
 * `deger` + `degisince` ile denetimli kullanılır.
 *
 * Liste `document.body`'ye taşınır (portal): taşan kutular ya da açılır
 * filtre listesi içinde kırpılmaz. Klavye: Aşağı/Yukarı, Home/End, Enter /
 * Boşluk, Esc, Tab ve harfle atlama.
 */

export interface AcilirSecimSecenegi {
  deger: string;
  etiket: string;
  devreDisi?: boolean;
  /** Satırın sağında soluk kısa not (ör. "48 kişi"); düğmede görünmez. */
  not?: string;
}

const SATIR_PX = 36; // h-9
const ARALIK_PX = 6;

/** Açılır seçim listesinin kökü; dış tıklama denetimleri bunu tanır. */
export const ACILIR_SECIM_LISTESI = "data-acilir-secim-listesi";

export function AcilirSecim({
  secenekler,
  name,
  deger,
  varsayilan,
  degisince,
  yerTutucu = "Seçin",
  required = false,
  disabled = false,
  className = "",
  yalnizOk = false,
  onEtiket,
  id,
  "aria-label": ariaLabel,
}: {
  secenekler: readonly AcilirSecimSecenegi[];
  /** Form alanı adı; verilirse değer gizli alanla gönderilir. */
  name?: string;
  /** Denetimli değer. */
  deger?: string;
  /** Denetimsiz başlangıç değeri. */
  varsayilan?: string;
  degisince?: (deger: string) => void;
  /** Hiçbir seçenek seçili değilken düğmede görünür. */
  yerTutucu?: string;
  required?: boolean;
  disabled?: boolean;
  /** Düğmeye eklenecek sınıflar (ör. genişlik). */
  className?: string;
  id?: string;
  "aria-label"?: string;
  /** Düğmede yalnız aşağı ok görünür (seçili etiket ekran okuyucuya kalır). */
  yalnizOk?: boolean;
  /** Düğmede seçili etiketin önünde soluk kısa ad (ör. "Program"). */
  onEtiket?: string;
}) {
  const kimlik = useId();
  const [ic, setIc] = useState(varsayilan ?? "");
  const simdiki = deger ?? ic;
  const secili = secenekler.findIndex((s) => s.deger === simdiki);
  const notVar = secenekler.some((s) => s.not);

  const [acik, setAcik] = useState(false);
  const [etkin, setEtkin] = useState<number | null>(null);
  const [konum, setKonum] = useState<CSSProperties>({});
  const dugmeRef = useRef<HTMLButtonElement | null>(null);
  const listeRef = useRef<HTMLDivElement | null>(null);

  const ac = (klavyeyle: boolean) => {
    if (disabled) return;
    setEtkin(secili >= 0 ? secili : klavyeyle ? ilkSecilebilir() : null);
    setAcik(true);
  };
  const kapat = () => {
    setAcik(false);
    setEtkin(null);
  };
  const ilkSecilebilir = () => {
    const i = secenekler.findIndex((s) => !s.devreDisi);
    return i >= 0 ? i : null;
  };
  const sec = (i: number) => {
    const s = secenekler[i];
    if (!s || s.devreDisi) return;
    if (s.deger !== simdiki) {
      if (deger === undefined) setIc(s.deger);
      degisince?.(s.deger);
    }
    kapat();
    dugmeRef.current?.focus({ preventScroll: true });
  };

  // Listeyi düğmenin altına (yer yoksa üstüne) yerleştirir.
  useLayoutEffect(() => {
    if (!acik) return;
    const yerlestir = () => {
      const d = dugmeRef.current;
      const l = listeRef.current;
      if (!d || !l) return;
      const r = d.getBoundingClientRect();
      const yukseklik = l.offsetHeight;
      const altaSigar =
        r.bottom + ARALIK_PX + yukseklik <= window.innerHeight ||
        r.top - ARALIK_PX - yukseklik < 0;
      // Notlu satırlarda (ör. "48 kişi") ad ve not yan yana sığsın.
      const genislik = Math.max(r.width, notVar ? 260 : 200);
      const sol = Math.min(r.left, window.innerWidth - genislik - 8);
      setKonum({
        position: "fixed",
        left: Math.max(8, sol),
        width: genislik,
        top: altaSigar ? r.bottom + ARALIK_PX : r.top - ARALIK_PX - yukseklik,
        transformOrigin: altaSigar ? "top left" : "bottom left",
      });
    };
    yerlestir();
    window.addEventListener("resize", yerlestir);
    window.addEventListener("scroll", yerlestir, true);
    return () => {
      window.removeEventListener("resize", yerlestir);
      window.removeEventListener("scroll", yerlestir, true);
    };
  }, [acik, notVar]);

  // Dışarı tıklayınca kapanır.
  useEffect(() => {
    if (!acik) return;
    const disari = (e: PointerEvent) => {
      const h = e.target as Node;
      if (dugmeRef.current?.contains(h) || listeRef.current?.contains(h)) {
        return;
      }
      kapat();
    };
    document.addEventListener("pointerdown", disari, true);
    return () => document.removeEventListener("pointerdown", disari, true);
  }, [acik]);

  // Etkin satır görünür kalsın (klavyeyle gezerken). Yalnızca listenin
  // kendisi kaydırılır: scrollIntoView sayfayı da kaydırıyordu; liste henüz
  // yerine oturmadan sayfanın sonunda durduğu için açılınca sayfa en alta
  // atlıyordu.
  useEffect(() => {
    if (!acik || etkin === null) return;
    const satir = document.getElementById(`${kimlik}-${etkin}`);
    const kutu = document.getElementById(`${kimlik}-liste`);
    if (!satir || !kutu) return;
    const ust = satir.offsetTop;
    const alt = ust + satir.offsetHeight;
    if (ust < kutu.scrollTop) kutu.scrollTop = ust;
    else if (alt > kutu.scrollTop + kutu.clientHeight) {
      kutu.scrollTop = alt - kutu.clientHeight;
    }
  }, [acik, etkin, kimlik]);

  const git = (i: number, yon: 1 | -1) => {
    const n = secenekler.length;
    for (let k = 0; k < n; k++) {
      const j = Math.min(n - 1, Math.max(0, i + k * yon));
      if (!secenekler[j]?.devreDisi) return j;
      if (j === 0 || j === n - 1) break;
    }
    return etkin;
  };

  const tus = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const k = e.key;
    if (!acik) {
      if (["Enter", " ", "ArrowDown", "ArrowUp"].includes(k)) {
        e.preventDefault();
        ac(true);
      }
      return;
    }
    const simdi = etkin ?? Math.max(0, secili);
    if (k === "ArrowDown" || k === "ArrowUp") {
      e.preventDefault();
      setEtkin(
        etkin === null
          ? simdi
          : git(
              simdi + (k === "ArrowDown" ? 1 : -1),
              k === "ArrowDown" ? 1 : -1,
            ),
      );
    } else if (k === "Home" || k === "End") {
      e.preventDefault();
      setEtkin(k === "Home" ? git(0, 1) : git(secenekler.length - 1, -1));
    } else if (k === "Enter" || k === " ") {
      e.preventDefault();
      if (etkin !== null) sec(etkin);
      else kapat();
    } else if (k === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      kapat();
    } else if (k === "Tab") {
      kapat();
    } else if (k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const harf = k.toLocaleLowerCase("tr");
      const n = secenekler.length;
      for (let a = 1; a <= n; a++) {
        const j = (simdi + a) % n;
        const s = secenekler[j];
        if (!s.devreDisi && s.etiket.toLocaleLowerCase("tr").startsWith(harf)) {
          setEtkin(j);
          break;
        }
      }
    }
  };

  return (
    <>
      <button
        ref={dugmeRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={acik}
        aria-controls={acik ? `${kimlik}-liste` : undefined}
        aria-required={required || undefined}
        aria-activedescendant={
          acik && etkin !== null ? `${kimlik}-${etkin}` : undefined
        }
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (acik ? kapat() : ac(false))}
        onKeyDown={tus}
        className={`inline-flex items-center text-left text-body-md text-foreground transition-colors duration-200 ease-out hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 aria-expanded:bg-muted motion-reduce:transition-none ${
          yalnizOk
            ? "size-11 justify-center"
            : "h-10 min-w-40 justify-between gap-2 border border-border bg-card ps-4 pe-3"
        } ${className}`}
      >
        {onEtiket && !yalnizOk ? (
          <span className="shrink-0 text-body-sm text-muted-foreground">
            {onEtiket}
          </span>
        ) : null}
        <span
          className={`truncate ${yalnizOk ? "sr-only" : ""} ${secili < 0 ? "text-muted-foreground" : ""} ${onEtiket ? "flex-1 font-semibold" : ""}`}
        >
          {secili >= 0 ? secenekler[secili].etiket : yerTutucu}
        </span>
        <span
          aria-hidden="true"
          className={`shrink-0 text-muted-foreground transition-transform duration-200 ease-out motion-reduce:transition-none ${
            acik ? "rotate-180" : ""
          }`}
        >
          <Ikon ad="asagi" className="size-3.5" />
        </span>
      </button>
      {name !== undefined && (
        <input
          type="text"
          name={name}
          value={simdiki}
          required={required}
          onChange={() => {}}
          // Görünmez; yalnızca form gönderimi ve zorunluluk denetimi için.
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          onFocus={() => dugmeRef.current?.focus()}
        />
      )}
      {acik &&
        createPortal(
          <div
            ref={listeRef}
            {...{ [ACILIR_SECIM_LISTESI]: "" }}
            data-acik="true"
            style={konum}
            className="acilir-secim-liste z-50 overflow-hidden rounded-md border border-border bg-card p-1 shadow-lg"
          >
            <div
              id={`${kimlik}-liste`}
              role="listbox"
              aria-label={ariaLabel}
              className="liste-kaydirma relative flex max-h-72 flex-col overflow-y-auto"
              onPointerLeave={() => setEtkin(null)}
            >
              {/* Kayan vurgu */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 top-0 h-9 bg-muted transition-[translate,opacity] duration-200 ease-out motion-reduce:transition-none ${
                  etkin === null ? "opacity-0" : "opacity-100"
                }`}
                style={{ translate: `0 ${(etkin ?? 0) * SATIR_PX}px` }}
              />
              {secenekler.map((s, i) => (
                <div
                  key={`${s.deger}-${i}`}
                  id={`${kimlik}-${i}`}
                  role="option"
                  aria-selected={i === secili}
                  aria-disabled={s.devreDisi || undefined}
                  onPointerEnter={() => !s.devreDisi && setEtkin(i)}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => sec(i)}
                  style={{ "--sira": Math.min(i, 12) } as CSSProperties}
                  className={`liste-ogesi relative flex h-9 shrink-0 cursor-pointer items-center gap-2 px-3 text-body-md text-foreground select-none aria-disabled:cursor-default aria-disabled:text-muted-foreground ${
                    i === secili ? "font-semibold" : ""
                  }`}
                >
                  <span className="min-w-0 flex-1 truncate">{s.etiket}</span>
                  {s.not ? (
                    <span className="shrink-0 text-body-sm font-normal text-muted-foreground">
                      {s.not}
                    </span>
                  ) : null}
                  {i === secili && (
                    <span className="inline-flex size-5 shrink-0 items-center justify-center bg-primary text-primary-foreground">
                      <Ikon ad="tik" className="size-3.5" />
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
