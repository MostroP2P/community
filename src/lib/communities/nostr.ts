/**
 * Loads community data from Nostr. Relays are not trusted: an event is only
 * used if its id and signature are valid and it was requested.
 */
import { decode } from 'nostr-tools/nip19';
import { verifyEvent, type NostrEvent } from 'nostr-tools/pure';
import type { CommunityConfig } from '../../config/communities';

const PROFILE_KIND = 0;
const INFO_KIND = 38385;
const RELAY_TIMEOUT_MS = 10_000;

export interface CommunityEvents {
  profile?: NostrEvent;
  info?: NostrEvent;
}

/** Latest valid events, keyed by hex pubkey */
export type EventsByPubkey = Map<string, CommunityEvents>;

export interface CommunityData extends CommunityConfig {
  name?: string;
  about?: string;
  picture?: string;
  metaWebsite?: string;
  /** Undefined when there is no instance info; empty means all currencies */
  currencies?: string[];
  minAmount?: string;
  maxAmount?: string;
  fee?: string;
}

/** Converts a hex or npub pubkey to lowercase hex, or null if it is invalid */
export function normalizePubkey(value: string): string | null {
  const pubkey = value.trim().toLowerCase();
  if (/^[0-9a-f]{64}$/.test(pubkey)) return pubkey;
  try {
    const decoded = decode(pubkey);
    return decoded.type === 'npub' ? decoded.data : null;
  } catch {
    return null;
  }
}

function getTag(event: NostrEvent, name: string): string | undefined {
  return event.tags.find(tag => tag[0] === name)?.[1];
}

function isMostroInfo(event: NostrEvent): boolean {
  return getTag(event, 'y') === 'mostro'
    && getTag(event, 'z') === 'info'
    && getTag(event, 'd') === event.pubkey;
}

/** Stores the event if it was requested, is newer than the current one and is authentic */
export function acceptEvent(results: EventsByPubkey, event: NostrEvent): void {
  const entry = results.get(event?.pubkey);
  if (!entry) return;

  const slot = event.kind === PROFILE_KIND ? 'profile' : event.kind === INFO_KIND ? 'info' : null;
  if (!slot) return;

  const current = entry[slot];
  if (current && event.created_at <= current.created_at) return;

  // verifyEvent also validates the event's shape, so tags are safe to read after it
  if (!verifyEvent(event)) return;
  if (slot === 'info' && !isMostroInfo(event)) return;

  entry[slot] = event;
}

/** Never rejects: on error or timeout it resolves with whatever was accepted so far */
export function fetchEvents(relay: string, pubkeys: string[]): Promise<EventsByPubkey> {
  const results: EventsByPubkey = new Map(pubkeys.map(pubkey => [pubkey, {}]));

  return new Promise(resolve => {
    let ws: WebSocket;
    try {
      ws = new WebSocket(relay);
    } catch {
      resolve(results);
      return;
    }

    const finish = () => {
      clearTimeout(timeout);
      resolve(results);
      try { ws.close(); } catch {}
    };
    const timeout = setTimeout(finish, RELAY_TIMEOUT_MS);
    const subId = 'mostro-' + Math.random().toString(36).slice(2, 8);

    ws.onopen = () => {
      ws.send(JSON.stringify([
        'REQ', subId,
        { kinds: [PROFILE_KIND], authors: pubkeys },
        { kinds: [INFO_KIND], authors: pubkeys, '#y': ['mostro'] },
      ]));
    };

    ws.onmessage = msg => {
      try {
        const [type, id, payload] = JSON.parse(msg.data);
        if (id !== subId) return;
        if (type === 'EVENT') acceptEvent(results, payload);
        else if (type === 'EOSE' || type === 'CLOSED') finish();
      } catch {}
    };

    ws.onerror = finish;
    ws.onclose = finish;
  });
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined;
}

/** Adds the data found on Nostr to the static configuration of a community */
export function mergeCommunity(community: CommunityConfig, events: CommunityEvents = {}): CommunityData {
  const result: CommunityData = { ...community };

  if (events.profile) {
    try {
      const meta = JSON.parse(events.profile.content);
      result.name = text(meta.name);
      result.about = text(meta.about);
      result.picture = text(meta.picture);
      result.metaWebsite = text(meta.website);
    } catch {}
  }

  if (events.info) {
    const fiat = getTag(events.info, 'fiat_currencies_accepted') ?? '';
    result.currencies = fiat.split(',').map(code => code.trim()).filter(Boolean);
    result.minAmount = getTag(events.info, 'min_order_amount');
    result.maxAmount = getTag(events.info, 'max_order_amount');
    result.fee = getTag(events.info, 'fee');
  }

  return result;
}

export async function loadCommunities(relay: string, communities: CommunityConfig[]): Promise<CommunityData[]> {
  const valid = communities.flatMap(community => {
    const pubkey = normalizePubkey(community.pubkey);
    return pubkey ? [{ community, pubkey }] : [];
  });
  const events = await fetchEvents(relay, [...new Set(valid.map(({ pubkey }) => pubkey))]);
  return valid.map(({ community, pubkey }) => mergeCommunity(community, events.get(pubkey)));
}
