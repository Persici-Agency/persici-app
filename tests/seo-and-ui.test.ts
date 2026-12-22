import test from 'node:test';
import assert from 'node:assert/strict';
import { UI_TOKENS } from '@/lib/styles/ui-tokens';
import {
  serializeJsonLd,
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
  buildBreadcrumbJsonLd,
} from '@/lib/seo/json-ld';
import { createMetadata } from '@/app/[lang]/_lib/metadata';
import { contactLeadSchema, appointmentLeadSchema } from '@/lib/validation/leads';

test('UI_TOKENS defines non-empty static Tailwind token strings', () => {
  const entries = Object.entries(UI_TOKENS);
  assert.ok(entries.length >= 10);
  for (const [key, value] of entries) {
    assert.equal(typeof value, 'string', `Expected string for token ${key}`);
    assert.ok(value.trim().length > 0, `Token ${key} should not be empty`);
  }
});

test('JSON-LD builders and serializer escape script breakout sequences', () => {
  const serialized = serializeJsonLd({
    '@context': 'https://schema.org',
    name: '</script><script>alert(1)</script> & Test',
  });
  assert.ok(!serialized.includes('</script>'));
  assert.ok(serialized.includes('\\u003c/script\\u003e'));
  assert.ok(serialized.includes('\\u0026'));

  const orgEn = buildOrganizationJsonLd('en');
  assert.equal(orgEn['@type'], 'Organization');
  assert.equal(orgEn.name, 'Persici');

  const orgAr = buildOrganizationJsonLd('ar');
  assert.equal(orgAr.name, 'بيرسيشي');

  const site = buildWebSiteJsonLd('ar');
  assert.equal(site['@type'], 'WebSite');
  assert.equal(site.inLanguage, 'ar');

  const breadcrumb = buildBreadcrumbJsonLd([
    { name: 'Home', url: 'https://persici.ai/en' },
    { name: 'Solutions', url: 'https://persici.ai/en/solutions' },
  ]);
  assert.equal(breadcrumb['@type'], 'BreadcrumbList');
  assert.equal((breadcrumb.itemListElement as unknown[]).length, 2);
});

test('createMetadata emits bilingual hreflang with x-default and OG images', () => {
  const metaEn = createMetadata({
    title: 'AI Integration',
    locale: 'en',
    path: '/solutions/ai-integration',
  });
  assert.equal((metaEn.title as { absolute: string }).absolute, 'AI Integration | Persici');
  assert.equal(
    (metaEn.alternates?.languages as Record<string, string>)['x-default'],
    'https://persici.ai/en/solutions/ai-integration'
  );
  assert.ok(Array.isArray(metaEn.openGraph?.images) && metaEn.openGraph.images.length > 0);

  const metaArDup = createMetadata({
    title: 'حلول الذكاء الاصطناعي - بيرسيشي',
    locale: 'ar',
    path: '/solutions/ai-integration',
  });
  assert.equal(
    (metaArDup.title as { absolute: string }).absolute,
    'حلول الذكاء الاصطناعي - بيرسيشي'
  );
});

test('Zod lead schemas validate valid payloads and reject invalid inputs', () => {
  const validContact = contactLeadSchema.safeParse({
    name: 'Tariq Hassan',
    email: 'tariq@example.com',
    message: 'Interested in AI workflow automation.',
  });
  assert.equal(validContact.success, true);

  const badContact = contactLeadSchema.safeParse({
    name: '',
    email: 'not-an-email',
  });
  assert.equal(badContact.success, false);

  const validAppt = appointmentLeadSchema.safeParse({
    name: 'Nadia Ali',
    email: 'nadia@example.com',
    selectedDate: '2026-12-28',
    selectedTime: '14:00',
  });
  assert.equal(validAppt.success, true);

  const badAppt = appointmentLeadSchema.safeParse({
    name: 'Nadia Ali',
    email: 'bad',
  });
  assert.equal(badAppt.success, false);
});
