import { cikisYap } from "./actions";

export function CikisButonu() {
  return (
    <form action={cikisYap}>
      <button
        type="submit"
        className="w-full rounded-sm border border-border bg-card px-4 py-2 text-body-md text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        Çıkış yap
      </button>
    </form>
  );
}
