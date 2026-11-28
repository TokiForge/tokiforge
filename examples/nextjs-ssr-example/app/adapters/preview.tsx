'use client';
import { useEffect, useRef, useState } from 'react';
import { ThemeProvider as ReactProvider } from '@tokiforge/react';
import { ThemeProvider as NextProvider } from '@tokiforge/nextjs';
import { createApp, defineComponent, h } from 'vue';
import { provideTheme } from '@tokiforge/vue';
import harbor from '../../../storefront/tokens.json';
import orchard from '../../../storefront/orchard/tokens.json';

const tenants = [harbor, orchard].map(tokens => ({
  themes: [
    { name: 'light', tokens: { accent: { value: tokens.palette.brand.$value } } },
    { name: 'dark', tokens: { accent: { value: tokens.palette.ink.$value } } },
  ],
}));
type Config = typeof tenants[number];
const options = { selector: '.adapter-preview', prefix: 'preview', storageKey: 'preview-theme' };

function VueScope({ config }: { config: Config }) {
  const target = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const app = createApp(defineComponent({
      setup() {
        provideTheme(config, options);
        return () => h('span', 'Vue');
      },
    }));
    app.mount(target.current!);
    return () => app.unmount();
  }, [config]);
  return <div ref={target} />;
}

export function AdapterPreview({ adapter }: { adapter: 'react' | 'nextjs' | 'vue' }) {
  const [tenant, setTenant] = useState(0);
  const [visible, setVisible] = useState(true);
  const Provider = adapter === 'react' ? ReactProvider : NextProvider;
  return <main>
    <h1>{adapter} tenant preview</h1>
    <button onClick={() => setTenant(1 - tenant)}>Switch tenant</button>
    <button onClick={() => setVisible(!visible)}>Toggle preview</button>
    <section className="adapter-preview" style={{ color: 'var(--preview-accent)' }}>
      {visible && (adapter === 'vue'
        ? <VueScope config={tenants[tenant]} />
        : <Provider config={tenants[tenant]} {...options}><span>{adapter}</span></Provider>)}
    </section>
  </main>;
}
