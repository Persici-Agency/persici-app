import Image from 'next/image';
import type { Dictionary } from '@dictionaries';
import { sectionContainer, sectionPaddingY, HomeButton, FadeUp, sectionHeading } from '@shared';
import { getHomeHeritageCollage } from '../services';
import { sanitizeCmsHtml } from '@/lib/security/sanitize-html';
import { isOptimizableImageUrl } from '@/lib/media/image-display';

export type HeritageSectionProps = {
  lang: string;
  dict: Dictionary;
  content?: any;
};

export function HeritageSection({ lang, dict, content }: HeritageSectionProps) {
  const isAr = lang === 'ar';
  const defaultCollage = getHomeHeritageCollage();
  const collage =
    (content?.collageImages && content.collageImages.length > 0)
      ? content.collageImages
      : (content?.heritageCollage && content.heritageCollage.length > 0)
      ? content.heritageCollage
      : defaultCollage;

  const title =
    content?.title?.[lang] ||
    (isAr ? (content?.titleAr || content?.heritageTitleAr) : (content?.titleEn || content?.heritageTitleEn)) ||
    content?.title ||
    dict.heritage.title;

  const desc1 =
    content?.desc1?.[lang] ||
    (isAr ? (content?.desc1Ar || content?.heritageDescAr) : (content?.desc1En || content?.heritageDescEn)) ||
    content?.desc1 ||
    dict.heritage.desc1;

  const desc2 =
    content?.desc2?.[lang] ||
    (isAr ? content?.desc2Ar : content?.desc2En) ||
    content?.desc2 ||
    dict.heritage.desc2;

  const ctaPrimary =
    content?.ctaPrimaryText?.[lang] ||
    content?.ctaPrimary?.[lang] ||
    (isAr ? content?.ctaPrimaryAr : content?.ctaPrimaryEn) ||
    content?.ctaPrimaryText ||
    dict.heritage.ctaPrimary;

  const rawPrimaryHref = content?.ctaPrimaryHref || '/contact';
  const ctaPrimaryHref = rawPrimaryHref.startsWith(`/${lang}`)
    ? rawPrimaryHref
    : rawPrimaryHref.startsWith('/')
    ? `/${lang}${rawPrimaryHref}`
    : rawPrimaryHref;

  const ctaSecondary =
    content?.ctaSecondaryText?.[lang] ||
    content?.ctaSecondary?.[lang] ||
    (isAr ? content?.ctaSecondaryAr : content?.ctaSecondaryEn) ||
    content?.ctaSecondaryText ||
    dict.heritage.ctaSecondary;

  const rawSecondaryHref = content?.ctaSecondaryHref || '/about';
  const ctaSecondaryHref = rawSecondaryHref.startsWith(`/${lang}`)
    ? rawSecondaryHref
    : rawSecondaryHref.startsWith('/')
    ? `/${lang}${rawSecondaryHref}`
    : rawSecondaryHref;

  return (
    <section className={`relative ${sectionContainer} ${sectionPaddingY}`}>
      {/* Geometric Angular Background Accent */}
      <div className="pointer-events-none absolute inset-y-0 start-0 -z-10 w-1/2 opacity-30">
        <div className="h-full w-full bg-[radial-gradient(#d83427_1px,transparent_1px)] [background-size:20px_20px]" />
      </div>

      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
        {/* Left Column: Copy & CTAs */}
        <FadeUp delay={0} duration={800} distance={24} className="lg:col-span-6">
          <h2 className={sectionHeading}>
            {title}
          </h2>
          {typeof desc1 === 'string' && /<[a-z][\s\S]*>/i.test(desc1) ? (
            <div
              className="pt-5 mt-6 text-sm leading-relaxed text-foreground/75 sm:text-base [&_strong]:font-bold [&_b]:font-bold [&_em]:italic [&_u]:underline [&_h2]:text-xl [&_h2]:font-bold [&_h3]:text-lg [&_h3]:font-bold [&_ul]:list-disc [&_ul]:ps-6 [&_ol]:list-decimal [&_ol]:ps-6 [&_a]:text-persici-crimson [&_a]:underline"
              dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(desc1) }}
            />
          ) : (
            <p className="pt-5 mt-6 text-sm leading-relaxed text-foreground/75 sm:text-base">
              {desc1}
            </p>
          )}
          {desc2 &&
            (typeof desc2 === 'string' && /<[a-z][\s\S]*>/i.test(desc2) ? (
              <div
                className="p-2 mt-4 text-sm leading-relaxed text-foreground/75 sm:text-base [&_strong]:font-bold [&_b]:font-bold [&_em]:italic [&_u]:underline [&_h2]:text-xl [&_h2]:font-bold [&_h3]:text-lg [&_h3]:font-bold [&_ul]:list-disc [&_ul]:ps-6 [&_ol]:list-decimal [&_ol]:ps-6 [&_a]:text-persici-crimson [&_a]:underline"
                dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(desc2) }}
              />
            ) : (
              <p className="p-2 mt-4 text-sm leading-relaxed text-foreground/75 sm:text-base">
                {desc2}
              </p>
            ))}

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <HomeButton
              href={ctaPrimaryHref}
              title={ctaPrimary}
              className="bg-persici-crimson text-white"
              currentLang={lang}
              isLangEffectIcon={true}
            />
            <HomeButton
              href={ctaSecondaryHref}
              title={ctaSecondary}
              className="border border-black/15 bg-light/30 text-dark"
              iconClassName="bg-dark text-light"
              currentLang={lang}
              isLangEffectIcon={true}
            />
          </div>
        </FadeUp>

        {/* Right Column: 3-Photo Collage Grid with Central Brand Badge */}
        <FadeUp delay={200} duration={800} distance={28} className="relative lg:col-span-6">
          <div className="relative grid grid-cols-2 gap-3.5 sm:gap-4.5">
            {/* Top Wide Photo */}
            {collage[0] && (
              <div
                data-image-slot="page:home:heritage:0"
                className="col-span-2 relative aspect-[16/9] sm:aspect-[16/8.5] overflow-hidden rounded-2xl sm:rounded-3xl border border-black/5 shadow-md"
              >
                <Image
                  src={collage[0].src}
                  alt={collage[0].alt}
                  fill
                  loading="lazy"
                  quality={85}
                  unoptimized={!isOptimizableImageUrl(collage[0].src)}
                  sizes="(max-width: 1024px) 100vw, 660px"
                  className="object-cover"
                />
              </div>
            )}

            {/* Bottom Left & Right Photos */}
            {collage.slice(1, 3).map((item: any, idx: number) => (
              <div
                key={item.id || item.src || idx}
                data-image-slot={`page:home:heritage:${idx + 1}`}
                className="relative aspect-[4/3] sm:aspect-square overflow-hidden rounded-2xl sm:rounded-3xl border border-black/5 shadow-md"
              >
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  loading="lazy"
                  quality={80}
                  unoptimized={!isOptimizableImageUrl(item.src)}
                  sizes="(max-width: 1024px) 50vw, 340px"
                  className="object-cover"
                />
              </div>
            ))}

            {/* Central Floating Brand Badge */}
            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex h-16 w-16 sm:h-20 sm:w-20 md:h-22 md:w-22 items-center justify-center overflow-hidden rounded-full border-[6px] sm:border-[8px] border-white bg-white p-0.5 shadow-md transition-transform duration-500 hover:scale-110"
              aria-hidden="true"
            >
              <Image
                src="/persici-icon.webp"
                alt=""
                width={88}
                height={88}
                loading="lazy"
                quality={85}
                className="h-full w-full object-contain select-none"
              />
            </div>
          </div>
        </FadeUp>
      </div>
    </section>
  );
}
