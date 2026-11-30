import { siteNavLinks } from '@shared/data';

export interface BilingualLabel {
  en: string;
  ar: string;
}

export interface NormalizedNavSubItem {
  key: string;
  href: string;
  label: BilingualLabel;
}

export interface NormalizedNavLink {
  key: string;
  href: string;
  label: BilingualLabel;
  hasDropdown: boolean;
  subItems: NormalizedNavSubItem[];
}

export interface HeaderCtaConfig {
  text: BilingualLabel;
  href: string;
  enabled: boolean;
}

export interface HeaderNavConfig {
  links: NormalizedNavLink[];
  ctaButton: HeaderCtaConfig;
}

export interface FooterOfficeHub {
  city: BilingualLabel;
  address: BilingualLabel;
  phone?: string;
}

export interface FooterSocialLink {
  platform: string;
  url: string;
}

export interface FooterNavConfig {
  tagline: BilingualLabel;
  copyrightText: BilingualLabel;
  hubs: FooterOfficeHub[];
  socialLinks: FooterSocialLink[];
}

export const DEFAULT_NAV_LABELS: Record<string, BilingualLabel> = {
  home: { en: 'Home', ar: 'الرئيسية' },
  services: { en: 'Services', ar: 'الخدمات' },
  work: { en: 'Work', ar: 'أعمالنا' },
  about: { en: 'About', ar: 'من نحن' },
  insights: { en: 'Insights', ar: 'الرؤى' },
  careers: { en: 'Careers', ar: 'الوظائف' },
  contact: { en: 'Contact', ar: 'اتصل بنا' },
  solutions: { en: 'Solutions', ar: 'الحلول' },
  industries: { en: 'Industries', ar: 'الصناعات' },
  howWeDoIt: { en: 'How We Do It', ar: 'كيف نعمل' },
  clientStories: { en: 'Client Stories', ar: 'قصص النجاح' },
  company: { en: 'Company', ar: 'الشركة' },
  applicationManagement: { en: 'Application & Management', ar: 'التطبيقات والإدارة' },
  marketingCommunications: { en: 'Marketing & Communications', ar: 'التسويق والاتصالات' },
  ecommerceGrowth: { en: 'E-Commerce Growth', ar: 'نمو التجارة الإلكترونية' },
  aiIntegration: { en: 'AI Integration', ar: 'تكامل الذكاء الاصطناعي' },
  uxProductDesign: { en: 'UX & Product Design', ar: 'تصميم تجربة وواجهة المستخدم' },
  customerEngagement: { en: 'Customer Engagement', ar: 'تفاعل العملاء' },
  digitalEngineering: { en: 'Digital Engineering', ar: 'الهندسة الرقمية' },
  supplyChain: { en: 'Supply Chain', ar: 'سلاسل الإمداد' },
  crmManagement: { en: 'CRM Management', ar: 'إدارة علاقات العملاء (CRM)' },
  consumerProducts: { en: 'Consumer Products', ar: 'المنتجات الاستهلاكية' },
  telecomMediaTechnology: {
    en: 'Telecommunications, Media & Technology',
    ar: 'الاتصالات والإعلام والتكنولوجيا',
  },
  publicSector: { en: 'Public Sector', ar: 'القطاع العام' },
  retail: { en: 'Retail', ar: 'تجارة التجزئة' },
  health: { en: 'Health', ar: 'الرعاية الصحية' },
  energyCommodities: { en: 'Energy & Commodities', ar: 'الطاقة والسلع' },
  strategyConsulting: { en: 'Strategy & Consulting', ar: 'الاستراتيجية والاستشارات' },
  digitalTransformationFramework: {
    en: 'Digital Transformation Framework',
    ar: 'إطار التحول الرقمي',
  },
  productManagement: { en: 'Product Management', ar: 'إدارة المنتجات' },
  engineeringTechnology: { en: 'Engineering & Technology', ar: 'الهندسة والتكنولوجيا' },
  experienceTransformation: {
    en: 'Experience Transformation',
    ar: 'تحول تجربة المستخدم',
  },
  aboutUs: { en: 'About Us', ar: 'من نحن' },
  contactUs: { en: 'Contact Us', ar: 'اتصل بنا' },
};

export const DEFAULT_HEADER_CTA: HeaderCtaConfig = {
  text: { en: 'Book a call', ar: 'احجز مكالمة' },
  href: '/contact',
  enabled: true,
};

