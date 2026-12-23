import { SOCIAL_ICONS } from '../../config/communities';
import type { CommunityData } from './nostr';

export interface CardLabels {
  allCurrencies: string;
  fee: string;
  web: string;
  copyPubkey: string;
}

/** Returns the normalized URL, or '' if it is not a valid https URL */
export function safeHttpsUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch { return ''; }
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K, className?: string, text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function linkButton(href: string, className: string, title: string, text: string): HTMLAnchorElement {
  const a = el('a', className, text);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.title = title;
  return a;
}

function formatSats(sats: string): string {
  const num = parseInt(sats, 10);
  if (isNaN(num)) return '';
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (num >= 1_000) return (num / 1_000).toFixed(0) + 'K';
  return num.toLocaleString();
}

/** Profile data comes from Nostr and is untrusted: build nodes, never HTML strings */
export function renderCard(c: CommunityData, labels: CardLabels, copyIcon: Node): HTMLElement {
  const name = c.name || c.region;
  const picture = safeHttpsUrl(c.picture);
  const website = safeHttpsUrl(c.metaWebsite) || c.website || '';
  const minMax = c.minAmount && c.maxAmount
    ? `${formatSats(c.minAmount)} – ${formatSats(c.maxAmount)} sats`
    : '';
  const fee = c.fee ? `${(parseFloat(c.fee) * 100).toFixed(1)}%` : '';

  const card = el('div', 'community-card glass');

  let avatar: HTMLElement;
  if (picture) {
    const img = el('img', 'card-avatar');
    img.loading = 'lazy';
    img.alt = name;
    img.src = picture;
    avatar = img;
  } else {
    avatar = el('div', 'card-avatar-placeholder', '🧌');
  }

  const titles = el('div');
  titles.append(el('h3', 'card-name', name), el('span', 'card-region', c.region));
  const identity = el('div', 'card-identity');
  identity.append(avatar, titles);

  const copyBtn = el('button', 'copy-pubkey');
  copyBtn.dataset.pubkey = c.pubkey;
  copyBtn.title = `${labels.copyPubkey}: ${c.pubkey.slice(0, 8)}…${c.pubkey.slice(-8)}`;
  copyBtn.append(copyIcon.cloneNode(true));

  const header = el('div', 'card-header');
  header.append(identity, copyBtn);
  card.append(header);

  if (c.about) card.append(el('p', 'card-desc', c.about));

  // currencies is undefined when the relay returned no instance info
  if (c.currencies !== undefined) {
    const currencies = el('div', 'card-currencies');
    if (c.currencies.length > 0) {
      currencies.append(...c.currencies.map(cur => el('span', 'currency-tag', cur)));
    } else {
      currencies.append(el('span', 'currency-tag currency-all', labels.allCurrencies));
    }
    card.append(currencies);
  }

  if (minMax || fee) {
    const stats = el('div', 'card-stats');
    if (minMax) stats.append(el('span', 'stat-item', `📊 ${minMax}`));
    if (fee) stats.append(el('span', 'stat-item', `💰 ${labels.fee}: ${fee}`));
    card.append(stats);
  }

  // Social links come from communities.ts, not from Nostr
  const actions = el('div', 'card-actions');
  for (const s of c.social) {
    const icon = SOCIAL_ICONS[s.type] || '🔗';
    const label = s.type.charAt(0).toUpperCase() + s.type.slice(1);
    const labelText = label === 'X' ? '' : label;
    actions.append(linkButton(s.url, 'btn btn-primary btn-sm', label, `${icon} ${labelText}`));
  }
  if (website) {
    actions.append(linkButton(website, 'btn btn-outline btn-sm', 'Website', labels.web));
  }
  card.append(actions);

  return card;
}
