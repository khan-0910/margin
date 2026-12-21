/** Margin wordmark: the name in the interface face, with an orange full stop. */
export default function Wordmark({ className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-baseline text-[20px] font-extrabold tracking-[-0.03em] text-ink-1 ${className}`}>
      Margin<span className="text-[var(--marker)]">.</span>
    </span>
  );
}
