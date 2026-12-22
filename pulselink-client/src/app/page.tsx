export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="w-full max-w-2xl rounded-3xl border border-border bg-white p-10 text-center shadow-sm">
        <p className="mb-4 inline-flex rounded-full bg-secondary px-4 py-1 text-sm font-semibold tracking-wide text-primary">
          PulseLink Platform
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-primary sm:text-5xl">
          PulseLink
        </h1>
        <p className="mt-4 text-lg text-muted-foreground sm:text-xl">
          Blood Donation &amp; Community Platform
        </p>
        <div className="mx-auto mt-8 h-1 w-24 rounded-full bg-accent" />
        <p className="mt-8 text-sm text-muted-foreground">
          Frontend foundation initialized. Full application features will be built in upcoming phases.
        </p>
      </div>
    </main>
  );
}
