import { Link } from "@/i18n/navigation";

/** Two linked nodes: a saved thing and what it connects to. */
export function BrandMark({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <rect width="24" height="24" rx="6.5" className="fill-foreground" />
      <path d="M8.5 15.5l7-7" className="stroke-background" strokeWidth="1.8" />
      <circle cx="8.5" cy="15.5" r="2.8" className="fill-background" />
      <circle cx="15.5" cy="8.5" r="2.8" className="fill-background" />
    </svg>
  );
}

export function Brand() {
  return (
    <Link href="/" dir="ltr" className="flex items-center gap-2 text-[0.95rem] font-semibold">
      <BrandMark />
      SecondBrain
    </Link>
  );
}
