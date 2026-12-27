import {createFileRoute, redirect} from '@tanstack/react-router'

/** Bare "/sorting" has no page of its own — bounce to the first algorithm. */
export const Route = createFileRoute('/sorting/')({
  beforeLoad: () => {
    throw redirect({to: '/sorting/bubble-sort'})
  },
})
