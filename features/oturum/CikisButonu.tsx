import { cikisYap } from "./actions";

export function CikisButonu() {
  return (
    <form action={cikisYap}>
      <button
        type="submit"
        className="inline-flex h-8 items-center justify-center w-full rounded-sm bg-muted text-body-md text-foreground hover:bg-muted-hover px-3 font-medium"
      >
        Çıkış yap
      </button>
    </form>
  );
}
