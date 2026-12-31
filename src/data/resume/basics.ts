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
    "I build distributed systems and cloud platforms for mission-critical applications. Over the past 13 years, I've gone from writing real-time satellite processing software in C to setting technical direction for more than 30 engineers supporting NOAA's operational satellite systems.\n\nI work across platform architecture, engineering delivery and software development. I designed and built a distribution service that handles notifications for more than 7 million weather product files each day.",
  email: siteConfig.author.email,
  url: siteURL('/').replace(/\/$/, ''),
  profiles: [
    { network: 'LinkedIn', username: 'rahul0705', url: socialLinks.LinkedIn.href },
    { network: 'GitHub', username: siteConfig.repository.owner, url: socialLinks.GitHub.href },
  ],
} as const;
