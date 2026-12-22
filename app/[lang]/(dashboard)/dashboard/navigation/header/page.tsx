'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import {
  TbPlus,
  TbTrash,
  TbDeviceFloppy,
  TbCheck,
  TbAlertCircle,
  TbChevronDown,
  TbChevronRight,
  TbChevronLeft,
  TbArrowUp,
  TbArrowDown,
  TbRotate,
  TbExternalLink,
} from 'react-icons/tb';
import { UI_TOKENS } from '@/lib/styles/ui-tokens';
import {
  getDefaultHeaderNavConfig,
  normalizeHeaderNavConfig,
  type HeaderNavConfig,
  type NormalizedNavLink,
  type NormalizedNavSubItem,
} from '@/lib/navigation-utils';

export default function HeaderNavBuilderPage() {
  const routeParams = useParams();
  const lang = (routeParams?.lang as string) || 'en';
  const isRtl = lang === 'ar';

  const [config, setConfig] = useState<HeaderNavConfig>(() => getDefaultHeaderNavConfig());
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [saveErrorText, setSaveErrorText] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetch('/api/navigation', { cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok || !data) {
          throw new Error(data?.error || `HTTP ${res.status}`);
        }
        return data;
      })
      .then((data) => {
        if (!active) return;
        const normalized = normalizeHeaderNavConfig(data.header);
        setConfig(normalized);
        setLoadError(null);
        // Keep dropdown sections collapsed cleanly or expand first dropdown for discoverability
        setExpandedKeys({});
      })
      .catch((err) => {
        if (!active) return;
        console.error('Failed to load header nav:', err);
        setLoadError(
          err instanceof Error ? err.message : 'Failed to load navigation settings'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const toggleExpanded = (itemKey: string) => {
    setExpandedKeys((prev) => ({
      ...prev,
      [itemKey]: !prev[itemKey],
    }));
  };

  const handleAddTopLink = () => {
    const newKey = `custom-link-${Date.now()}`;
    const newLink: NormalizedNavLink = {
      key: newKey,
      label: { en: 'New Link', ar: 'رابط جديد' },
      href: '/',
      hasDropdown: false,
      subItems: [],
    };
    setConfig((prev) => ({
      ...prev,
      links: [...prev.links, newLink],
    }));
    setExpandedKeys((prev) => ({ ...prev, [newKey]: true }));
  };

  const handleRemoveTopLink = (index: number) => {
    setConfig((prev) => ({
      ...prev,
      links: prev.links.filter((_, i) => i !== index),
    }));
  };

  const handleMoveTopLink = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    setConfig((prev) => {
      if (target < 0 || target >= prev.links.length) return prev;
      const nextLinks = [...prev.links];
      const [moved] = nextLinks.splice(index, 1);
      nextLinks.splice(target, 0, moved);
      return { ...prev, links: nextLinks };
    });
  };

  const handleUpdateTopLink = (
    index: number,
    field: 'en' | 'ar' | 'href',
    value: string
  ) => {
    setConfig((prev) => {
      const updated = [...prev.links];
      const current = updated[index];
      if (!current) return prev;
      const item: NormalizedNavLink = {
        ...current,
        label: { ...(current.label || { en: '', ar: '' }) },
      };
      if (field === 'en') item.label = { ...item.label, en: value };
      else if (field === 'ar') item.label = { ...item.label, ar: value };
      else if (field === 'href') item.href = value;
      updated[index] = item;
      return { ...prev, links: updated };
    });
  };

  const handleAddChildLink = (parentIndex: number) => {
    setConfig((prev) => {
      const updated = [...prev.links];
      const current = updated[parentIndex];
      if (!current) return prev;
      const newChild: NormalizedNavSubItem = {
        key: `sub-link-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        label: { en: 'Sub Link', ar: 'رابط فرعي' },
        href: '/',
      };
      const nextSubItems = [...(current.subItems || []), newChild];
      updated[parentIndex] = {
        ...current,
        hasDropdown: nextSubItems.length > 0,
        subItems: nextSubItems,
      };
      return { ...prev, links: updated };
    });
    const parentKey = config.links[parentIndex]?.key;
    if (parentKey) {
      setExpandedKeys((prev) => ({ ...prev, [parentKey]: true }));
    }
  };

  const handleRemoveChildLink = (parentIndex: number, childIndex: number) => {
    setConfig((prev) => {
      const updated = [...prev.links];
      const current = updated[parentIndex];
      if (!current) return prev;
      const nextSubItems = (current.subItems || []).filter((_, ci) => ci !== childIndex);
      updated[parentIndex] = {
        ...current,
        hasDropdown: nextSubItems.length > 0,
        subItems: nextSubItems,
      };
      return { ...prev, links: updated };
    });
  };

  const handleMoveChildLink = (
    parentIndex: number,
    childIndex: number,
    direction: -1 | 1
  ) => {
    const target = childIndex + direction;
    setConfig((prev) => {
      const updated = [...prev.links];
      const current = updated[parentIndex];
      if (!current) return prev;
      const nextSubItems = [...(current.subItems || [])];
      if (target < 0 || target >= nextSubItems.length) return prev;
      const [moved] = nextSubItems.splice(childIndex, 1);
      nextSubItems.splice(target, 0, moved);
      updated[parentIndex] = {
        ...current,
        subItems: nextSubItems,
      };
      return { ...prev, links: updated };
    });
  };

  const handleUpdateChildLink = (
    parentIndex: number,
    childIndex: number,
    field: 'en' | 'ar' | 'href',
    value: string
  ) => {
    setConfig((prev) => {
      const updated = [...prev.links];
      const current = updated[parentIndex];
      if (!current) return prev;
      const subItems = [...(current.subItems || [])];
      const existingChild = subItems[childIndex];
      if (!existingChild) return prev;
      const child: NormalizedNavSubItem = {
        ...existingChild,
        label: { ...(existingChild.label || { en: '', ar: '' }) },
      };
      if (field === 'en') child.label = { ...child.label, en: value };
      else if (field === 'ar') child.label = { ...child.label, ar: value };
      else if (field === 'href') child.href = value;
      subItems[childIndex] = child;
      updated[parentIndex] = { ...current, subItems };
      return { ...prev, links: updated };
    });
  };

  const handleResetDefaults = () => {
    setConfig(getDefaultHeaderNavConfig());
    setSaveStatus('idle');
    setSaveErrorText(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveStatus('idle');
    setSaveErrorText(null);
    try {
      const normalizedToSave = normalizeHeaderNavConfig(config);
      const res = await fetch('/api/navigation', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'header',
          links: normalizedToSave.links,
          ctaButton: normalizedToSave.ctaButton,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        if (data.header) {
          setConfig(normalizeHeaderNavConfig(data.header));
        }
        setSaveStatus('success');
        setTimeout(() => setSaveStatus('idle'), 3500);
      } else {
        setSaveStatus('error');
        setSaveErrorText(data?.error || `HTTP ${res.status}`);
      }
    } catch (err) {
      setSaveStatus('error');
      setSaveErrorText(err instanceof Error ? err.message : 'Network error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className={UI_TOKENS.dashboardPageContainer}>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-persici-crimson mb-1">
            <span>{isRtl ? 'التنقل العام للموقع' : 'Global Navigation'}</span>
          </div>
          <h1 className={UI_TOKENS.dashboardPageHeading}>
            {isRtl ? 'بناء قائمة الهيدر (Header Menu Builder)' : 'Header Menu Builder'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {isRtl
              ? 'إدارة شريط التنقل الرئيسي بالعناوين الإنجليزية والعربية والروابط والقوائم المنسدلة.'
              : 'Build the primary navigation bar with English and Arabic labels, target URLs, and nested dropdowns.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {saveStatus === 'success' && (
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 font-semibold">
              <TbCheck className="w-4 h-4" />
              <span>{isRtl ? 'تم الحفظ والنشر!' : 'Published & Revalidated!'}</span>
            </div>
          )}
          {saveStatus === 'error' && (
            <div className="flex items-center gap-1.5 text-xs text-red-600 bg-red-50 px-3 py-1.5 rounded-lg border border-red-200 font-semibold">
              <TbAlertCircle className="w-4 h-4 shrink-0" />
              <span>{saveErrorText || (isRtl ? 'فشل الحفظ' : 'Save Failed')}</span>
            </div>
          )}

          <button
            type="button"
            disabled={saving || loading}
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            title={
              isRtl
                ? 'استعادة القائمة الافتراضية للموقع'
                : 'Load default navigation links into the editor'
            }
          >
            <TbRotate className="w-4 h-4" />
            <span>{isRtl ? 'استعادة الافتراضي' : 'Load Defaults'}</span>
          </button>

          <a
            href={`/${lang}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold transition-colors"
          >
            <TbExternalLink className="w-4 h-4" />
            <span>{isRtl ? 'معاينة الموقع' : 'Preview Site'}</span>
          </a>

          <button
            type="button"
            disabled={saving || loading}
            onClick={handleSave}
            className="flex items-center gap-2 px-5 py-2.5 bg-persici-crimson text-white rounded-xl text-xs font-semibold hover:bg-red-700 transition-colors shadow-sm cursor-pointer disabled:opacity-50"
          >
            <TbDeviceFloppy className="w-4 h-4" />
            <span>
              {saving
                ? isRtl
                  ? 'جارٍ الحفظ...'
                  : 'Saving...'
                : isRtl
                ? 'حفظ ونشر القائمة'
                : 'Save & Publish Menu'}
            </span>
          </button>
        </div>
      </div>

      {loadError && (
        <div className="flex items-center justify-between gap-3 bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-2xl text-xs font-medium">
          <div className="flex items-center gap-2">
            <TbAlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              {isRtl
                ? `تعذر تحميل الإعدادات من الخادم (${loadError})، تم عرض القائمة الافتراضية.`
                : `Could not fetch saved menu from server (${loadError}). Showing default navigation layout.`}
            </span>
          </div>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-persici-crimson border-t-transparent mb-3" />
          <p className="text-sm">
            {isRtl ? 'جارٍ تحميل إعدادات القائمة...' : 'Loading navigation settings...'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header Action Button Settings */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {isRtl ? 'زر الإجراء في الهيدر (CTA Button)' : 'Header CTA Button'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isRtl
                    ? 'زر الدعوة لاتخاذ إجراء الظاهر في أعلى يمين/يسار شريط التنقل'
                    : 'The high-conversion action button in the navbar'}
                </p>
              </div>
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(config.ctaButton?.enabled)}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      ctaButton: { ...prev.ctaButton, enabled: e.target.checked },
                    }))
                  }
                  className="rounded text-persici-crimson focus:ring-persici-crimson h-4 w-4 cursor-pointer"
                />
                <span className="text-xs font-semibold text-slate-700">
                  {isRtl ? 'إظهار الزر' : 'Display CTA Button'}
                </span>
              </label>
            </div>

            {config.ctaButton?.enabled && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isRtl ? 'النص (بالإنجليزية)' : 'Label (English)'}
                  </label>
                  <input
                    type="text"
                    value={config.ctaButton.text?.en ?? ''}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        ctaButton: {
                          ...prev.ctaButton,
                          text: { ...prev.ctaButton.text, en: e.target.value },
                        },
                      }))
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-persici-crimson/20 focus:border-persici-crimson outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isRtl ? 'النص (بالعربية)' : 'Label (Arabic)'}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={config.ctaButton.text?.ar ?? ''}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        ctaButton: {
                          ...prev.ctaButton,
                          text: { ...prev.ctaButton.text, ar: e.target.value },
                        },
                      }))
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-persici-crimson/20 focus:border-persici-crimson outline-none font-arabic"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isRtl ? 'مسار الرابط (Target URL)' : 'Target Path / URL'}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={config.ctaButton.href ?? '/contact'}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        ctaButton: { ...prev.ctaButton, href: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-persici-crimson/20 focus:border-persici-crimson outline-none font-mono"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Navigation Links List */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {isRtl ? 'شجرة عناصر القائمة الرئيسية' : 'Navigation Items Tree'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isRtl
                    ? 'إدارة الروابط الرئيسية وترتيبها وإضافة القوائم الفرعية المنسدلة'
                    : 'Configure top-level items, ordering, and dropdown sub-items'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddTopLink}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-persici-crimson bg-persici-crimson/10 hover:bg-persici-crimson/20 rounded-xl transition-colors cursor-pointer"
              >
                <TbPlus className="w-4 h-4" />
                <span>{isRtl ? 'إضافة رابط رئيسي' : 'Add Main Link'}</span>
              </button>
            </div>

            {config.links.length === 0 ? (
              <div className="p-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-center space-y-2">
                <p className="text-xs font-semibold text-slate-600">
                  {isRtl ? 'لا توجد روابط في القائمة حالياً.' : 'No navigation links configured yet.'}
                </p>
                <button
                  type="button"
                  onClick={handleAddTopLink}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-persici-crimson text-white text-xs font-semibold cursor-pointer"
                >
                  <TbPlus className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'إضافة أول رابط' : 'Add First Link'}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4 pt-2">
                {config.links.map((item, idx) => {
                  const subCount = item.subItems?.length || 0;
                  const isExpanded =
                    expandedKeys[item.key] !== undefined
                      ? expandedKeys[item.key]
                      : subCount > 0 && idx === 0;

                  return (
                    <div
                      key={item.key || idx}
                      className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3"
                    >
                      {/* Top Level Item Form */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                        <div className="md:col-span-3">
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                            {isRtl ? 'العنوان (English)' : 'Title (English)'}
                          </label>
                          <input
                            type="text"
                            value={item.label?.en ?? ''}
                            onChange={(e) => handleUpdateTopLink(idx, 'en', e.target.value)}
                            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-persici-crimson/20 focus:border-persici-crimson outline-none font-medium"
                          />
                        </div>

                        <div className="md:col-span-3">
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                            {isRtl ? 'العنوان (العربية)' : 'Title (Arabic)'}
                          </label>
                          <input
                            type="text"
                            dir="rtl"
                            value={item.label?.ar ?? ''}
                            onChange={(e) => handleUpdateTopLink(idx, 'ar', e.target.value)}
                            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-persici-crimson/20 focus:border-persici-crimson outline-none font-arabic font-medium"
                          />
                        </div>

                        <div className="md:col-span-3">
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                            {isRtl ? 'المسار (URL Path)' : 'URL Path'}
                          </label>
                          <input
                            type="text"
                            dir="ltr"
                            value={item.href ?? ''}
                            onChange={(e) => handleUpdateTopLink(idx, 'href', e.target.value)}
                            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-persici-crimson/20 focus:border-persici-crimson outline-none font-mono"
                          />
                        </div>

                        <div className="md:col-span-3 flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleExpanded(item.key)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors cursor-pointer"
                          >
                            {isExpanded ? (
                              <TbChevronDown className="w-3.5 h-3.5 text-persici-crimson" />
                            ) : isRtl ? (
                              <TbChevronLeft className="w-3.5 h-3.5 text-slate-400" />
                            ) : (
                              <TbChevronRight className="w-3.5 h-3.5 text-slate-400" />
                            )}
                            <span>
                              {isRtl ? `فرعي (${subCount})` : `Sub (${subCount})`}
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveTopLink(idx, -1)}
                            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 transition-colors cursor-pointer disabled:opacity-30"
                            title={isRtl ? 'تحريك لأعلى' : 'Move up'}
                          >
                            <TbArrowUp className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={idx === config.links.length - 1}
                            onClick={() => handleMoveTopLink(idx, 1)}
                            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 transition-colors cursor-pointer disabled:opacity-30"
                            title={isRtl ? 'تحريك لأسفل' : 'Move down'}
                          >
                            <TbArrowDown className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRemoveTopLink(idx)}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-white border border-transparent hover:border-red-200 transition-colors cursor-pointer"
                            title={isRtl ? 'حذف الرابط' : 'Delete Link'}
                          >
                            <TbTrash className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Nested Dropdown Children */}
                      {isExpanded && (
                        <div className="ps-4 sm:ps-6 border-s-2 border-persici-crimson/30 space-y-2 pt-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                              {isRtl
                                ? `الروابط الفرعية المنسدلة (${subCount})`
                                : `Nested Dropdown Links (${subCount})`}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAddChildLink(idx)}
                              className="text-[11px] font-semibold text-persici-crimson hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <TbPlus className="w-3.5 h-3.5" />
                              <span>{isRtl ? 'إضافة رابط فرعي' : 'Add Sub Link'}</span>
                            </button>
                          </div>

                          {subCount === 0 ? (
                            <p className="text-[11px] text-slate-400 italic py-1">
                              {isRtl
                                ? 'لا توجد روابط فرعية — سيظهر كرابط مباشر.'
                                : 'No dropdown sub-links — renders as a direct link.'}
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {item.subItems.map((child, cIdx) => (
                                <div
                                  key={child.key || cIdx}
                                  className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-white p-2.5 rounded-xl border border-slate-200"
                                >
                                  <div className="md:col-span-3">
                                    <input
                                      type="text"
                                      placeholder="Sub-item EN"
                                      value={child.label?.en ?? ''}
                                      onChange={(e) =>
                                        handleUpdateChildLink(idx, cIdx, 'en', e.target.value)
                                      }
                                      className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-1 focus:ring-persici-crimson focus:border-persici-crimson outline-none"
                                    />
                                  </div>
                                  <div className="md:col-span-3">
                                    <input
                                      type="text"
                                      dir="rtl"
                                      placeholder="Sub-item AR"
                                      value={child.label?.ar ?? ''}
                                      onChange={(e) =>
                                        handleUpdateChildLink(idx, cIdx, 'ar', e.target.value)
                                      }
                                      className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-1 focus:ring-persici-crimson focus:border-persici-crimson outline-none font-arabic"
                                    />
                                  </div>
                                  <div className="md:col-span-4">
                                    <input
                                      type="text"
                                      dir="ltr"
                                      placeholder="/path"
                                      value={child.href ?? ''}
                                      onChange={(e) =>
                                        handleUpdateChildLink(idx, cIdx, 'href', e.target.value)
                                      }
                                      className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] focus:ring-1 focus:ring-persici-crimson focus:border-persici-crimson outline-none"
                                    />
                                  </div>
                                  <div className="md:col-span-2 flex items-center justify-end gap-1">
                                    <button
                                      type="button"
                                      disabled={cIdx === 0}
                                      onClick={() => handleMoveChildLink(idx, cIdx, -1)}
                                      className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer disabled:opacity-30"
                                      title={isRtl ? 'أعلى' : 'Up'}
                                    >
                                      <TbArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={cIdx === subCount - 1}
                                      onClick={() => handleMoveChildLink(idx, cIdx, 1)}
                                      className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer disabled:opacity-30"
                                      title={isRtl ? 'أسفل' : 'Down'}
                                    >
                                      <TbArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveChildLink(idx, cIdx)}
                                      className="p-1 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                                      title={isRtl ? 'حذف' : 'Remove'}
                                    >
                                      <TbTrash className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
