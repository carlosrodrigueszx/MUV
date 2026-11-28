import { useEffect, useRef } from "react";

export function useDismissDetails() {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      const details = ref.current;
      if (details?.open && !event.composedPath().includes(details)) details.open = false;
    }

    document.addEventListener("click", closeOnOutsideClick, true);
    return () => document.removeEventListener("click", closeOnOutsideClick, true);
  }, []);

  return ref;
}
