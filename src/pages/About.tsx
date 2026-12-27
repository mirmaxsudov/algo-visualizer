export function About() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-2xl font-semibold">About this project</h1>
      <p className="mt-4 text-text-muted">
        AlgoViz is an interactive playground for understanding how classic
        algorithms work. Each visualization steps through the algorithm one
        operation at a time, highlighting the exact line of code running and
        narrating what happens — so the logic is never a black box.
      </p>

      <h2 className="mt-8 text-lg font-semibold">How it works</h2>
      <p className="mt-2 text-text-muted">
        Every algorithm is written as a pure function that produces a list of
        &ldquo;steps&rdquo; — snapshots of its internal state. A shared player
        engine then replays those steps with play, pause, step, scrub, and
        speed controls. This keeps the algorithm code clean and makes every
        visualization behave consistently.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Built with</h2>
      <p className="mt-2 text-text-muted">
        React, TypeScript, Vite, React Router, and Tailwind CSS.
      </p>
    </div>
  )
}