export const DEFAULT_FOOTER_NAV_CONFIG: FooterNavConfig = {
  tagline: {
    en: 'Architecting Intelligent Systems & Growth Engines for Global Enterprise',
    ar: 'هندسة الأنظمة الذكية ومحركات النمو للمؤسسات العالمية',
  },
  copyrightText: {
    en: '© 2026 Persici Agency. All rights reserved.',
    ar: '© 2026 وكالة بيرسيتشي. جميع الحقوق محفوظة.',
  },
  hubs: [
    {
      city: { en: 'Dubai HQ', ar: 'المقر الرئيسي — دبي' },
      address: {
        en: 'DIFC Innovation One, Level 14',
        ar: 'مركز دبي المالي العالمي، إنوفيشن ون، الطابق 14',
      },
      phone: '+971 4 123 4567',
    },
    {
      city: { en: 'Riyadh Hub', ar: 'مركز الرياض' },
      address: {
        en: 'KAFD Tower 4, Al Aqeeq',
        ar: 'مركز الملك عبد الله المالي، برج 4، العقيق',
      },
      phone: '+966 11 123 4567',
    },
  ],
  socialLinks: [
    { platform: 'LinkedIn', url: 'https://linkedin.com/company/persici' },
    { platform: 'Twitter / X', url: 'https://x.com/persiciagency' },
    { platform: 'Instagram', url: 'https://instagram.com/persiciagency' },
  ],
};

