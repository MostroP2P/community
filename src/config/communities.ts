/**
 * Communities configuration
 * 
 * This file contains the list of Mostro communities and relay configuration.
 * Community metadata (name, description, avatar) is fetched from Nostr (kind 0).
 * Trading info (currencies, limits, fees) is fetched from Mostro info events (kind 38385).
 */

export interface CommunityConfig {
  /** Nostr pubkey (hex or npub format) */
  pubkey: string;
  /** Display region/country */
  region: string;
  /** Social links */
  social: { type: string; url: string }[];
  /** Optional website URL */
  website?: string;
}

export const COMMUNITIES: CommunityConfig[] = [
  {
    pubkey: '00000235a3e904cfe1213a8a54d6f1ec1bef7cc6bfaabd6193e82931ccf1366a',
    region: '🇨🇺 Cuba',
    social: [
      { type: 'telegram', url: 'https://t.me/Cuba_Bitcoin' },
    ],
    website: 'https://cubabitcoin.org/kmbalache/',
  },
  {
    pubkey: 'npub1qqqvcqssrmpfa65uuc3jtp6jh8ta5ekz0pz76f5ydhgtplrnddqqrqe7xr',
    region: 'España',
    social: [
      { type: 'telegram', url: 'https://t.me/nostromostro' },
    ],
  },
  {
    pubkey: 'npub1qqqqj79vck2v2p5hd3j4km0vhuk54ujllk4xdq8j49tgkz5ggsdsvgn7vr',
    region: 'Colombia',
    social: [
      { type: 'telegram', url: 'https://t.me/ColombiaP2P' },
      { type: 'x', url: 'https://x.com/ColombiaP2P' },
    ],
  },
  {
    pubkey: 'npub1qqq8evest7uh9awvs0ur4rau58nyay7f6ymf3q9fl43wl9wj87gsrk6xv3',
    region: 'Bolivia',
    social: [
      { type: 'telegram', url: 'https://t.me/btcxbolivia' },
      { type: 'x', url: 'https://x.com/btcxbolivia' },
      { type: 'instagram', url: 'https://www.instagram.com/btcxbolivia' },
      { type: 'tiktok', url: 'https://www.tiktok.com/@btcxbolivia' },
    ],
    website: 'https://bitcoinbolivia.org/',
  },
  {
    pubkey: 'npub1qqqqnms7fvwu0tw3n2esunhc2ntm2chzpzmzdphajqpt2zeym2asr7ata2',
    region: 'Venezuela',
    social: [
      { type: 'telegram', url: 'https://t.me/MostroVzla' },
    ],
  },
  {
    pubkey: '00037abd44e7a846689e230d5446abcd0d56a344fa81fff85c09d1929feda486',
    region: 'Brasil',
    social: [
      { type: 'telegram', url: 'https://t.me/+GyVD_uH9-Gw0OGRh' },
    ],
  },
  {
    pubkey: 'b3626fe91b602bdbca3673bec0855221f41dc8f6d0e4027e51eaa525d68d87f2',
    region: 'Argentina',
    social: [
      { type: 'telegram', url: 'https://t.me/lacryptaok' },
      { type: 'x', url: 'https://x.com/LaCryptaOk' },
      { type: 'discord', url: 'https://discord.lacrypta.ar' },
    ],
    website: 'https://lacrypta.ar/',
  },
  {
    pubkey: 'npub1mg36x8t42usn32upfxg35ppzfqf2xj76v7w2hf7trqj0ma79jtkqrj3q9m',
    region: 'Europa',
    social: [
      { type: 'telegram', url: 'https://t.me/MostroEuropaCommunity' },
      { type: 'simplex', url: 'https://smp4.simplex.im/g#iK1XkR7PQtCnzgB8qD0x0n00wxMbXP6qD7854xp6EXE' },
    ],
    website: 'https://mostroeuropa.github.io/',
  },
  {
    pubkey: 'npub1qqdagara05n9ahlrh5ah9xvgv9r2mpgd2yy4lemmwc7ryq2kskuswt0t3x',
    region: 'Ecuador',
    social: [
      { type: 'telegram', url: 'https://t.me/P2PBitcoinEC' },
    ],
    website: 'https://mostro.bitmaxis.com/',
  },
  {
    pubkey: 'npub1qqqr76l9rdg6rgx0nj2zx243hwsltsdl6ksws6r7jer4tpfkk7gsywukt9',
    region: 'México',
    social: [
      { type: 'telegram', url: 'https://t.me/MostroMexico' },
      { type: 'email', url: 'mailto:mostromexico@lulus.com.mx' },
    ],
  },
  {
    pubkey: 'npub1tmz8tnm855lz7nakwuchwlhene57azgm82tsm2epw8t6pyp5yzeqjtzwp6',
    region: 'Paraguay',
    social: [
      { type: 'x', url: 'https://x.com/BTCParaguay' },
      { type: 'instagram', url: 'https://www.instagram.com/bitcoinparaguay/' },
    ],
    website: 'https://bitcoinparaguay.org',
  },
];

/** Default Mostro relay for fetching community metadata */
export const RELAY = 'wss://relay.mostro.network';

/** Social platform icons mapping */
export const SOCIAL_ICONS: Record<string, string> = {
  telegram: '💬',
  signal: '📡',
  x: '𝕏',
  instagram: '📸',
  nostr: '🟣',
  discord: '🎮',
  whatsapp: '📱',
  matrix: '🔗',
  tiktok: '📺',
  email: '✉️',
  simplex: '🔐',
};
