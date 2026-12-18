interface PlaceholderPageProps {
  title: string;
  description: string;
}

/** Placeholder for screens built in later stages (History: Stage 2, Stats: Stage 3). */
export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div className="space-y-6">
      <h1 className="pt-2 text-2xl font-medium">{title}</h1>
      <div className="card p-8 text-center">
        <p className="font-medium">Coming soon</p>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
      </div>
    </div>
  );
}
