"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** GitHub avatar with an initial-letter fallback when the image fails. */
export function Avatar({ src, name, className }: { src: string; name: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  const box = cn("shrink-0 rounded-full bg-muted", className);

  // A server-rendered image can fail before hydration, when onError isn't attached yet.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) setFailed(true);
  }, []);

  if (failed) {
    return (
      <span aria-hidden="true" className={cn(box, "flex items-center justify-center text-[11px] font-medium text-muted-foreground")}>
        {name.charAt(0).toUpperCase()}
      </span>
    );
  }
  return <img ref={ref} src={src} alt="" loading="lazy" onError={() => setFailed(true)} className={box} />;
}
