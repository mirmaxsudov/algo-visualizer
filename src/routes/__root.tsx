import { createRootRoute, Link, Outlet } from '@tanstack/react-router'
import { Navbar } from '../components/Navbar'

/** App shell: persistent navbar + the active route rendered into the outlet. */
export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFound,
})

function RootLayout() {
  return (
    <div className="min-h-full">
      <Navbar />
      <main>
        <Outlet />
      </main>
    </div>
  )
}

function NotFound() {
  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-text-muted">That route doesn’t exist (yet).</p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
      >
        ← Back home
      </Link>
    </div>
  )
}
