import Link from 'next/link';
import { Logo } from '@shared/components/logo';
import { HomeButton } from '@shared/components/home-button';
import { siteNavLinks } from '@shared/data';
import type { FooterProps } from '@shared/types';
import {
  DEFAULT_COMMUNICATION_CONFIG,
  inferSocialIconKey,
  type SocialIconKey,
} from '@/lib/communication-types';

export type { FooterProps };

const SOCIAL_SVG_PATHS: Record<SocialIconKey, string> = {
  x: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  linkedin:
    'M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.2V10.9H6.46M7.83 6.45a1.64 1.64 0 1 0 0 3.28 1.64 1.64 0 0 0 0-3.28z',
  instagram:
    'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z',
  facebook:
    'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z',
  youtube:
    'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
  snapchat:
    'M12.007 2c-3.14 0-5.59 2.228-5.59 5.342 0 .597.106 1.309.288 1.954-.627.18-1.394.61-1.394 1.378 0 .428.307.868.804.868.175 0 .34-.055.513-.134.135 1.134.82 2.183 1.996 2.585-.297.433-.79.743-1.42.888-.344.079-.76.126-.76.538 0 .415.426.657.854.825.963.376 2.05.503 3.085.603.204.498.81.82 1.624.82.815 0 1.42-.322 1.624-.82 1.035-.1 2.122-.227 3.085-.603.428-.168.854-.41.854-.825 0-.412-.416-.459-.76-.538-.63-.145-1.123-.455-1.42-.888 1.176-.402 1.86-1.451 1.996-2.585.173.08.338.134.513.134.497 0 .804-.44.804-.868 0-.768-.767-1.198-1.394-1.378.182-.645.288-1.357.288-1.954C17.597 4.228 15.147 2 12.007 2z',
  pinterest:
    'M12 0a12 12 0 0 0-4.37 23.18c-.03-.98-.06-2.48.05-3.55.1-.96.65-5.54.65-5.54s-.17-.33-.17-.82c0-.77.45-1.34 1.01-1.34.47 0 .7.36.7.78 0 .48-.3 1.19-.46 1.85-.13.56.28 1.01.83 1.01 1 0 1.77-1.05 1.77-2.57 0-1.35-.97-2.29-2.35-2.29-1.6 0-2.54 1.2-2.54 2.44 0 .48.19 1 .42 1.28.05.06.05.11.04.17-.04.18-.14.56-.16.64-.03.11-.09.13-.21.08-.8-.37-1.3-1.54-1.3-2.48 0-2.02 1.47-3.87 4.23-3.87 2.22 0 3.95 1.58 3.95 3.7 0 2.21-1.39 3.98-3.32 3.98-.65 0-1.26-.34-1.47-.73l-.4 1.53c-.15.56-.54 1.26-.81 1.69A12 12 0 1 0 12 0z',
  tiktok:
    'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
  github:
    'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
  whatsapp:
    'M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.453 1.344-2 1.422-.5.078-1.156.109-1.859-.109-.438-.141-.984-.328-1.688-.641-2.969-1.281-4.906-4.297-5.063-4.5-.141-.203-1.203-1.609-1.203-3.063 0-1.453.75-2.172 1.031-2.469.25-.266.563-.344.75-.344.188 0 .375.016.547.016.172 0 .406-.063.641.5.25.578.828 2.016.906 2.156.078.156.125.328.031.531-.094.188-.156.313-.297.484-.156.172-.313.391-.453.516-.156.156-.313.328-.141.625.172.297.781 1.281 1.672 2.078 1.156 1.031 2.125 1.344 2.422 1.5.297.141.469.125.641-.078.172-.203.75-.875.953-1.172.188-.297.391-.25.656-.156.266.094 1.688.797 1.984.938.297.156.484.219.563.344.078.125.078.719-.172 1.422z',
  website:
    'M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm6.93 6h-2.95a15.65 15.65 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.93 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2 0 .68.06 1.34.14 2H4.26zm.81 2h2.95c.32 1.25.78 2.45 1.38 3.56A7.987 7.987 0 0 1 5.07 16zm2.95-8H5.07a7.987 7.987 0 0 1 4.33-3.56A15.65 15.65 0 0 0 8.02 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2 0-.68.07-1.35.16-2h4.68c.09.65.16 1.32.16 2 0 .68-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14c.08-.66.14-1.32.14-2 0-.68-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38z',
};

