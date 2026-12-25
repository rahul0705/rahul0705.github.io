import { siteConfig, socialLinks } from '../../config/site';
import { siteURL } from '../../lib/site-url';
import type { ProfileNetwork } from '../../lib/social-networks';

interface ResumeProfile {
  network: ProfileNetwork;
  username: string;
  url: string;
}

export interface ResumeBasics {
  name: string;
  label: string;
  summary: string;
  email: string;
  url: string;
  profiles: ResumeProfile[];
}

export const basics: ResumeBasics = {
  name: siteConfig.author.name,
  label: 'Software & Platform Engineer | Distributed Systems',
  summary:
    "I build distributed systems and the platforms that engineering teams depend on. Over the past 13 years, I've worked across satellite data processing, cloud infrastructure and developer tooling, from writing real-time processing software in C to leading engineering teams responsible for NOAA's operational satellite systems.\n\nToday, I lead more than 30 engineers while remaining hands-on in architecture and development, including a distribution service I designed and built that handles notifications for over 7 million weather product files every day.",
  email: siteConfig.author.email,
  url: siteURL('/').replace(/\/$/, ''),
  profiles: [
    { network: 'LinkedIn', username: 'rahul0705', url: socialLinks.LinkedIn.href },
    { network: 'GitHub', username: siteConfig.repository.owner, url: socialLinks.GitHub.href },
  ],
} as const;
