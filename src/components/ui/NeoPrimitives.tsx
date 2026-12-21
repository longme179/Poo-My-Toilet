import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export type NeoButtonVariant = "default" | "accent" | "pink" | "neutral" | "danger" | "noShadow";
export type NeoButtonSize = "default" | "sm" | "icon";

export interface NeoButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: NeoButtonVariant;
  size?: NeoButtonSize;
  fullWidth?: boolean;
}

const BUTTON_VARIANTS: Record<NeoButtonVariant, string> = {
  default: "bg-main text-main-foreground neo-snap",
  accent: "bg-accent-alt text-black neo-snap",
  pink: "bg-accent-pink text-black neo-snap",
  neutral: "bg-secondary-background text-foreground neo-snap",
  danger: "bg-danger text-white neo-snap",
  noShadow: "bg-main text-main-foreground",
};

const BUTTON_SIZES: Record<NeoButtonSize, string> = {
  default: "min-h-11 px-4 py-2.5 text-sm sm:text-base",
  sm: "min-h-9 px-3 py-1.5 text-xs sm:text-sm",
  icon: "h-10 w-10 p-0",
};

export function NeoButton({
  variant = "default",
  size = "default",
  fullWidth = false,
  className,
  type = "button",
  ...props
}: NeoButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-base border-2 border-border font-extrabold tracking-tight cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed",
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    />
  );
}

export function NeoCard({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx(
        "rounded-base border-2 border-border bg-secondary-background text-foreground shadow-shadow p-4 sm:p-5",
        className,
      )}
      {...props}
    />
  );
}

export function NeoBadge({
  variant = "default",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: "default" | "accent" | "neutral" | "danger" }) {
  const palette =
    variant === "accent"
      ? "bg-accent-alt text-black"
      : variant === "danger"
        ? "bg-danger text-white"
        : variant === "neutral"
          ? "bg-secondary-background text-foreground"
          : "bg-main text-main-foreground";
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-base border-2 border-border px-2.5 py-0.5 font-mono text-xs font-bold uppercase tracking-wide",
        palette,
        className,
      )}
      {...props}
    />
  );
}

export function NeoProgress({ value, colorClass = "bg-main" }: { value: number; colorClass?: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="h-4 w-full overflow-hidden rounded-base border-2 border-border bg-background">
      <div
        className={cx("h-full border-r-2 border-border transition-all duration-300", colorClass)}
        style={{ width: `${Math.max(clamped > 0 ? 6 : 0, clamped)}%` }}
      />
    </div>
  );
}

export function NeoInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cx(
        "w-full rounded-base border-2 border-border bg-secondary-background px-3 py-2.5 text-sm sm:text-base font-bold text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-border focus:ring-offset-2 focus:ring-offset-background",
        className,
      )}
      {...props}
    />
  );
}

export function NeoTextarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cx(
        "w-full min-h-[104px] resize-y rounded-base border-2 border-border bg-secondary-background px-3 py-2.5 text-sm sm:text-base font-bold text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-border focus:ring-offset-2 focus:ring-offset-background",
        className,
      )}
      {...props}
    />
  );
}

export function NeoDialog({
  open,
  onClose,
  title,
  maxWidthClass = "max-w-[500px]",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  maxWidthClass?: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-overlay p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={cx(
          "w-full max-h-[90dvh] overflow-y-auto rounded-base border-2 border-border bg-secondary-background text-foreground shadow-shadow-lg p-4 sm:p-5",
          maxWidthClass,
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

export function NeoMarquee({ items }: { items: string[] }) {
  const repeated = [...items, ...items, ...items, ...items];
  return (
    <div className="w-full overflow-hidden border-y-2 border-border bg-accent-alt text-black py-1.5 select-none">
      <div className="anim-marquee flex items-center gap-6 font-mono text-xs font-bold uppercase tracking-wider">
        {repeated.map((text, idx) => (
          <span key={idx} className="inline-flex items-center gap-6 whitespace-nowrap">
            <span>{text}</span>
            <span aria-hidden="true">★</span>
          </span>
        ))}
      </div>
    </div>
  );
}
