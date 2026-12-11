import { cn } from "@/lib/utils";

interface BrandMarkProps {
  className?: string;
}

/**
 * Monograma oficial MF com curvas fluidas, em currentColor para Light e Dark mode.
 */
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 120 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("h-6 w-auto text-primary", className)}
    >
      {/* Haste esquerda inferior do M */}
      <path
        d="M12.5 22.5C21.5 23.5 26.8 29.5 28.4 39.2L22.2 76.2C21.5 80.2 17.8 82.5 13.5 82.5H4.2C2.4 82.5 1.2 80.9 1.6 79.1L12.5 22.5Z"
        fill="currentColor"
      />
      {/* Pico esquerdo superior + vale central do M */}
      <path
        d="M15.8 5.2C16.3 2.8 18.4 1.2 20.9 1.2H29.4C32.1 1.2 34.5 2.9 35.4 5.5L47.5 40.6C48.1 42.3 50.4 42.4 51.1 40.7L60.2 18.8C65.4 6.4 74.8 1.2 87.2 1.2H115.6C117.6 1.2 119 3.1 118.4 5.0C115.6 13.8 108.5 18.4 98.2 18.4H80.8C73.4 18.4 68.5 21.8 64.9 29.2L55.1 49.8C50.9 58.6 41.2 59.1 36.2 50.6L29.5 34.2C27.2 26.8 21.8 21.4 13.5 20.1L15.8 5.2Z"
        fill="currentColor"
      />
      {/* Braço médio fluido do F */}
      <path
        d="M65.6 33.4C70.2 25.6 76.8 22.2 86.2 22.2H108.4C110.3 22.2 111.6 24.0 111.0 25.8C108.2 34.0 101.6 38.2 91.8 38.2H79.4C73.2 38.2 68.8 41.2 65.8 47.4L61.6 56.2C60.6 58.3 57.5 57.9 57.1 55.6L55.2 44.8C58.8 41.4 62.2 37.6 65.6 33.4Z"
        fill="currentColor"
      />
      {/* Base inferior direita da haste do F */}
      <path
        d="M67.2 47.2C70.1 42.4 74.1 40.8 79.4 40.8H81.2L78.4 76.2C77.9 80.1 74.6 82.5 70.6 82.5H62.8C60.1 82.5 58.1 80.1 58.6 77.4L63.4 56.4C64.4 52.8 65.7 49.7 67.2 47.2Z"
        fill="currentColor"
      />
    </svg>
  );
}

interface BrandLogoProps {
  variant?: "compact" | "horizontal" | "mark";
  showTagline?: boolean;
  className?: string;
}

export function BrandLogo({
  variant = "compact",
  showTagline = false,
  className,
}: BrandLogoProps) {
  if (variant === "mark") {
    return <BrandMark className={className} />;
  }

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark
        className={variant === "horizontal" ? "h-7 sm:h-8" : "h-5 sm:h-6"}
      />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-sans font-bold lowercase tracking-[-0.04em] text-foreground",
            variant === "horizontal"
              ? "text-xl sm:text-2xl"
              : "text-lg sm:text-[19px]",
          )}
        >
          myframe
        </span>
        {showTagline && (
          <span className="mt-0.5 text-[10px] font-medium tracking-[0.06em] uppercase text-muted-foreground">
            Marketplace de Fotografia
          </span>
        )}
      </span>
    </span>
  );
}
