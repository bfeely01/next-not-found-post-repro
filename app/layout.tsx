import { headers } from 'next/headers';

// Step 1: the root layout reads a request header, so every page, including the
// not-found page, is rendered per request instead of being built once.
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const agent = (await headers()).get('user-agent') ?? '';
  return (
    <html lang="en" data-step="1" data-next="16.6.0-canary.40" data-agent-length={agent.length}>
      <body>{children}</body>
    </html>
  );
}
