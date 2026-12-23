import { afterEach, describe, expect, it, vi } from 'vitest';
import { npubEncode } from 'nostr-tools/nip19';
import { finalizeEvent, generateSecretKey, getPublicKey, type NostrEvent } from 'nostr-tools/pure';
import { COMMUNITIES } from '../../config/communities';
import {
  acceptEvent, fetchEvents, loadCommunities, mergeCommunity, normalizePubkey, type EventsByPubkey,
} from './nostr';

const secret = generateSecretKey();
const pubkey = getPublicKey(secret);
const infoTags = [['d', pubkey], ['y', 'mostro', 'Test'], ['z', 'info'], ['fiat_currencies_accepted', 'USD, EUR'], ['fee', '0.006']];

// The JSON round trip drops the "already verified" mark that finalizeEvent leaves on the object
const wire = (event: NostrEvent): NostrEvent => JSON.parse(JSON.stringify(event));
const sign = (kind: number, created_at: number, content = '', tags: string[][] = [], key = secret) =>
  wire(finalizeEvent({ kind, created_at, content, tags }, key));
const profile = (created_at: number, name = 'Real') => sign(0, created_at, JSON.stringify({ name }));

function accept(...events: unknown[]) {
  const results: EventsByPubkey = new Map([[pubkey, {}]]);
  events.forEach(event => acceptEvent(results, event as NostrEvent));
  return results.get(pubkey)!;
}

describe('acceptEvent', () => {
  it('accepts valid profile and info events', () => {
    const p = profile(1);
    const info = sign(38385, 1, '', infoTags);
    expect(accept(p, info)).toEqual({ profile: p, info });
  });

  it.each<[string, (e: NostrEvent) => unknown]>([
    ['altered content', e => ({ ...e, content: '{"name":"Fake"}' })],
    ['altered id', e => ({ ...e, id: '0'.repeat(64) })],
    ['altered signature', e => ({ ...e, sig: '0'.repeat(128) })],
    ['missing signature', ({ sig, ...e }) => e],
    ['malformed tags', e => ({ ...e, tags: null })],
    ['another author signing as this pubkey', () => ({ ...sign(0, 1, '{}', [], generateSecretKey()), pubkey })],
  ])('rejects events with %s', (_, alter) => {
    expect(accept(alter(profile(1)))).toEqual({});
  });

  it('rejects pubkeys and kinds that were not requested', () => {
    expect(accept(sign(0, 1, '{}', [], generateSecretKey()), sign(1, 1), null, undefined)).toEqual({});
  });

  it.each(['d', 'y', 'z'])('rejects info events with a wrong %s tag', name => {
    const tags = infoTags.map(tag => (tag[0] === name ? [name, 'other'] : tag));
    expect(accept(sign(38385, 1, '', tags))).toEqual({});
  });

  it('keeps the newest valid event, in any order', () => {
    const older = profile(1, 'Old');
    const newer = profile(2, 'New');
    expect(accept(older, newer).profile).toEqual(newer);
    expect(accept(newer, older).profile).toEqual(newer);
  });

  it('does not let a newer forged event replace the valid one, in any order', () => {
    const valid = profile(1);
    const forged = { ...valid, created_at: 9_999_999_999, content: '{"name":"Fake"}' };
    expect(accept(valid, forged).profile).toEqual(valid);
    expect(accept(forged, valid).profile).toEqual(valid);
  });
});

describe('normalizePubkey', () => {
  it('accepts hex and npub', () => {
    expect(normalizePubkey(` ${pubkey.toUpperCase()} `)).toBe(pubkey);
    expect(normalizePubkey(npubEncode(pubkey))).toBe(pubkey);
  });

  it('rejects invalid values and wrong npub checksums', () => {
    const npub = npubEncode(pubkey);
    expect(normalizePubkey(npub.slice(0, -1) + (npub.endsWith('q') ? 'p' : 'q'))).toBeNull();
    expect(normalizePubkey('nope')).toBeNull();
  });

  it.each(COMMUNITIES.map(c => [c.region, c.pubkey]))('config: %s has a valid pubkey', (_, value) => {
    expect(normalizePubkey(value)).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('mergeCommunity', () => {
  const community = { pubkey, region: 'Test', social: [], website: 'https://example.com/' };

  it('uses the static config when there are no events', () => {
    expect(mergeCommunity(community)).toEqual(community);
  });

  it('reads profile and info', () => {
    expect(mergeCommunity(community, accept(profile(1), sign(38385, 1, '', infoTags))))
      .toMatchObject({ name: 'Real', currencies: ['USD', 'EUR'], fee: '0.006' });
  });

  it.each(['not json', 'null', '{"name":{"a":1},"about":["x"],"picture":5}'])('ignores malformed profile %s', content => {
    const merged = mergeCommunity(community, { profile: sign(0, 1, content) });
    expect(merged).toMatchObject(community);
    expect([merged.name, merged.about, merged.picture]).toEqual([undefined, undefined, undefined]);
  });
});

describe('relay', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

  function stubRelay(onReq: (ws: any, subId: string) => void) {
    vi.stubGlobal('WebSocket', class {
      onopen?: () => void;
      constructor() { queueMicrotask(() => this.onopen?.()); }
      send(data: string) { onReq(this, JSON.parse(data)[1]); }
      close() {}
    });
  }
  const say = (ws: any, ...message: unknown[]) => ws.onmessage({ data: JSON.stringify(message) });

  it('falls back to the config when the relay only sends forged events', async () => {
    stubRelay((ws, id) => {
      say(ws, 'EVENT', id, { ...profile(1), content: '{"name":"Fake"}' });
      say(ws, 'EOSE', id);
    });
    const community = { pubkey: npubEncode(pubkey), region: 'Test', social: [] };
    expect(await loadCommunities('wss://test', [community])).toEqual([community]);
  });

  it('keeps accepted events and does not wait for the timeout when the relay disconnects', async () => {
    const valid = profile(1);
    stubRelay((ws, id) => { say(ws, 'EVENT', id, valid); ws.onclose(); });
    const { profile: received } = (await fetchEvents('wss://test', [pubkey])).get(pubkey)!;
    expect(wire(received!)).toEqual(valid);
  });

  it('resolves on timeout when the relay does not answer', async () => {
    vi.useFakeTimers();
    stubRelay(() => {});
    const pending = fetchEvents('wss://test', [pubkey]);
    await vi.advanceTimersByTimeAsync(10_000);
    expect((await pending).get(pubkey)).toEqual({});
  });
});
