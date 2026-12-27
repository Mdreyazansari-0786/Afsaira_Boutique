type Props = { title: string; text: string; level?: "h2" | "h3"; className?: string; children?: React.ReactNode };

/** Says plainly that there is nothing here yet, and what to do next. */
export function EmptyState({ title, text, level: Title = "h2", className = "", children }: Props) {
  return (
    <div className={`framed ${className}`}>
      <Title className="display-3">{title}</Title>
      <p className="text-muted mt-3 max-w-[52ch]">{text}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}
