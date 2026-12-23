// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { renderCard, safeHttpsUrl } from './card';
import type { CommunityData } from './nostr';

const labels = { allCurrencies: 'All', fee: 'Fee', web: 'Web', copyPubkey: 'Copy' };
const base: CommunityData = { pubkey: '0'.repeat(64), region: 'Test', social: [{ type: 'telegram', url: 'https://t.me/test' }] };
const render = (data: Partial<CommunityData>) => renderCard({ ...base, ...data }, labels, document.createDocumentFragment());

/** Tag and attribute names of every element: what an injection would change */
const shape = (card: HTMLElement) =>
  [card, ...card.querySelectorAll('*')].map(node => [node.localName, ...node.getAttributeNames().sort()].join(' '));

const ATTACK = `"' onerror="alert(1)" x='<img src=x onerror=alert(1)><script>alert(1)</script>`;

describe('renderCard', () => {
  it('never creates elements or attributes from profile data', () => {
    const data = (value: string) => ({
      name: value,
      about: value,
      picture: `https://example.com/${value}`,
      metaWebsite: `https://example.com/${value}`,
      currencies: [value, 'USD'],
      minAmount: '100',
      maxAmount: '5000',
      fee: '0.006',
    });
    const card = render(data(ATTACK));

    expect(shape(card)).toEqual(shape(render(data('safe'))));
    expect(card.querySelector('.card-name')?.textContent).toBe(ATTACK);
    expect(card.querySelector('.card-desc')?.textContent).toBe(ATTACK);
    expect(card.querySelector('.currency-tag')?.textContent).toBe(ATTACK);
    expect(card.querySelector('img')?.getAttribute('alt')).toBe(ATTACK);
  });

  it('ignores a picture and website that are not https', () => {
    const card = render({ picture: 'http://example.com/a.png', metaWebsite: 'javascript:alert(1)', website: 'https://config.example/' });
    expect(card.querySelector('img')).toBeNull();
    expect(card.querySelector('.card-avatar-placeholder')).not.toBeNull();
    expect(card.querySelector('.btn-outline')?.getAttribute('href')).toBe('https://config.example/');
  });

  it('renders the static config when there is no Nostr data', () => {
    const card = render({});
    expect(card.querySelector('.card-name')?.textContent).toBe('Test');
    expect(card.querySelector('.card-currencies')).toBeNull();
    expect(card.querySelectorAll('.card-actions a')).toHaveLength(1);
  });

  it('shows "all currencies" when the instance does not restrict them', () => {
    expect(render({ currencies: [] }).querySelector('.currency-all')?.textContent).toBe('All');
  });
});

describe('safeHttpsUrl', () => {
  it('normalizes https URLs', () => {
    expect(safeHttpsUrl('HTTPS://Example.com/a"b')).toBe('https://example.com/a%22b');
  });

  it.each(['http://example.com', 'javascript:alert(1)', 'data:text/html,x', '//example.com', 'nope', '', 5, null, undefined])('rejects %s', value => {
    expect(safeHttpsUrl(value)).toBe('');
  });
});
