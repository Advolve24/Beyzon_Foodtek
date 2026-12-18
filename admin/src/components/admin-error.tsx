'use client';

export default function AdminError({ retry }: { retry: () => void }) {
  return <main className="loading"><h1>Unable to load the admin portal</h1><p>The connection may be temporarily unavailable. Please try again.</p><button type="button" className="primary" onClick={retry}>Try again</button></main>;
}
