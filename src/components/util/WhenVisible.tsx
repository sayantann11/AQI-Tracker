'use client';

import React, { useEffect, useRef, useState } from 'react';

interface Props {
  children: React.ReactNode;
  /** Shown until the block scrolls near the viewport. Should reserve the same height to avoid layout shift. */
  placeholder: React.ReactNode;
  /** How far before the viewport to start loading. */
  rootMargin?: string;
}

/**
 * Renders children only once the block is close to the viewport, so heavy client widgets
 * (the map, the 3D sphere) do not download or run on phones until someone scrolls to them.
 */
export function WhenVisible({ children, placeholder, rootMargin = '300px' }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (visible) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible, rootMargin]);

  return <div ref={ref}>{visible ? children : placeholder}</div>;
}
