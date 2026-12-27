type Props = Omit<React.ComponentProps<"button">, "aria-label"> & {
  /** Said by screen readers, since the button shows only an icon. */
  label: string;
  framed?: boolean;
};

export function IconButton({ label, framed, className = "", type = "button", ...props }: Props) {
  return <button {...props} type={type} aria-label={label} className={`icon-btn ${framed ? "icon-btn-framed" : ""} ${className}`} />;
}
