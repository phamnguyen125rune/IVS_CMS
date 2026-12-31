import sanitizeHtml from 'sanitize-html';

const ALLOWED_TAGS = [
  ...sanitizeHtml.defaults.allowedTags,
  'img',
  'video',
  'source',
  'iframe',
  'figure',
  'figcaption',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'u',
  's',
  'del',
  'ins',
  'mark',
  'span',
  'div',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'colgroup',
  'col',
];

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ALLOWED_TAGS,
  allowedAttributes: {
    ...sanitizeHtml.defaults.allowedAttributes,
    '*': ['class'],
    a: ['href', 'name', 'target', 'rel', 'title'],
    img: ['src', 'alt', 'title', 'width', 'height'],
    video: ['src', 'controls', 'width', 'height', 'poster', 'preload'],
    source: ['src', 'type'],
    iframe: ['src', 'width', 'height', 'frameborder', 'allow', 'allowfullscreen', 'title'],
    figure: ['style'],
    table: ['style'],
    td: ['colspan', 'rowspan', 'style'],
    th: ['colspan', 'rowspan', 'scope', 'style'],
    col: ['span', 'style'],
  },
  allowedStyles: {
    '*': {
      width: [/^\d+(\.\d+)?(%|px|rem|em)$/],
      'min-width': [/^\d+(\.\d+)?(%|px|rem|em)$/],
      'max-width': [/^\d+(\.\d+)?(%|px|rem|em)$/],
      height: [/^\d+(\.\d+)?(%|px|rem|em)|auto$/],
      'text-align': [/^left$|^right$|^center$|^justify$/],
      'vertical-align': [/^top$|^middle$|^bottom$|^baseline$/],
      'background-color': [
        /^#[0-9a-fA-F]{3,8}$|^rgb\([\d\s,]+?\)$|^rgba\([\d\s,.]+?\)$|^transparent$/,
      ],
      border: [
        /^none$|^0$|^[\d.]+px\s+(solid|dashed|dotted|none)\s+(#[0-9a-fA-F]{3,8}|rgb\([\d\s,]+?\)|rgba\([\d\s,.]+?\)|transparent|currentColor)$/,
      ],
      'border-style': [/^none$|^solid$|^dashed$|^dotted$/],
      'border-width': [/^\d+(\.\d+)?px$/],
      'border-color': [/^#[0-9a-fA-F]{3,8}$|^rgb\([\d\s,]+?\)$|^transparent$/],
    },
  },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: {
    img: ['http', 'https', 'data'],
    video: ['http', 'https'],
    source: ['http', 'https'],
    iframe: ['http', 'https'],
  },
  allowedIframeHostnames: [
    'www.youtube.com',
    'youtube.com',
    'www.youtube-nocookie.com',
    'player.vimeo.com',
  ],
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs:
        attribs.target === '_blank'
          ? { ...attribs, rel: attribs.rel || 'noopener noreferrer' }
          : attribs,
    }),
  },
};

/** Sanitizes rich-text or generated HTML before rendering with dangerouslySetInnerHTML. */
export function sanitizeHtmlContent(dirtyHtml?: string | null): string {
  if (!dirtyHtml) {
    return '';
  }

  return sanitizeHtml(dirtyHtml, SANITIZE_OPTIONS);
}
