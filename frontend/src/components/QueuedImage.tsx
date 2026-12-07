"use client";

import { useEffect, useRef, useState } from "react";
import Image, { type ImageProps } from "next/image";
import { queueImage, type QueuedImageHandle } from "@/lib/imageQueue";

// A transparent 1x1 GIF: what an image shows while it waits its turn. It is
// inline, so the waiting image costs no request.
const WAITING_SRC = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

// Drop-in replacement for next/image. Images marked for the first screen
// (`preload` or loading="eager") load straight away, as before. Every other
// image waits in the page's image queue (see lib/imageQueue): the first
// screen downloads first, then the rest in page order, each image only once
// the visitor scrolls near it.
export default function QueuedImage({ alt, onLoad, onError, ...props }: ImageProps) {
  const loadsImmediately = Boolean(props.preload || props.loading === "eager");
  const imageRef = useRef<HTMLImageElement>(null);
  const handleRef = useRef<QueuedImageHandle | null>(null);
  const [isTurn, setIsTurn] = useState(false);

  useEffect(() => {
    if (loadsImmediately || !imageRef.current) return;
    const handle = queueImage(imageRef.current, () => setIsTurn(true));
    handleRef.current = handle;
    return () => {
      handle.cancel();
      handleRef.current = null;
    };
  }, [loadsImmediately]);

  if (loadsImmediately) {
    return <Image {...props} alt={alt} onLoad={onLoad} onError={onError} />;
  }
  if (isTurn) {
    return (
      <Image
        {...props}
        alt={alt}
        ref={imageRef}
        loading="eager"
        onLoad={(event) => {
          handleRef.current?.finished();
          onLoad?.(event);
        }}
        onError={(event) => {
          handleRef.current?.finished();
          onError?.(event);
        }}
      />
    );
  }
  return <Image {...props} alt={alt} ref={imageRef} src={WAITING_SRC} unoptimized />;
}
