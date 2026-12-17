"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

const MIN_PX = 192;

function maxHeightPx(): number {
  if (typeof window === "undefined") return 768;
  return Math.min(window.innerHeight * 0.7, 768);
}

function measureIframe(iframe: HTMLIFrameElement | null): number {
  if (!iframe) return MIN_PX;
  try {
    const doc = iframe.contentDocument;
    if (!doc) return MIN_PX;
    const el = doc.documentElement;
    const body = doc.body;
    const raw = Math.max(
      el?.scrollHeight ?? 0,
      el?.offsetHeight ?? 0,
      body?.scrollHeight ?? 0,
      body?.offsetHeight ?? 0,
    );
    return Math.min(Math.max(raw + 8, MIN_PX), maxHeightPx());
  } catch {
    return MIN_PX;
  }
}

export function EmailPreviewIframe({
  html,
  title,
  className,
  style,
  sandbox = "allow-same-origin",
}: {
  html: string;
  title: string;
  className?: string;
  style?: CSSProperties;
  sandbox?: string;
}) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(MIN_PX);

  const resize = useCallback(() => {
    setHeight(measureIframe(ref.current));
  }, []);

  useEffect(() => {
    resize();
  }, [html, resize]);

  useEffect(() => {
    const iframe = ref.current;
    if (!iframe) return;
    const onResize = () => setHeight(measureIframe(iframe));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <iframe
      ref={ref}
      title={title}
      className={className}
      style={{ ...style, height }}
      sandbox={sandbox}
      srcDoc={html}
      onLoad={resize}
    />
  );
}