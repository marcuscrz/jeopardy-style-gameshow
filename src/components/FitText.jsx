import { useLayoutEffect, useRef } from 'react';

// Renders text at the largest font size (between min and max px) that fits its box.
export default function FitText({ text, max = 140, min = 12, className = '', as: Tag = 'div' }) {
  const outer = useRef(null);
  const inner = useRef(null);

  useLayoutEffect(() => {
    const fit = () => {
      const o = outer.current;
      const i = inner.current;
      if (!o || !i || !o.clientHeight) return;
      let lo = min;
      let hi = Math.max(min, Math.min(max, o.clientHeight));
      let best = min;
      while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2);
        i.style.fontSize = `${mid}px`;
        if (i.scrollHeight <= o.clientHeight && i.scrollWidth <= o.clientWidth) {
          best = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }
      i.style.fontSize = `${best}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(outer.current);
    document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, [text, max, min]);

  return (
    <div ref={outer} className={`fit ${className}`}>
      <Tag ref={inner} className="fit-inner">
        {text}
      </Tag>
    </div>
  );
}
