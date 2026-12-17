/** Where to find Dara. The home lists these beside the avatar; the inner pages list `links` in the footer. */
export const RESUME_URL = 'https://sunkenintime.github.io/resume-repo/dararesume.pdf';
export const YOUTUBE_URL = 'https://www.youtube.com/channel/UCUm2xcKONr1xH-AgiWsa4XA';
export const EMAIL = 'daraadedeji07@gmail.com';

/** `handle` is what the home shows on the right of the row; `home` says where on the home it goes. */
export const links = [
  { name: 'github', label: 'GitHub', handle: 'sunkenintime', home: 'side', url: 'https://github.com/sunkenintime' },
  { name: 'youtube', label: 'YouTube', handle: 'DaraDoesCode', home: 'side', url: YOUTUBE_URL },
  { name: 'tiktok', label: 'TikTok', handle: '@daradoescode', home: 'side', url: 'https://www.tiktok.com/@daradoescode' },
  { name: 'x', label: 'X', handle: '@daradoescode', home: 'side', url: 'https://x.com/daradoescode' },
  { name: 'instagram', label: 'Instagram', handle: '@daradoescode', home: 'side', url: 'https://www.instagram.com/daradoescode' },
  { name: 'linkedin', label: 'LinkedIn', handle: 'Dara Adedeji', home: 'foot', url: 'https://www.linkedin.com/in/dara-adedeji-ba4047241/' },
  { name: 'resume', label: 'Resume', handle: 'pdf', home: 'side', url: RESUME_URL },
] as const;

/** Ways to reach Dara that are not profile links. Discord has no URL, only a name to look up. */
export const contacts = [
  { label: 'Discord', handle: 'SunkenInTime', url: null },
  { label: 'Email', handle: EMAIL, url: `mailto:${EMAIL}` },
] as const;

/**
 * Where Dara has worked, newest first: the short version of the resume, shown on the home.
 * `when` is "now" while it is still going. `who` names someone in src/data/people.json, by X handle:
 * the role line ends with their name, linked, and pointing at it brings out their card as it does in an article.
 */
export const work: { place: string; role: string; when: string; who?: string }[] = [
  { place: '10xn', role: 'Forward Deployed Engineer, for', who: 'theo', when: 'now' },
  { place: 'Amazon', role: 'Software Development Engineer Intern', when: '2026' },
];
