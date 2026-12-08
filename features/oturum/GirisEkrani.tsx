import { donusAdresi } from "./donus";
import { GirisFormu } from "./GirisFormu";

/** Giriş ekranı: e-posta ve parola. Kayıt kapalı; hesaplar davetle açılır. */
export async function GirisEkrani({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { sonra } = await searchParams;

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <section className="flex w-full max-w-sm flex-col gap-6 rounded-md border border-border bg-card p-6 shadow-md">
        <header className="flex flex-col gap-1">
          <h1 className="font-serif text-heading-lg">Program İzleme Sistemi</h1>
          <p className="text-body-md text-muted-foreground">
            Davetle açılan hesabınızla giriş yapın.
          </p>
        </header>
        <GirisFormu sonra={donusAdresi(sonra)} />
      </section>
    </main>
  );
}
