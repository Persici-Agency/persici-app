import { getDictionary, hasLocale } from '@dictionaries';
import { notFound } from 'next/navigation';
import { Header, Footer, FloatingAppointmentWidget, SiteTrackingInjector, AdminTopBar } from '@shared/components';
import { getHeaderNavigationFromDb, getFooterNavigationFromDb } from '@/lib/navigation-server';
import { getPublicTrackingConfig } from '@/lib/tracking-server';
import { getCommunicationConfigFromDb } from '@/lib/communication-server';
import { JsonLd } from '@/app/[lang]/_components/json-ld';
import { buildOrganizationJsonLd, buildWebSiteJsonLd } from '@/lib/seo/json-ld';
import type { Locale } from '@/app/[lang]/_lib/i18n';

export default async function SiteLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  const [dict, headerNav, footerNav, trackingConfig, commConfig] = await Promise.all([
    getDictionary(lang),
    getHeaderNavigationFromDb(),
    getFooterNavigationFromDb(),
    getPublicTrackingConfig(),
    getCommunicationConfigFromDb(),
  ]);

  const locale = lang as Locale;

  return (
    <>
      <JsonLd data={buildOrganizationJsonLd(locale)} />
      <JsonLd data={buildWebSiteJsonLd(locale)} />
      <SiteTrackingInjector config={trackingConfig} position="body_top" lang={lang} />
      <AdminTopBar lang={lang} />
      <Header lang={lang} dict={dict} navData={headerNav} />
      <main className="flex-1">{children}</main>
      <Footer
        lang={lang}
        dict={dict}
        footerData={footerNav}
        communicationConfig={commConfig}
      />
      <FloatingAppointmentWidget lang={lang} dict={dict} />
      <SiteTrackingInjector config={trackingConfig} position="body_bottom" lang={lang} />
    </>
  );
}


