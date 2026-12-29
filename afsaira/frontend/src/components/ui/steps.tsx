/** A few numbered steps side by side: how something is ordered or made. */
export function Steps({ steps }: { steps: { title: string; text: string }[] }) {
  return (
    <ol className="mt-12 grid gap-x-column gap-y-9 sm:grid-cols-3">
      {steps.map((step, i) => (
        <li key={step.title} data-reveal className="border-gold border-t pt-5">
          <h3 className="font-serif text-3xl"><span className="text-muted mr-3 italic">{i + 1}</span>{step.title}</h3>
          <p className="text-muted mt-2 max-w-[36ch]">{step.text}</p>
        </li>
      ))}
    </ol>
  );
}
