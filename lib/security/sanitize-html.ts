import sanitizeHtml from 'sanitize-html';

const CMS_SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    'p',
    'br',
    'strong',
    'b',
    'em',
    'i',
    'u',
    's',
    'span',
    'div',
    'ul',
    'ol',
    'li',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'blockquote',
    'a',
    'code',
    'pre',
    'sub',
    'sup',
    'mark',
    'hr',
    'table',
    'thead',
    'tbody',
    'tr',
    'th',
    'td',
    'figure',
    'figcaption',
    'img',
  ],
  allowedAttributes: {
    '*': ['class', 'dir', 'lang', 'title'],
    a: ['href', 'target', 'rel', 'class', 'title'],
    img: ['src', 'alt', 'width', 'height', 'class', 'loading'],
  },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  transformTags: {
    a: (tagName, attribs) => {
      if (attribs.target === '_blank') {
        const existingRel = attribs.rel ? attribs.rel.split(/\s+/).filter(Boolean) : [];
        if (!existingRel.includes('noopener')) existingRel.push('noopener');
        if (!existingRel.includes('noreferrer')) existingRel.push('noreferrer');
        return {
          tagName,
          attribs: {
            ...attribs,
            rel: existingRel.join(' '),
          },
        };
      }
      return { tagName, attribs };
    },
  },
};

/**
 * Sanitizes CMS-authored HTML before storing or rendering via dangerouslySetInnerHTML.
 */
export function sanitizeCmsHtml(html: string | undefined | null): string {
  if (!html) return '';
  return sanitizeHtml(html, CMS_SANITIZE_OPTIONS);
}
