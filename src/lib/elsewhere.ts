/** Where to find Dara, in the order the home and the contact page list it. Build-time only. */
import { links, contacts } from './links';
import followers from '../data/followers.json';

// profile links carry a follower count where src/data/followers.json has one (see dev/followers.mjs)
const counts: Record<string, unknown> = followers;
const count = (name: string) => (typeof counts[name] === 'number' ? (counts[name] as number) : null);

export type Place = { label: string; handle: string; url: string | null; count: number | null; unit: string };

const profile = (l: (typeof links)[number]): Place => ({ label: l.label, handle: l.handle, url: l.url, count: count(l.name), unit: l.name === 'youtube' ? 'subscribers' : 'followers' });

/** Profiles, most followed first (the order follows the numbers, so it changes when they do), then direct contacts, then the resume. */
export const elsewhere: Place[] = [
  ...links.filter((l) => l.home === 'side' && l.name !== 'resume').map(profile).sort((a, b) => (b.count ?? -1) - (a.count ?? -1)),
  ...contacts.map((c) => ({ ...c, count: null, unit: '' })),
  ...links.filter((l) => l.name === 'resume').map(profile),
];
/** The profiles the home keeps in its footer instead. */
export const rest: Place[] = links.filter((l) => l.home === 'foot').map(profile);
