type Props = {
  /** "note" marks something plainly, such as a sample. "solid" asks for attention. */
  tone?: "note" | "solid"; className?: string; children: React.ReactNode;
};

export function Badge({ tone = "note", className = "", children }: Props) {
  return <span className={`badge ${tone === "solid" ? "badge-solid" : "text-muted"} ${className}`}>{children}</span>;
}
