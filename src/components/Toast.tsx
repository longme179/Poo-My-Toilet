import { useEffect } from "react";

interface ToastProps {
  message: string | null;
  onDone: () => void;
}

export function Toast({ message, onDone }: ToastProps) {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(onDone, 2600);
    return () => window.clearTimeout(timer);
  }, [message, onDone]);

  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 z-[90] -translate-x-1/2 max-w-[calc(100vw-24px)] rounded-base border-2 border-border bg-accent-alt px-4 py-2.5 text-center font-mono text-xs sm:text-sm font-bold text-black shadow-shadow"
    >
      {message}
    </div>
  );
}