export function Footer({ lang, dict, footerData, communicationConfig }: FooterProps) {
  const currentYear = new Date().getFullYear();
  const isRtl = lang === 'ar';

  const navLinks = siteNavLinks.filter((l) => l.key !== 'home');
  const brandDesc =
    footerData?.tagline?.[lang as 'en' | 'ar'] ||
    (isRtl ? footerData?.tagline?.ar : footerData?.tagline?.en) ||
    dict.footer.brandDesc;

  const comm = communicationConfig || DEFAULT_COMMUNICATION_CONFIG;
  const infoEmail = comm.infoEmail || 'info@persiciagency.com';
  const supportEmail = comm.supportEmail && comm.supportEmail !== infoEmail ? comm.supportEmail : '';
  const primaryPhone = comm.primaryPhone || '';

  const resolvedSocials = (
    comm.socialLinks && comm.socialLinks.length > 0
      ? comm.socialLinks
      : DEFAULT_COMMUNICATION_CONFIG.socialLinks
  )
    .filter((platform) => platform.enabled !== false && platform.url && platform.url.trim().length > 0)
    .map((platform) => ({
      name: platform.platform,
      href: platform.url,
      path:
        SOCIAL_SVG_PATHS[inferSocialIconKey(platform.platform, platform.iconKey)] ||
        SOCIAL_SVG_PATHS.website,
    }));

  const resolvedOffices =
    comm.offices && comm.offices.length > 0
      ? comm.offices
      : DEFAULT_COMMUNICATION_CONFIG.offices;
  const officeCitiesLabel = resolvedOffices
    .map((o) => (isRtl ? o.city?.ar || o.city?.en : o.city?.en || o.city?.ar))
    .filter(Boolean)
    .join(' • ');

  return (
    <footer className="relative border-t border-white/10 bg-persici-black text-white">
      {/* Decorative top ambient glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-persici-crimson/5 to-transparent" />

      <div className="relative mx-auto max-w-7xl px-4 pt-16 pb-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:gap-12 md:grid-cols-12 lg:grid-cols-12">
          {/* Brand Col (4 cols on lg, 5 cols on md) */}
          <div className="md:col-span-5 lg:col-span-4">
            <Logo lang={lang} variant="light" className="mb-4" />
            <p className="max-w-sm text-xs leading-relaxed text-white/60">
              {brandDesc}
            </p>
            <div className="mt-6">
              <HomeButton
                href={`/${lang}/contact`}
                title={dict.footer.bookCall}
                className="bg-persici-crimson text-white shadow-md shadow-persici-crimson/25"
                currentLang={lang}
                isLangEffectIcon={true}
              />
            </div>
          </div>

          {/* Navigation Links & Legal Links */}
          <div className="grid grid-cols-2 gap-6 sm:gap-10 md:col-span-7 lg:col-span-4">
            {/* Quick Links */}
            <div>
              <h3 className="mb-4 text-xs font-medium uppercase tracking-wider text-white/40">
                {dict.footer.quickLinks}
              </h3>
              <ul className="space-y-2.5">
                <li>
                  <Link
                    href={`/${lang}`}
                    className="text-xs text-white/70 transition-colors hover:text-persici-blush"
                  >
                    {dict.nav.home}
                  </Link>
                </li>
                {navLinks.map((link) => (
                  <li key={link.key}>
                    <Link
                      href={`/${lang}${link.href}`}
                      className="text-xs text-white/70 transition-colors hover:text-persici-blush"
                    >
                      {dict.nav[link.key as keyof typeof dict.nav]}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Legal & Info */}
            <div>
              <h3 className="mb-4 text-xs font-medium uppercase tracking-wider text-white/40">
                {dict.footer.legal}
              </h3>
              <ul className="space-y-2.5">
                <li>
                  <Link
                    href={`/${lang}/contact`}
                    className="text-xs text-white/70 transition-colors hover:text-persici-blush"
                  >
                    {dict.nav.contact}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${lang}/privacy`}
                    className="text-xs text-white/70 transition-colors hover:text-persici-blush"
                  >
                    {dict.footer.privacy}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${lang}/terms`}
                    className="text-xs text-white/70 transition-colors hover:text-persici-blush"
                  >
                    {dict.footer.terms}
                  </Link>
                </li>
                <li className="pt-2">
                  <a
                    href={`mailto:${infoEmail}`}
                    className="text-[11px] text-white/60 transition-colors hover:text-persici-blush break-all sm:break-normal"
                  >
                    {infoEmail}
                  </a>
                </li>
                {supportEmail && (
                  <li>
                    <a
                      href={`mailto:${supportEmail}`}
                      className="text-[11px] text-white/55 transition-colors hover:text-persici-blush break-all sm:break-normal"
                    >
                      {supportEmail}
                    </a>
                  </li>
                )}
                {primaryPhone && (
                  <li>
                    <a
                      href={`tel:${primaryPhone.replace(/[^\d+]/g, '')}`}
                      dir="ltr"
                      className="text-[11px] font-mono text-white/55 transition-colors hover:text-persici-blush inline-block"
                    >
                      {primaryPhone}
                    </a>
                  </li>
                )}
              </ul>
            </div>
          </div>

          {/* Social Media */}
          <div className="md:col-span-12 lg:col-span-4">
            <h3 className="mb-4 text-xs font-medium uppercase tracking-wider text-white/40">
              {dict.footer.socialTitle || (isRtl ? 'وسائل التواصل الاجتماعي' : 'Social Media')}
            </h3>
            <div className="flex flex-wrap items-center gap-3">
              {resolvedSocials.map((platform) => (
                <a
                  key={platform.name}
                  href={platform.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={platform.name}
                  title={platform.name}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] text-white/70 backdrop-blur-xs transition-all duration-300 hover:border-persici-crimson hover:bg-persici-crimson hover:text-white hover:scale-110 shadow-xs hover:shadow-lg hover:shadow-persici-crimson/30"
                >
                  <svg className="h-4.5 w-4.5 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                    <path d={platform.path} />
                  </svg>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row">
          <p className="text-xs text-white/40">
            {footerData?.copyrightText?.[lang as 'en' | 'ar']?.trim() ||
              (isRtl
                ? footerData?.copyrightText?.ar?.trim()
                : footerData?.copyrightText?.en?.trim()) ||
              `© ${currentYear} Persici. ${dict.footer.rights}`}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <span className="text-xs text-white/40">
              {officeCitiesLabel || (isRtl ? 'دبي • الرياض • عمّان' : 'Dubai • Riyadh • Amman')}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