function stripLocaleFromHref(rawHref: string): string {
  const trimmed = rawHref.trim();
  if (!trimmed) return '/';
  if (/^(https?:\/\/|mailto:|tel:|#)/i.test(trimmed)) return trimmed;
  const withoutLocale = trimmed.replace(/^\/(en|ar)(?=\/|$)/i, '');
  if (!withoutLocale) return '/';
  return withoutLocale.startsWith('/') ? withoutLocale : `/${withoutLocale}`;
}

const KNOWN_TOP_KEY_BY_HREF = new Map<string, string>();
const KNOWN_SUB_KEY_BY_HREF = new Map<string, string>();

for (const item of siteNavLinks) {
  const norm = stripLocaleFromHref(item.href).toLowerCase();
  if (!KNOWN_TOP_KEY_BY_HREF.has(norm)) {
    KNOWN_TOP_KEY_BY_HREF.set(norm, item.key);
  }
  if (Array.isArray(item.subItems)) {
    for (const sub of item.subItems) {
      const subNorm = stripLocaleFromHref(sub.href).toLowerCase();
      if (!KNOWN_SUB_KEY_BY_HREF.has(subNorm)) {
        KNOWN_SUB_KEY_BY_HREF.set(subNorm, sub.key);
      }
    }
  }
}

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function normalizeBilingualLabel(
  rawLabel: unknown,
  fallbackKey?: string,
  fallbackLabel?: BilingualLabel
): BilingualLabel {
  const obj = asRecord(rawLabel);
  const dictFallback = fallbackKey ? DEFAULT_NAV_LABELS[fallbackKey] : undefined;

  const enRaw = obj && typeof obj.en === 'string' ? obj.en : undefined;
  const arRaw = obj && typeof obj.ar === 'string' ? obj.ar : undefined;

  return {
    en: enRaw !== undefined ? enRaw : fallbackLabel?.en || dictFallback?.en || '',
    ar: arRaw !== undefined ? arRaw : fallbackLabel?.ar || dictFallback?.ar || '',
  };
}

function normalizeNavSubItem(
  rawSub: unknown,
  parentIdx: number,
  childIdx: number
): NormalizedNavSubItem {
  const obj = asRecord(rawSub) || {};
  const rawHref = typeof obj.href === 'string' && obj.href.trim() ? obj.href.trim() : '/';
  const normalizedHref = stripLocaleFromHref(rawHref);
  const rawKey = typeof obj.key === 'string' ? obj.key.trim() : '';
  const inferredKey =
    rawKey ||
    KNOWN_SUB_KEY_BY_HREF.get(normalizedHref.toLowerCase()) ||
    KNOWN_TOP_KEY_BY_HREF.get(normalizedHref.toLowerCase()) ||
    `sub-item-${parentIdx + 1}-${childIdx + 1}`;

  const label = normalizeBilingualLabel(obj.label, inferredKey);
  return {
    key: inferredKey,
    href: normalizedHref,
    label,
  };
}

function normalizeNavTopLink(rawItem: unknown, idx: number): NormalizedNavLink {
  const obj = asRecord(rawItem) || {};
  const rawHref = typeof obj.href === 'string' && obj.href.trim() ? obj.href.trim() : '/';
  const normalizedHref = stripLocaleFromHref(rawHref);
  const rawKey = typeof obj.key === 'string' ? obj.key.trim() : '';
  const inferredKey =
    rawKey ||
    KNOWN_TOP_KEY_BY_HREF.get(normalizedHref.toLowerCase()) ||
    `nav-item-${idx + 1}`;

  // Support both canonical `subItems` and legacy builder `children`
  const rawSubSource = Array.isArray(obj.subItems)
    ? obj.subItems
    : Array.isArray(obj.children)
    ? obj.children
    : [];

  const subItems = rawSubSource.map((sub, cIdx) => normalizeNavSubItem(sub, idx, cIdx));
  const label = normalizeBilingualLabel(obj.label, inferredKey);

  return {
    key: inferredKey,
    href: normalizedHref,
    label,
    hasDropdown: subItems.length > 0,
    subItems,
  };
}

export function getDefaultHeaderNavConfig(): HeaderNavConfig {
  return {
    links: siteNavLinks.map((item, idx) => normalizeNavTopLink(item, idx)),
    ctaButton: {
      text: { ...DEFAULT_HEADER_CTA.text },
      href: DEFAULT_HEADER_CTA.href,
      enabled: DEFAULT_HEADER_CTA.enabled,
    },
  };
}

export function normalizeHeaderNavConfig(raw: unknown): HeaderNavConfig {
  const defaults = getDefaultHeaderNavConfig();
  const obj = asRecord(raw);
  if (!obj) {
    return defaults;
  }

  const links = Array.isArray(obj.links)
    ? obj.links.map((item, idx) => normalizeNavTopLink(item, idx))
    : defaults.links;

  const rawCta = asRecord(obj.ctaButton);
  const ctaButton: HeaderCtaConfig = rawCta
    ? {
        text: normalizeBilingualLabel(rawCta.text, undefined, DEFAULT_HEADER_CTA.text),
        href:
          typeof rawCta.href === 'string' && rawCta.href.trim()
            ? stripLocaleFromHref(rawCta.href)
            : DEFAULT_HEADER_CTA.href,
        enabled: rawCta.enabled !== undefined ? Boolean(rawCta.enabled) : true,
      }
    : defaults.ctaButton;

  return { links, ctaButton };
}

export function normalizeFooterNavConfig(raw: unknown): FooterNavConfig {
  const obj = asRecord(raw);
  if (!obj) {
    return {
      tagline: { ...DEFAULT_FOOTER_NAV_CONFIG.tagline },
      copyrightText: { ...DEFAULT_FOOTER_NAV_CONFIG.copyrightText },
      hubs: DEFAULT_FOOTER_NAV_CONFIG.hubs.map((h) => ({
        city: { ...h.city },
        address: { ...h.address },
        phone: h.phone,
      })),
      socialLinks: DEFAULT_FOOTER_NAV_CONFIG.socialLinks.map((s) => ({ ...s })),
    };
  }

  const tagline = normalizeBilingualLabel(
    obj.tagline,
    undefined,
    DEFAULT_FOOTER_NAV_CONFIG.tagline
  );
  const copyrightText = normalizeBilingualLabel(
    obj.copyrightText,
    undefined,
    DEFAULT_FOOTER_NAV_CONFIG.copyrightText
  );

  const hubs: FooterOfficeHub[] = Array.isArray(obj.hubs)
    ? obj.hubs.map((h) => {
        const hub = asRecord(h) || {};
        return {
          city: normalizeBilingualLabel(hub.city),
          address: normalizeBilingualLabel(hub.address),
          ...(typeof hub.phone === 'string' ? { phone: hub.phone } : {}),
        };
      })
    : DEFAULT_FOOTER_NAV_CONFIG.hubs.map((h) => ({
        city: { ...h.city },
        address: { ...h.address },
        phone: h.phone,
      }));

  const socialLinks: FooterSocialLink[] = Array.isArray(obj.socialLinks)
    ? obj.socialLinks.map((s) => {
        const item = asRecord(s) || {};
        return {
          platform: typeof item.platform === 'string' ? item.platform : '',
          url: typeof item.url === 'string' ? item.url : '',
        };
      })
    : DEFAULT_FOOTER_NAV_CONFIG.socialLinks.map((s) => ({ ...s }));

  return {
    tagline,
    copyrightText,
    hubs,
    socialLinks,
  };
}

export function resolveNavLabel(
  item: { key?: string; label?: { en?: string; ar?: string } },
  lang: string,
  dictNav?: Record<string, string>
): string {
  const locale = lang === 'ar' ? 'ar' : 'en';
  const otherLocale = locale === 'ar' ? 'en' : 'ar';

  const labelVal = item.label?.[locale]?.trim();
  if (labelVal) return labelVal;

  const fallbackLabelVal = item.label?.[otherLocale]?.trim();
  if (fallbackLabelVal) return fallbackLabelVal;

  if (item.key && dictNav && typeof dictNav[item.key] === 'string' && dictNav[item.key].trim()) {
    return dictNav[item.key];
  }

  if (item.key && DEFAULT_NAV_LABELS[item.key]) {
    return DEFAULT_NAV_LABELS[item.key][locale] || DEFAULT_NAV_LABELS[item.key].en;
  }

  return item.key || '';
}

export function localizeNavHref(rawHref: string | undefined, lang: string): string {
  const trimmed = (rawHref || '').trim();
  if (!trimmed) return `/${lang}`;
  if (/^(https?:\/\/|mailto:|tel:|#)/i.test(trimmed)) return trimmed;

  const stripped = trimmed.replace(/^\/(en|ar)(?=\/|$)/i, '');
  if (!stripped || stripped === '/') return `/${lang}`;
  return stripped.startsWith('/') ? `/${lang}${stripped}` : `/${lang}/${stripped}`;
}
