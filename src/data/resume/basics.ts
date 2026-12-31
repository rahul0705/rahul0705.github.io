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
  label: `${siteConfig.author.role} | Distributed Systems`,
  summary:
    "I build distributed systems and the platforms that engineering teams depend on. For more than a decade, I've worked across satellite data processing, cloud infrastructure and developer tooling, from writing real-time processing software in C to guiding teams responsible for NOAA's operational satellite systems.\n\nToday, I set technical direction across several engineering teams while remaining hands-on in architecture and development, including a distribution service I designed and built that supports notifications for millions of weather product files each day.",
  email: siteConfig.author.email,
  url: siteURL('/').replace(/\/$/, ''),
  profiles: [
    { network: 'LinkedIn', username: 'rahul0705', url: socialLinks.LinkedIn.href },
    { network: 'GitHub', username: siteConfig.repository.owner, url: socialLinks.GitHub.href },
  ],
} as const;
