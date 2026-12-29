import Link from "next/link";

type Look = {
  /** One solid button for the main step on a screen; outline for the one beside it. */
  variant?: "solid" | "outline";
  size?: "regular" | "small";
  className?: string;
};

const look = ({ variant, size, className }: Look) =>
  ["btn", variant === "outline" && "btn-outline", size === "small" && "btn-small", className].filter(Boolean).join(" ");

type ButtonProps = Look & React.ComponentProps<"button"> & {
  /** Work is under way: the button cannot be pressed again until it is done. */
  busy?: boolean;
};

export function Button({ variant, size, className, busy, disabled, type = "button", ...props }: ButtonProps) {
  return <button {...props} type={type} disabled={disabled || busy} aria-busy={busy || undefined} className={look({ variant, size, className })} />;
}

type LinkProps = Look & React.ComponentProps<typeof Link>;

/** A link that looks like a button. Other websites and files open as ordinary links. */
export function ButtonLink({ variant, size, className, ...props }: LinkProps) {
  const style = look({ variant, size, className });
  if (typeof props.href === "string" && !props.href.startsWith("/")) return <a {...props} href={props.href} className={style} />;
  return <Link {...props} className={style} />;
}
