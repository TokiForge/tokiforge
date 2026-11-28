import { notFound } from 'next/navigation';
import { AdapterPreview } from '../preview';

export default async function Page({ params }: { params: Promise<{ adapter: string }> }) {
  const { adapter } = await params;
  if (adapter !== 'react' && adapter !== 'nextjs' && adapter !== 'vue') notFound();
  return <AdapterPreview adapter={adapter} />;
}
