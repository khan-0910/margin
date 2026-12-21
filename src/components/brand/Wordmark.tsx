/** Margin wordmark: the name in the interface face, with an orange full stop. */
export default function Wordmark({ className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-baseline font-display text-[26px] leading-none text-ink-1 ${className}`}>
      Margin<span className="text-blue-500">.</span>
    </span>
  );
}
