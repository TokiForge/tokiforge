import { useState } from 'react';
import { ColorUtils } from '@tokiforge/core/runtime';
import { brands, resolveColor, type Brand, type Tokens } from '../storefront-history';
import StorefrontHistory from '../components/StorefrontHistory';
import './StorefrontPanel.css';

export default function StorefrontPanel() {
  const [brand, setBrand] = useState<Brand>('Harbor');
  const [changes, setChanges] = useState<Partial<Record<Brand, Tokens>>>({});
  const tokens = changes[brand] ?? brands[brand];
  function update(next: Tokens) {
    setChanges(previous => ({ ...previous, [brand]: next }));
  }
  const background = resolveColor(tokens, 'button.background');
  const color = resolveColor(tokens, 'button.text');
  const ratio = ColorUtils.getContrastRatio(color, background);
  const download = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(tokens, null, 2));
  return <section className="storefront">
    <h1>Storefront</h1>
    <p>Edit a brand’s action color and check its checkout button in both themes.</p>
    <div className="storefront-controls">
      <label>Brand <select value={brand} onChange={e => setBrand(e.target.value as Brand)}>
        {Object.keys(brands).map(name => <option key={name}>{name}</option>)}
      </select></label>
      <label>color.action.primary <input type="color" value={background}
        onChange={e => {
          const next = structuredClone(tokens);
          next.color.action.primary.$value = e.target.value;
          update(next);
        }} /></label>
      <output>{background}</output>
      <a href={download} download="tokens.json">Download tokens</a>
    </div>
    <div className="storefront-previews">{(['Light', 'Dark'] as const).map(mode =>
      <article key={mode} data-mode={mode}>
        <h2>{brand} · {mode}</h2>
        <p>Everyday tote</p><p>$24.00</p>
        <span className="storefront-checkout" style={{ color, background }}>Checkout</span>
      </article>)}</div>
    <p aria-live="polite">Button text contrast {ratio.toFixed(2)}:1 · {ratio >= 4.5 ? 'Passes' : 'Below'} AA for normal text</p>
    <p><code>button.background</code> uses <code>color.action.primary</code>.</p>
    <StorefrontHistory key={brand} brand={brand} tokens={tokens} restore={update} />
  </section>;
}
