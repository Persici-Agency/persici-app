/**
 * Static typed Tailwind utility class bundles reused across multiple sections and dashboard pages.
 */
export const UI_TOKENS = {
  sectionHeadingSlate:
    'font-primary text-3xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-slate-900',
  sectionSubtitleSlate:
    'mt-4 text-base sm:text-lg text-slate-600 leading-relaxed font-normal',
  sectionSubtitleRich:
    'mt-4 text-base sm:text-lg text-slate-600 leading-relaxed font-normal [&_p]:mb-2 [&_p:last-child]:mb-0',
  sectionEyebrowCrimson:
    'text-xs sm:text-sm font-semibold uppercase tracking-widest text-persici-crimson block mb-3',
  sectionHeaderCenter: 'text-center max-w-3xl mx-auto mb-14 sm:mb-20',
  normalSectionPaddingY: 'py-20 sm:py-28 lg:py-32 bg-white relative scroll-mt-24',
  cardGridCentered: 'flex flex-wrap justify-center gap-6 max-w-7xl mx-auto',
  dashboardPageContainer: 'w-full max-w-[1440px] mx-auto space-y-6 pb-16',
  dashboardPageHeading: 'text-2xl font-bold text-slate-900',
  crimsonIconSm: 'w-4 h-4 text-persici-crimson',
  mediaBadgeUsed:
    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600/95 text-white shadow-xs backdrop-blur-xs',
  mediaBadgeUnused:
    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-900/70 text-slate-100 backdrop-blur-xs',
  mediaPillUsed:
    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200/80 whitespace-nowrap',
  mediaPillUnused:
    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200/80 whitespace-nowrap',
} as const;

export type UiTokenKey = keyof typeof UI_TOKENS;
