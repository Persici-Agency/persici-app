import { getDictionary, hasLocale } from '@dictionaries';
import { notFound } from 'next/navigation';
import { Header, Footer, FloatingAppointmentWidget, SiteTrackingInjector, AdminTopBar } from '@shared/components';
import { getHeaderNavigationFromDb, getFooterNavigationFromDb } from '@/lib/navigation-server';
import { getPublicTrackingConfig } from '@/lib/tracking-server';
import { getCommunicationConfigFromDb } from '@/lib/communication-server';
import { JsonLd } from '@/app/[lang]/_components/json-ld';
import { buildOrganizationJsonLd, buildWebSiteJsonLd } from '@/lib/seo/json-ld';
import { getAllImageDisplayConfigsFromDb } from '@/lib/image-display-server';
import { SiteImageDisplayStyles } from '@/app/[lang]/(site)/_shared/components/image-display/site-image-display-styles';
import { SiteImageDisplayRuntime } from '@/app/[lang]/(site)/_shared/components/image-display/site-image-display-runtime';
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

  const [dict, headerNav, footerNav, trackingConfig, commConfig, imageDisplayConfigs] =
    await Promise.all([
      getDictionary(lang),
      getHeaderNavigationFromDb(),
      getFooterNavigationFromDb(),
      getPublicTrackingConfig(),
      getCommunicationConfigFromDb(),
      getAllImageDisplayConfigsFromDb(),
    ]);

  const locale = lang as Locale;

  return (
    <>
      <SiteImageDisplayStyles configs={imageDisplayConfigs} />
      <SiteImageDisplayRuntime configs={imageDisplayConfigs} />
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


