"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState, type MouseEvent } from "react";
import { DivisorOu } from "@/components/ui";
import { buttonVariants } from "@/components/ui/button";

export function LoginSocial({ googleHref }: { googleHref?: string }) {
  const [pending, setPending] = useState(false);

  useEffect(() => {
    function restore(event: PageTransitionEvent) {
      if (event.persisted) setPending(false);
    }
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);

  if (!googleHref) return null;

  function start(event: MouseEvent<HTMLAnchorElement>) {
    if (pending) {
      event.preventDefault();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    setPending(true);
  }

  return (
    <div className="flex flex-col gap-4">
      <DivisorOu />
      <a
        href={googleHref}
        className={buttonVariants({ variant: "outline" })}
        aria-disabled={pending || undefined}
        aria-busy={pending || undefined}
        onClick={start}
      >
        {pending ? (
          <Loader2 aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" />
        ) : null}
        Continuar com Google
      </a>
      <p role="status" className="sr-only">
        {pending ? "Conectando ao Google." : ""}
      </p>
    </div>
  );
}
