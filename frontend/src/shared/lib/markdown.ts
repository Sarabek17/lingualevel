/**
 * Juda yengil markdown -> HTML. Tashqi kutubxonasiz (offline).
 * Admin kiritgan matn ishonchli hisoblanadi, lekin baribir HTML teglarni
 * ekranlaymiz (XSS'ni kamaytirish) va faqat cheklangan formatlashni tiklaymiz.
 * Qo'llab-quvvatlanadi: sarlavha (#), **qalin**, *kursiv*, `kod`, ro'yxat (- / 1.),
 * havola [matn](url) va paragraflar.
 */

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inline(text: string): string {
  let s = escapeHtml(text);
  // kod
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  // qalin
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // kursiv
  s = s.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
  // havola (faqat nisbiy yoki lokal — tashqi http(s) ham render bo'ladi, lekin offline muhitda ochilmaydi)
  s = s.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    (_m, label: string, href: string) =>
      `<a href="${escapeHtml(href)}" rel="noopener noreferrer">${label}</a>`,
  );
  return s;
}

export function renderMarkdown(src: string): string {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let listType: 'ul' | 'ol' | null = null;
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length) {
      // Bitta yangi qator = <br> (dialog replikalari alohida qatorda turishi uchun)
      out.push(`<p>${paragraph.map(inline).join('<br>')}</p>`);
      paragraph = [];
    }
  };
  const closeList = () => {
    if (listType) {
      out.push(`</${listType}>`);
      listType = null;
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flushParagraph();
      closeList();
      continue;
    }
    const heading = /^(#{1,4})\s+(.*)$/.exec(line);
    if (heading) {
      flushParagraph();
      closeList();
      const level = heading[1]!.length;
      out.push(`<h${level}>${inline(heading[2]!)}</h${level}>`);
      continue;
    }
    const ol = /^\d+\.\s+(.*)$/.exec(line);
    const ul = /^[-*]\s+(.*)$/.exec(line);
    if (ol || ul) {
      flushParagraph();
      const wanted: 'ul' | 'ol' = ol ? 'ol' : 'ul';
      if (listType !== wanted) {
        closeList();
        out.push(`<${wanted}>`);
        listType = wanted;
      }
      out.push(`<li>${inline((ol ?? ul)![1]!)}</li>`);
      continue;
    }
    closeList();
    paragraph.push(line.trim());
  }
  flushParagraph();
  closeList();
  return out.join('\n');
}
