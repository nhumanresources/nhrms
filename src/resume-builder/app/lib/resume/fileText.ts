// Read text out of an uploaded resume, entirely in the browser.

export const ACCEPTED_TYPES = '.pdf,.docx,.txt,.md,.json,.tex';
export const MAX_FILE_BYTES = 8 * 1024 * 1024;

export async function extractText(file: File): Promise<{ text: string; kind: 'pdf' | 'docx' | 'text' | 'json' }> {
  if (file.size > MAX_FILE_BYTES) throw new Error('That file is larger than 8 MB.');
  const name = file.name.toLowerCase();

  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    return { text: await pdfText(file), kind: 'pdf' };
  }
  if (name.endsWith('.docx')) {
    const mammoth = await import('mammoth');
    const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return { text: value, kind: 'docx' };
  }
  if (name.endsWith('.doc')) {
    throw new Error('Old .doc files cannot be read. Save it as .docx or PDF and try again.');
  }
  const text = await file.text();
  if (name.endsWith('.json')) return { text, kind: 'json' };
  if (name.endsWith('.tex')) return { text: latexToText(text), kind: 'text' };
  return { text, kind: 'text' };
}

async function pdfText(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pages: string[] = [];
  for (let p = 1; p <= Math.min(doc.numPages, 10); p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    // Group text runs into lines by their vertical position.
    const rows = new Map<number, { x: number; s: string }[]>();
    for (const item of content.items as { str: string; transform: number[] }[]) {
      if (!('str' in item) || !item.str) continue;
      const y = Math.round(item.transform[5] / 2) * 2;
      const x = item.transform[4];
      const key = Array.from(rows.keys()).find((k) => Math.abs(k - y) <= 2) ?? y;
      if (!rows.has(key)) rows.set(key, []);
      rows.get(key)!.push({ x, s: item.str });
    }
    const ys = Array.from(rows.keys()).sort((a, b) => b - a);
    let prevY: number | null = null;
    const lines: string[] = [];
    for (const y of ys) {
      if (prevY !== null && prevY - y > 22) lines.push('');
      const parts = rows.get(y)!.sort((a, b) => a.x - b.x);
      lines.push(parts.map((p) => p.s).join(' ').replace(/\s+/g, ' ').trim());
      prevY = y;
    }
    pages.push(lines.join('\n'));
  }
  const text = pages.join('\n\n').trim();
  if (text.length < 30) {
    throw new Error('This PDF has no readable text. It may be a scanned image; try a Word file or paste the text instead.');
  }
  return text;
}

/** Very small LaTeX-to-text so .tex resumes can be read by the parser. */
export function latexToText(tex: string): string {
  return tex
    .replace(/%.*$/gm, '')
    .replace(/\\(section|subsection)\*?\{([^}]*)\}/g, '\n$2\n')
    .replace(/\\item\s*/g, '\n• ')
    .replace(/\\(textbf|textit|emph|underline|href\{[^}]*\})\{([^}]*)\}/g, '$2')
    .replace(/\\\\/g, '\n')
    .replace(/\\(begin|end)\{[^}]*\}(\[[^\]]*\])?/g, '')
    .replace(/\\[a-zA-Z]+\*?(\[[^\]]*\])?(\{[^}]*\})?/g, '')
    .replace(/[{}]/g, '')
    .replace(/\\([&%$#_])/g, '$1')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .trim();
}
