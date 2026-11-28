import { useEffect, useState } from 'react';
import { ColorUtils } from '@tokiforge/core/runtime';
import { readSnapshots, resolveColor, saveSnapshot, type Brand, type Tokens } from '../storefront-history';

interface Props {
  brand: Brand;
  tokens: Tokens;
  restore: (tokens: Tokens) => void;
}

export default function StorefrontHistory({ brand, tokens, restore }: Props) {
  const [entries, setEntries] = useState(readSnapshots);
  const [selected, setSelected] = useState('');
  const [name, setName] = useState('');
  const [status, setStatus] = useState('');
  useEffect(() => {
    const refresh = () => setEntries(readSnapshots());
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);
  const choices = entries.filter(item => item.brand === brand);
  const saved = choices.find(item => item.id === selected) ?? choices[0];
  const currentBackground = resolveColor(tokens, 'button.background');
  const currentText = resolveColor(tokens, 'button.text');
  const ratio = (text: string, background: string) => ColorUtils.getContrastRatio(text, background).toFixed(2);
  function save() {
    if (!name.trim()) return;
    try {
      const entry = saveSnapshot(brand, name, tokens);
      setEntries(readSnapshots());
      setSelected(entry.id);
      setName('');
      setStatus('Saved ' + entry.name);
    } catch {
      setStatus('Could not save this snapshot in browser storage.');
    }
  }
  const savedText = saved && resolveColor(saved.tokens, 'button.text');
  const savedBackground = saved && resolveColor(saved.tokens, 'button.background');
  return <section aria-label="Snapshot history">
    <h2>Snapshots</h2>
    <form className="storefront-controls" onSubmit={event => { event.preventDefault(); save(); }}>
      <label>Snapshot name <input value={name} onChange={event => setName(event.target.value)} /></label>
      <button disabled={!name.trim()}>Save snapshot</button>
    </form>
    {saved && <>
      <label>Compare snapshot <select value={saved.id} onChange={event => setSelected(event.target.value)}>
        {choices.map(item => <option key={item.id} value={item.id}>{item.name} · {new Date(item.savedAt).toLocaleString()}</option>)}
      </select></label>
      <div className="storefront-previews">
        {[
          { title: saved.name, background: savedBackground, text: savedText },
          { title: 'Current edit', background: currentBackground, text: currentText },
        ].map((item, index) => <article key={index}>
          <h3>{item.title}</h3>
          <span className="storefront-checkout" style={{ color: item.text, background: item.background }}>Checkout</span>
          <p>{item.background} · contrast {ratio(item.text, item.background)}:1</p>
        </article>)}
      </div>
      <p>color.action.primary: {saved.tokens.color.action.primary.$value} → {tokens.color.action.primary.$value}</p>
      <button type="button" onClick={() => { restore(structuredClone(saved.tokens)); setStatus('Restored ' + saved.name); }}>Restore snapshot</button>
    </>}
    <p role="status">{status}</p>
  </section>;
}
