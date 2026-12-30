import { notFound } from 'next/navigation';

// Workaround under test: a catch-all page that calls notFound() itself, so an
// unmatched address under /guarded is a real route and not the built-in
// /_not-found one.
export default function Unknown() {
  notFound();
}
