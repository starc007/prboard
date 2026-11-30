"use client";

import { Download, Share2 } from "lucide-react";
import { domToBlob } from "modern-screenshot";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  CenterMorphModal,
  CenterMorphModalContent,
  CenterMorphModalTrigger,
} from "@/components/motion/center-morph-modal";
import { Button } from "@/components/motion/button/base";
import { CARD_HEIGHT, CARD_WIDTH, ShareCard, type ShareCardData } from "@/components/share-card";
import { XIcon } from "@/components/x-icon";
import { formatCount } from "@/lib/format";

type Props = { data: Omit<ShareCardData, "host"> };

export function ShareDialog({ data }: Props) {
  const [open, setOpen] = useState(false);
  const [host, setHost] = useState("");
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);
  const dataKey = JSON.stringify(data);

  useEffect(() => setHost(window.location.host), []);

  // Fit the full-size card into the dialog's width.
  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!open || !frame) return;
    const fit = () => setScale(frame.clientWidth / CARD_WIDTH);
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [open]);

  // Render the PNG as soon as the dialog opens, so both buttons act on the click
  // itself. Browsers block share sheets and pop-ups that start after a long await.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setBlob(null);
    setError(false);
    (async () => {
      const node = cardRef.current;
      if (!node) return;
      await Promise.all([...node.querySelectorAll("img")].map((img) => img.decode().catch(() => {})));
      await document.fonts.ready;
      const png = await domToBlob(node, { scale: 2, type: "image/png", width: CARD_WIDTH, height: CARD_HEIGHT });
      if (!cancelled) setBlob(png);
    })().catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
    // dataKey, not data: the parent passes a new object on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dataKey, host]);

  const fileName = `prboard-${data.year}-${data.login}.png`;
  const text =
    `I merged ${formatCount(data.total)} PRs in ${data.year} and I'm #${formatCount(data.rank)} on prboard. ` +
    `How many did you ship?`;

  const download = useCallback(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [blob, fileName]);

  const shareOnX = useCallback(async () => {
    if (!blob) return;
    const file = new File([blob], fileName, { type: "image/png" });
    const url = `https://${host}`;
    // Phones: the share sheet sends the image straight to the X app.
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text: `${text} ${url}` });
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
    }
    // Desktop: X links can't carry an image, so save it and open a prefilled post to attach it to.
    download();
    const intent = new URL("https://x.com/intent/post");
    intent.searchParams.set("text", text);
    intent.searchParams.set("url", url);
    window.open(intent.toString(), "_blank", "noopener");
  }, [blob, download, fileName, host, text]);

  return (
    <CenterMorphModal open={open} onOpenChange={setOpen}>
      <CenterMorphModalTrigger>
        <Button size="sm" variant="outline">
          <Share2 className="size-3.5" aria-hidden="true" />
          Share
        </Button>
      </CenterMorphModalTrigger>

      <CenterMorphModalContent ariaLabel="Share your year" className="max-w-[40rem]">
        <div className="flex flex-col gap-4 p-5">
          <div className="pr-10">
            <h2 className="text-sm font-medium">Share your {data.year}</h2>
            <p className="text-xs text-muted-foreground">Download the card or post it on X.</p>
          </div>

          {/* The card renders at full size and is scaled down to fit; the export uses the full size. */}
          <div
            ref={frameRef}
            className="relative w-full overflow-hidden rounded-xl border border-border"
            style={{ aspectRatio: `${CARD_WIDTH} / ${CARD_HEIGHT}` }}
          >
            <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `scale(${scale})` }}>
              <ShareCard ref={cardRef} data={{ ...data, host }} />
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs text-muted-foreground" aria-live="polite">
              {error ? "Couldn't make the image. Close and try again." : blob ? "Ready to share" : "Making the image"}
            </span>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <Button size="sm" variant="secondary" onClick={download} disabled={!blob} className="whitespace-nowrap">
                <Download className="size-3.5" aria-hidden="true" />
                Download
              </Button>
              <Button size="sm" variant="primary" onClick={shareOnX} disabled={!blob} className="whitespace-nowrap">
                <XIcon className="size-3.5" />
                Share on X
              </Button>
            </div>
          </div>
        </div>
      </CenterMorphModalContent>
    </CenterMorphModal>
  );
}
