import Link from "next/link";

const area = "group inline-flex min-h-11 items-center font-medium";

/** A link on a line of its own, underlined with running stitch. */
export function TextLink({ className = "", children, ...props }: React.ComponentProps<typeof Link>) {
  return (
    <Link {...props} className={`${area} ${className}`}>
      <span className="stitch-link" data-on="">{children}</span>
    </Link>
  );
}

/** The same look for something that happens on this page, such as "Back" or "Close". */
export function TextButton({ className = "", children, type = "button", ...props }: React.ComponentProps<"button">) {
  return (
    <button {...props} type={type} className={`${area} cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 ${className}`}>
      <span className="stitch-link" data-on="">{children}</span>
    </button>
  );
}
