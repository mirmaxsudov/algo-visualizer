import { createFileRoute } from '@tanstack/react-router'
import { Searching } from '../../pages/Searching'

export const Route = createFileRoute('/searching/')({
  component: Searching,
})
