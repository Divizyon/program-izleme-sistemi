"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { Ikon } from "./Ikon";

/**
 * Ekran bir sayfa penceresinin (modal) içinde mi? İçindeyse sayfa başlığı üst
 * şeride değil, pencerenin başlık şeridine taşınır (UstSeritBasligi). Değer
 * pencerenin başlık yuvasıdır; pencere dışında null.
 */
export const PencereBaslikYuvasi = createContext<{
  yuva: HTMLElement | null;
} | null>(null);

/**
 * Sayfa penceresi: bir ekranı ayrı sayfaya geçmeden, sayfanın üzerinde büyük
 * bir modalda gösterir (Ayarlar → Veri bağlantıları). app/@modal'daki
 * yakalanan (intercepting) rotalar kullanır; adres ekranın adresidir, sayfa
 * yenilenince ya da adres doğrudan açılınca ekran tam sayfa açılır.
 *
 * Yerel <dialog>: odak içeride kalır, arkası etkisizdir. Esc, kapat düğmesi ve
 * karartılmış alana tıklama pencereyi kapatır; kapatınca bir önceki adrese
 * dönülür (router.back). Pencere sayfanın büyük bölümünü kaplar. Üstte sabit
 * başlık şeridi (ekranın başlığı ve kapat düğmesi), altında içerik kayar.
 */
export function SayfaPenceresi({
  ad,
  children,
}: {
  /** Ekranın adı; pencerenin ve kapat düğmesinin erişilebilir adı. */
  ad: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const pencere = useRef<HTMLDialogElement>(null);
  const [yuva, setYuva] = useState<HTMLElement | null>(null);

  // Next 16 geri dönülen ekranı silmeden gizler (Activity). Gizlenen pencere
  // açık kalırsa sayfanın geri kalanı tıklanamaz; bu yüzden gizlenince
  // kapanır, yeniden görünürse yeniden açılır.
  useEffect(() => {
    const d = pencere.current;
    if (!d) return;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);

  function kapat() {
    router.back();
  }

  return (
    <dialog
      ref={pencere}
      aria-label={ad}
      // Esc: tarayıcı pencereyi kendisi kapatmasın; adres de geri dönsün.
      onCancel={(e) => {
        e.preventDefault();
        kapat();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) kapat();
      }}
      className="fixed inset-0 m-auto h-11/12 w-11/12 max-w-7xl overflow-hidden border border-border bg-background p-0 text-foreground shadow-md backdrop:bg-siyah/50"
    >
      <div className="flex h-full flex-col">
        {/* Başlık şeridi: ipucu kutusu içeriğin üstüne açılabilsin diye üstte. */}
        <div className="relative z-10 flex h-17 shrink-0 items-center gap-4 border-b border-border bg-card px-6">
          <div ref={setYuva} className="flex min-w-0 flex-1 items-center" />
          <button
            type="button"
            // Açılışta odak burada; başlığa gitseydi ipucu kutusu kendiliğinden açılırdı.
            autoFocus
            onClick={kapat}
            aria-label={`${ad} penceresini kapat`}
            className="inline-flex size-10 shrink-0 items-center justify-center border border-border bg-card text-foreground transition-colors duration-200 hover:bg-muted motion-reduce:transition-none"
          >
            <Ikon ad="kapat" className="size-4" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
          <PencereBaslikYuvasi value={{ yuva }}>{children}</PencereBaslikYuvasi>
        </div>
      </div>
    </dialog>
  );
}
