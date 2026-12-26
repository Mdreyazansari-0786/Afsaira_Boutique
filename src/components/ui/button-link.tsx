import Link from "next/link";

type Props = React.ComponentProps<typeof Link>;

export function ButtonLink({ className = "", ...props }: Props) {
  return <Link {...props} className={`btn ${className}`} />;
}

export function TextLink({ className = "", children, ...props }: Props) {
  return (
    <Link {...props} className={`group inline-flex min-h-11 items-center font-medium ${className}`}>
      <span className="stitch-link" data-on="">{children}</span>
    </Link>
  );
}
