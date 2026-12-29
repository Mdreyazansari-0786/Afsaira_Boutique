/** Something the reader should know before going on, set beside a gold line. */
export function Notice({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <div className={`note ${className}`}>{children}</div>;
}
