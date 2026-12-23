'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import ReCAPTCHA from 'react-google-recaptcha';
import type { Dictionary } from '@dictionaries';
import { TbChevronDown } from 'react-icons/tb';
import {
  sectionContainer,
  sectionPaddingY,
  FadeUp,
  SwiperWrapper,
  HomeButton,
} from '@shared';
import { defaultSharedContactData, clientLogos as defaultClientLogos } from '@shared/data';
import { getStoredAttribution, trackLeadConversion } from '@/lib/tracking-events';
import { isOptimizableImageUrl } from '@/lib/media/image-display';

export type HomeContactSectionProps = {
  lang: string;
  dict: Dictionary;
  content?: any;
};

export function HomeContactSection({ lang, dict, content }: HomeContactSectionProps) {
  const isAr = lang === 'ar';
  const [sharedData, setSharedData] = useState<any>(content || null);

  useEffect(() => {
    fetch('/api/content/shared-contact')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const resolved = data?.content || data;
        if (resolved && typeof resolved === 'object' && Object.keys(resolved).length > 0) {
          setSharedData(resolved);
        }
      })
      .catch(() => {});
  }, []);

  const activeContent = {
    ...defaultSharedContactData,
    ...(content || {}),
    ...(sharedData || {}),
  };

  const customContactLogos =
    Array.isArray(sharedData?.clientLogos) && sharedData.clientLogos.length > 0
      ? sharedData.clientLogos
      : Array.isArray(content?.clientLogos) && content.clientLogos.length > 0
      ? content.clientLogos
      : defaultClientLogos;

  const captchaEnabled = activeContent?.captchaEnabled !== false;
  const captchaSiteKey =
    activeContent?.captchaSiteKey ||
    process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ||
    '6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI';
  const showLogosSwiper = activeContent?.showLogosSwiper !== false;

  const [isVerifiedHuman, setIsVerifiedHuman] = useState(!captchaEnabled);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [consent, setConsent] = useState(true);

  // Update verification status when captchaEnabled toggles
  useEffect(() => {
    if (!captchaEnabled) {
      setIsVerifiedHuman(true);
    }
  }, [captchaEnabled]);

  const recaptchaRef = useRef<ReCAPTCHA>(null);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    company: '',
    email: '',
    country: '',
    jobTitle: '',
    reason: '',
    message: '',
  });

  const defaultPoints = [
    dict.homeContact?.point1 || 'Discuss your unique business challenges',
    dict.homeContact?.point2 || 'Explore custom growth solutions built for your industry',
    dict.homeContact?.point3 || 'Get proven performance media & CRO guidance',
    dict.homeContact?.point4 || 'Identify the next step that fits your revenue goals',
  ];

  const rawPoints = activeContent?.points || defaultSharedContactData.points;
  const points: string[] =
    Array.isArray(rawPoints) && rawPoints.length > 0
      ? rawPoints.map((p: any) =>
          typeof p === 'string'
            ? p
            : (p?.[lang] || (isAr ? p?.ar : p?.en) || '')
        )
      : defaultPoints;

  const leftTitle =
    activeContent?.leftTitle?.[lang] ||
    (isAr
      ? (activeContent?.leftTitleAr || activeContent?.leftTitle?.ar || activeContent?.homeContactLeftTitleAr)
      : (activeContent?.leftTitleEn || activeContent?.leftTitle?.en || activeContent?.homeContactLeftTitleEn)) ||
    (typeof activeContent?.leftTitle === 'string' ? activeContent.leftTitle : '') ||
    dict.homeContact?.leftTitle ||
    defaultSharedContactData.leftTitle[isAr ? 'ar' : 'en'];

  const title =
    activeContent?.title?.[lang] ||
    (isAr
      ? (activeContent?.titleAr || activeContent?.title?.ar || activeContent?.homeContactTitleAr)
      : (activeContent?.titleEn || activeContent?.title?.en || activeContent?.homeContactTitleEn)) ||
    (typeof activeContent?.title === 'string' ? activeContent.title : '') ||
    dict.homeContact?.title ||
    defaultSharedContactData.title[isAr ? 'ar' : 'en'];

  const subtitle =
    activeContent?.subtitle?.[lang] ||
    (isAr
      ? (activeContent?.subtitleAr || activeContent?.subtitle?.ar || activeContent?.homeContactSubtitleAr)
      : (activeContent?.subtitleEn || activeContent?.subtitle?.en || activeContent?.homeContactSubtitleEn)) ||
    (typeof activeContent?.subtitle === 'string' ? activeContent.subtitle : '') ||
    dict.homeContact?.subtitle ||
    defaultSharedContactData.subtitle[isAr ? 'ar' : 'en'];

  const trustedBy =
    activeContent?.trustedBy?.[lang] ||
    (isAr
      ? (activeContent?.trustedByAr || activeContent?.trustedBy?.ar)
      : (activeContent?.trustedByEn || activeContent?.trustedBy?.en)) ||
    (typeof activeContent?.trustedBy === 'string' ? activeContent.trustedBy : '') ||
    dict.homeContact?.trustedBy ||
    defaultSharedContactData.trustedBy[isAr ? 'ar' : 'en'];

  const bgImage = activeContent?.bgImage || defaultSharedContactData.bgImage || '/images/footer/footer.gif';

  const rawCountries = activeContent?.countries || defaultSharedContactData.countries;
  const countries: string[] = Array.isArray(rawCountries) && rawCountries.length > 0
    ? rawCountries.map((c: any) =>
        typeof c === 'string'
          ? c
          : (c?.[lang] || (isAr ? c?.ar : c?.en) || '')
      )
    : defaultSharedContactData.countries;

  const rawReasons = activeContent?.reasons || defaultSharedContactData.reasons;
  const reasonsList: { key: string; label: string }[] = Array.isArray(rawReasons) && rawReasons.length > 0
    ? rawReasons.map((r: any) => ({
        key: typeof r === 'string' ? r : (r.id || r.key || r.labelEn || ''),
        label:
          typeof r === 'string'
            ? r
            : (isAr ? (r.labelAr || r.ar) : (r.labelEn || r.en || r.label)) || r.id || '',
      }))
    : defaultSharedContactData.reasons.map((r: any) => ({
        key: r.id,
        label: isAr ? r.labelAr : r.labelEn,
      }));

  const successTitle =
    activeContent?.successTitle?.[lang] ||
    (isAr ? activeContent?.successTitle?.ar : activeContent?.successTitle?.en) ||
    dict.homeContact?.successTitle ||
    defaultSharedContactData.successTitle[isAr ? 'ar' : 'en'];

  const successMsg =
    activeContent?.successMessage?.[lang] ||
    (isAr ? activeContent?.successMessage?.ar : activeContent?.successMessage?.en) ||
    dict.homeContact?.successMsg ||
    defaultSharedContactData.successMessage[isAr ? 'ar' : 'en'];

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleCaptchaChange = (token: string | null) => {
    setIsVerifiedHuman(Boolean(token));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (captchaEnabled && !isVerifiedHuman) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const payload = {
        name: `${formData.firstName} ${formData.lastName}`.trim(),
        email: formData.email.trim(),
        company: formData.company.trim(),
        country: formData.country.trim(),
        jobTitle: formData.jobTitle.trim(),
        reason: formData.reason.trim(),
        message: formData.message.trim(),
        subject: formData.reason ? `Contact: ${formData.reason}` : 'General Agency Inquiry',
        attribution: getStoredAttribution(),
      };

      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to submit inquiry. Please try again.');
      }

      trackLeadConversion('contact', {
        reason: formData.reason || 'General Inquiry',
        country: formData.country || '',
        company: formData.company || '',
      });
      setIsSubmitted(true);
    } catch (err) {
      console.error('[HomeContactSection] Submit error:', err);
      setErrorMessage(err instanceof Error ? err.message : 'An error occurred while sending your inquiry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData({
      firstName: '',
      lastName: '',
      company: '',
      email: '',
      country: '',
      jobTitle: '',
      reason: '',
      message: '',
    });
    setIsVerifiedHuman(!captchaEnabled);
    setIsSubmitted(false);
    recaptchaRef.current?.reset();
  };

  return (
    <section className={`relative overflow-hidden bg-persici-black ${sectionPaddingY}`}>
      {/* Background Animated Backdrop from GIF */}
      <div
        data-image-bg-slot="page:shared-contact:bgImage"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <Image
          src={bgImage}
          alt=""
          fill
          loading="lazy"
          quality={80}
          sizes="100vw"
          unoptimized={!isOptimizableImageUrl(bgImage)}
          className="absolute inset-0 h-full w-full object-cover"
        />
        {/* Subtle Ambient Overlay for Depth & Contrast */}
        <div className="absolute inset-0 bg-black/15 backdrop-blur-[0.5px]" />
      </div>

      {/* Main Centered Contact Card (Structured with sectionContainer) */}
      <div className={sectionContainer}>
        <FadeUp delay={0} duration={800} distance={28}>
          <div className="relative mx-auto w-full rounded-3xl sm:rounded-[2.5rem] bg-white p-6 sm:p-10 lg:p-14 shadow-2xl border border-black/10 text-foreground">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14 items-start">

              {/* Left Column: Ready to learn more? & Checklist (Bottom in mobile/tablet, Left on desktop) */}
              <div className="flex flex-col justify-between h-full order-2 lg:order-1 lg:col-span-6 lg:pe-6 border-t border-black/10 pt-8 sm:pt-10 lg:border-t-0 lg:pt-0">
                <div>
                  <h3 className="font-primary text-2xl sm:text-3xl lg:text-4xl font-medium text-foreground tracking-tight">
                    {leftTitle}
                  </h3>

                  <ul className="mt-8 space-y-4 sm:space-y-5">
                    {points.map((pointText, idx) => (
                      <li key={idx} className="flex items-start gap-3.5 text-sm sm:text-base text-foreground/80 font-medium leading-relaxed">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-dark text-dark mt-0.5 shadow-2xs font-semibold text-xs">
                          ✓
                        </span>
                        <span>{pointText}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Bottom Trust Row with SwiperWrapper */}
                {showLogosSwiper && (
                  <div className="mt-10 sm:mt-14 border-t border-black/10 pt-6">
                    <div className="w-full overflow-hidden">
                      <SwiperWrapper
                        title={trustedBy}
                        logos={customContactLogos}
                        showTitle={true}
                        titleClassName="text-center"
                        logoSize="sm"
                        logoHeight={undefined}
                        speed="normal"
                        gap="xs"
                        fadeMask={true}
                        pauseOnHover={false}
                        className="py-1"
                        logoWhiteAndBlackColor={false}
                        hoverOnRealColor={false}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Get in touch Form (Top in mobile/tablet, Right on desktop) */}
              <div className="order-1 lg:order-2 lg:col-span-6">
                <div>
                  <h2 className="font-primary text-3xl sm:text-4xl lg:text-5xl font-medium text-foreground tracking-tight">
                    {title}
                  </h2>
                  <p className="mt-3 text-sm sm:text-base leading-relaxed text-foreground/75">
                    {subtitle}
                  </p>
                  <span className="mt-3 block text-xs text-foreground/50">
                    {dict.homeContact?.requiredNote || '* Required field'}
                  </span>
                </div>

                {isSubmitted ? (
                  <div className="mt-8 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-8 text-center animate-wave-1">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg text-2xl font-semibold">
                      ✓
                    </div>
                    <h4 className="font-primary text-xl font-medium text-foreground mt-4">
                      {successTitle}
                    </h4>
                    <p className="mt-2 text-sm text-foreground/75 max-w-md mx-auto leading-relaxed">
                      {successMsg}
                    </p>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="mt-6 inline-flex items-center gap-2 rounded-full border border-black/15 bg-white px-6 py-2.5 text-xs font-semibold text-foreground hover:bg-black/5 transition-all shadow-xs cursor-pointer"
                    >
                      {dict.homeContact?.reset || (isAr ? 'إرسال استفسار آخر' : 'Send another inquiry')}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    {/* Row 1: First Name, Last Name, Company */}
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                      <div>
                        <label className="block text-xs font-semibold text-foreground/80 mb-1">
                          {dict.homeContact?.firstName || 'First name'} *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.firstName}
                          onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                          className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-foreground outline-none transition-all focus:border-persici-crimson focus:ring-2 focus:ring-persici-crimson/20"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-foreground/80 mb-1">
                          {dict.homeContact?.lastName || 'Last name'} *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.lastName}
                          onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                          className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-foreground outline-none transition-all focus:border-persici-crimson focus:ring-2 focus:ring-persici-crimson/20"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-foreground/80 mb-1">
                          {dict.homeContact?.company || 'Company'} *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.company}
                          onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                          className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-foreground outline-none transition-all focus:border-persici-crimson focus:ring-2 focus:ring-persici-crimson/20"
                        />
                      </div>
                    </div>

                    {/* Row 2: Email & Country */}
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-foreground/80 mb-1">
                          {dict.homeContact?.email || 'Email'} *
                        </label>
                        <input
                          type="email"
                          required
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-foreground outline-none transition-all focus:border-persici-crimson focus:ring-2 focus:ring-persici-crimson/20"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-foreground/80 mb-1">
                          {dict.homeContact?.country || 'Country'} *
                        </label>
                        <div className="relative">
                          <select
                            required
                            value={formData.country}
                            onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                            className="w-full appearance-none rounded-xl border border-black/15 bg-white ps-3.5 pe-11 py-2.5 text-sm text-foreground outline-none transition-all focus:border-persici-crimson focus:ring-2 focus:ring-persici-crimson/20 cursor-pointer"
                          >
                            <option value="">{dict.homeContact?.countryPlaceholder || 'Select a country'}</option>
                            {countries.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                          <div className="pointer-events-none absolute inset-y-0 end-0 flex items-center pe-4 text-foreground/50">
                            <TbChevronDown className="h-4 w-4" />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Row 3: Job Title & Reason for Contacting */}
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-foreground/80 mb-1">
                          {dict.homeContact?.jobTitle || 'Job Title'} *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.jobTitle}
                          onChange={(e) => setFormData({ ...formData, jobTitle: e.target.value })}
                          className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-foreground outline-none transition-all focus:border-persici-crimson focus:ring-2 focus:ring-persici-crimson/20"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-foreground/80 mb-1">
                          {dict.homeContact?.reason || 'Reason for contacting'}
                        </label>
                        <div className="relative">
                          <select
                            value={formData.reason}
                            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                            className="w-full appearance-none rounded-xl border border-black/15 bg-white ps-3.5 pe-11 py-2.5 text-sm text-foreground outline-none transition-all focus:border-persici-crimson focus:ring-2 focus:ring-persici-crimson/20 cursor-pointer"
                          >
                            <option value="">{dict.homeContact?.reasonPlaceholder || (isAr ? 'اختر سبب التواصل' : 'Select reasons')}</option>
                            {reasonsList.map((r) => (
                              <option key={r.key} value={r.key}>
                                {r.label}
                              </option>
                            ))}
                          </select>
                          <div className="pointer-events-none absolute inset-y-0 end-0 flex items-center pe-4 text-foreground/50">
                            <TbChevronDown className="h-4 w-4" />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Row 4: Message */}
                    <div>
                      <label className="block text-xs font-semibold text-foreground/80 mb-1">
                        {dict.homeContact?.message || 'Message'}
                      </label>
                      <textarea
                        rows={3}
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        placeholder={dict.homeContact?.messagePlaceholder || 'How can we help you?'}
                        className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-foreground outline-none transition-all focus:border-persici-crimson focus:ring-2 focus:ring-persici-crimson/20"
                      />
                    </div>

                    {/* Google reCAPTCHA v2 Widget (Rendered only if captchaEnabled is true) */}
                    {captchaEnabled && (
                      <div className="pt-2">
                        <div className="inline-block overflow-hidden rounded-sm border border-black/10 shadow-2xs">
                          <ReCAPTCHA
                            ref={recaptchaRef}
                            sitekey={captchaSiteKey}
                            onChange={handleCaptchaChange}
                            onExpired={() => handleCaptchaChange(null)}
                            onErrored={() => handleCaptchaChange(null)}
                            hl={lang}
                            theme="light"
                          />
                        </div>
                      </div>
                    )}

                    {/* Error Banner */}
                    {errorMessage && (
                      <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 font-medium">
                        {errorMessage}
                      </div>
                    )}

                    {/* Marketing Consent & HomeButton Submit Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                      <label className="flex items-start gap-2.5 cursor-pointer select-none max-w-sm">
                        <input
                          type="checkbox"
                          checked={consent}
                          onChange={(e) => setConsent(e.target.checked)}
                          className="h-4 w-4 mt-0.5 rounded accent-persici-crimson cursor-pointer shrink-0"
                        />
                        <span className="text-xs leading-tight text-foreground/70">
                          {dict.homeContact?.consent ||
                            'Sign me up to receive future marketing communications regarding our products, services and events.'}
                        </span>
                      </label>

                      <HomeButton
                        type="submit"
                        title={isSubmitting ? (dict.homeContact?.submitting || 'Sending...') : (dict.homeContact?.submit || 'Submit')}
                        disabled={captchaEnabled ? !isVerifiedHuman : false}
                        loading={isSubmitting}
                        currentLang={lang}
                        isLangEffectIcon={true}
                        className="bg-persici-crimson text-white text-sm font-semibold shrink-0"
                        iconClassName="bg-white text-persici-crimson"
                      />
                    </div>

                    {/* Legal Disclaimer */}
                    <p className="pt-2 text-[9.5px] leading-relaxed text-foreground/50">
                      {dict.homeContact?.disclaimer ||
                        'By submitting this form, you authorize Persici to contact you regarding your inquiry. Read our Privacy Policy for more detail or opt out at any time.'}
                    </p>
                  </form>
                )}
              </div>

            </div>
          </div>
        </FadeUp>
      </div>
    </section>
  );
}
