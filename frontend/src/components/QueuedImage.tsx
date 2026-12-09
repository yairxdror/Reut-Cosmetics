"use client";

import { useEffect, useRef, useState, type Ref, type SyntheticEvent } from "react";
import Image, { getImageProps, type ImageProps, type StaticImageData } from "next/image";
import { preload as preloadResource } from "react-dom";
import { queueImage, type QueuedImageHandle } from "@/lib/imageQueue";

// A transparent 1x1 GIF: what an image shows while it waits its turn. It is
// inline, so the waiting image costs no request.
const WAITING_SRC = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

type ImageEvent = SyntheticEvent<HTMLImageElement, Event>;

type QueuedImageProps = ImageProps & {
  // Smaller copies of a static `src`. The browser then picks the smallest
  // one that is still sharp at the image's displayed size (`sizes`) and the
  // screen's pixel density, so a phone doesn't download the desktop file.
  // The static export can't resize images itself, so the copies are files.
  srcSetVariants?: StaticImageData[];
};

function isStatic(src: ImageProps["src"]): src is StaticImageData {
  return typeof src === "object" && "src" in src;
}

// Next's <Image> drops a custom srcSet in a static export, so an image with
// variants is a plain <img> with Next's own attributes plus the srcSet. It
// renders the waiting placeholder too, so the same element just gets its
// real source when its turn comes.
function VariantImage({
  srcSetVariants,
  waiting = false,
  imageRef,
  onLoad,
  onError,
  ...props
}: ImageProps & { srcSetVariants: StaticImageData[]; waiting?: boolean; imageRef?: Ref<HTMLImageElement> }) {
  if (waiting) {
    const { props: placeholder } = getImageProps({ ...props, src: WAITING_SRC, unoptimized: true });
    // eslint-disable-next-line @next/next/no-img-element -- see VariantImage
    return <img {...placeholder} alt={props.alt} ref={imageRef} />;
  }
  const { props: imageProps } = getImageProps(props);
  const { src, ...rest } = imageProps;
  const main = props.src as StaticImageData;
  const srcSet = [...srcSetVariants, main]
    .sort((a, b) => a.width - b.width)
    .map((variant) => `${variant.src} ${variant.width}w`)
    .join(", ");
  if (props.preload) {
    preloadResource(main.src, {
      as: "image",
      imageSrcSet: srcSet,
      imageSizes: props.sizes,
      fetchPriority: props.fetchPriority,
    });
  }
  return (
    // sizes and srcSet come before src, so that when the placeholder turns
    // into the real image the browser already knows the copies and doesn't
    // start downloading the full-size src first (Next orders them the same).
    // eslint-disable-next-line @next/next/no-img-element -- next/image can't take a srcSet in a static export
    <img
      {...rest}
      alt={props.alt}
      sizes={props.sizes}
      srcSet={srcSet}
      src={src}
      ref={imageRef}
      onLoad={onLoad}
      onError={onError}
    />
  );
}

// Drop-in replacement for next/image. Images marked for the first screen
// (`preload` or loading="eager") load straight away, as before. Every other
// image waits in the page's image queue (see lib/imageQueue): the first
// screen downloads first, then the rest in page order, each image only once
// the visitor scrolls near it. Switching `loading` to "eager" later makes a
// waiting image start at once (e.g. a photo the visitor just asked for).
//
// The next/image element is mounted afresh when the real source arrives
// (key REAL_IMAGE, not the waiting placeholder's), rather than having its
// src swapped. Next hands a load to onLoad only through a ref it updates in
// a passive effect, after decode(): an image that loads at once (a copy of
// one already on the page, from the memory cache) can finish before that
// effect runs, so onLoad never fires, the image's queue slot stays taken
// until SLOT_TIMEOUT_MS and the rest of the page waits. A fresh element has
// onLoad from its first render, and Next checks img.complete on mount.
const REAL_IMAGE = "image";
const WAITING_IMAGE = "waiting";

export default function QueuedImage({ alt, onLoad, onError, srcSetVariants, ...props }: QueuedImageProps) {
  const loadsImmediately = Boolean(props.preload || props.loading === "eager");
  const imageRef = useRef<HTMLImageElement>(null);
  const handleRef = useRef<QueuedImageHandle | null>(null);
  const [isTurn, setIsTurn] = useState(false);
  const variants = srcSetVariants?.length && isStatic(props.src) ? srcSetVariants : undefined;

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
    return variants ? (
      <VariantImage {...props} alt={alt} imageRef={imageRef} onLoad={onLoad} onError={onError} srcSetVariants={variants} />
    ) : (
      <Image {...props} key={REAL_IMAGE} alt={alt} ref={imageRef} onLoad={onLoad} onError={onError} />
    );
  }
  if (isTurn) {
    const turnProps = {
      ...props,
      loading: "eager" as const,
      onLoad: (event: ImageEvent) => {
        handleRef.current?.finished();
        onLoad?.(event);
      },
      onError: (event: ImageEvent) => {
        handleRef.current?.finished();
        onError?.(event);
      },
    };
    return variants ? (
      <VariantImage {...turnProps} alt={alt} imageRef={imageRef} srcSetVariants={variants} />
    ) : (
      <Image {...turnProps} key={REAL_IMAGE} alt={alt} ref={imageRef} />
    );
  }
  return variants ? (
    <VariantImage {...props} alt={alt} imageRef={imageRef} srcSetVariants={variants} waiting />
  ) : (
    <Image {...props} key={WAITING_IMAGE} alt={alt} ref={imageRef} src={WAITING_SRC} unoptimized />
  );
}
