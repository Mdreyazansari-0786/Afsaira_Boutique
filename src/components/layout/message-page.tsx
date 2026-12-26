type Props = { title: string; message: string; children?: React.ReactNode };

/** Shared layout for short pages: coming soon, not found and errors. */
export function MessagePage({ title, message, children }: Props) {
  return (
    <section className="wrap flex min-h-[82svh] flex-col justify-center py-36">
      <h1 className="display-2">{title}</h1>
      <p className="mt-6 max-w-[52ch] lg:text-lg">{message}</p>
      {children}
    </section>
  );
}
