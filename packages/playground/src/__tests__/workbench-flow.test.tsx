import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../App';
import { buildShareUrl } from '../share-url';

afterEach(() => {
  cleanup();
  window.history.replaceState({}, '', '/');
});

it('opens shared tokens, applies an edit to the live theme, and exports the edited tree', async () => {
  const primary = { value: '#123456', type: 'color' as const, description: 'Brand blue' };
  const space = { value: 12, type: 'number' as const };
  window.history.replaceState({}, '', buildShareUrl({ color: { primary }, space }));
  render(<App />);

  const input = screen.getByRole('textbox', { name: 'color.primary' });
  expect((input as HTMLInputElement).value).toBe(primary.value);
  const primaryColor = () => {
    const style = document.querySelector<HTMLStyleElement>('#tokiforge-theme');
    const rule = style?.sheet?.cssRules[0] as CSSStyleRule | undefined;
    return rule?.style.getPropertyValue('--hf-color-primary');
  };
  fireEvent.change(input, { target: { value: '#abcdef' } });
  expect(primaryColor()).toBe(primary.value);
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  expect(primaryColor()).toBe('#abcdef');

  const navigation = screen.getByRole('navigation', { name: 'Primary' });
  fireEvent.click(within(navigation).getByRole('button', { name: 'Export' }));
  fireEvent.click(await screen.findByText('JSON Tokens'));
  const output = screen.getByText((_, element) => element?.tagName === 'CODE' &&
    element.textContent?.includes('Brand blue') === true);
  expect(JSON.parse(output.textContent!)).toEqual({
    color: { primary: { ...primary, value: '#abcdef' } },
    space,
  });
});
