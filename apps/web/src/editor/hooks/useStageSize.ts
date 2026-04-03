import { useLayoutEffect, useState } from "react";
import type { RefObject } from "react";

export const useStageSize = (
  containerRef: RefObject<HTMLDivElement | null>,
) => {
  const [stageSize, setStageSize] = useState({ width: 1000, height: 680 });

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const updateSize = () => {
      setStageSize({
        width: Math.max(640, Math.floor(container.clientWidth)),
        height: Math.max(420, Math.floor(container.clientHeight)),
      });
    };

    updateSize();

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    return () => resizeObserver.disconnect();
  }, [containerRef]);

  return stageSize;
};
