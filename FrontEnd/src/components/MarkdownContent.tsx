import type { ReactNode } from 'react';

function safeHref(value: string) {
  const href = value.trim();
  if (/^https?:\/\//i.test(href) || /^mailto:/i.test(href)) return href;
  if (href.startsWith('/') && !href.startsWith('//')) return href;
  return undefined;
}

function inlineMarkdown(value: string): ReactNode[] {
  const pattern = /(!\[[^\]]*\]\((?:https?:\/\/|\/)[^)]+\)|\*\*[^*]+\*\*|~~[^~]+~~|`[^`]+`|\*[^*]+\*|\[[^\]]+\]\((?:https?:\/\/|mailto:|\/)[^)]+\))/g;
  const output: ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(value)) !== null) {
    if (match.index > cursor) output.push(value.slice(cursor, match.index));
    const token = match[0];
    if (token.startsWith('![')) {
      const imageParts = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(token);
      const src = imageParts ? safeHref(imageParts[2]) : undefined;
      output.push(src ? <img key={match.index} src={src} alt={imageParts?.[1] ?? ''} loading="lazy" decoding="async" /> : token);
    }
    else if (token.startsWith('**')) output.push(<strong key={match.index}>{token.slice(2, -2)}</strong>);
    else if (token.startsWith('~~')) output.push(<del key={match.index}>{token.slice(2, -2)}</del>);
    else if (token.startsWith('`')) output.push(<code key={match.index}>{token.slice(1, -1)}</code>);
    else if (token.startsWith('*')) output.push(<em key={match.index}>{token.slice(1, -1)}</em>);
    else {
      const parts = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      const href = parts ? safeHref(parts[2]) : undefined;
      if (parts && href) {
        const external = /^https?:\/\//i.test(href);
        output.push(<a key={match.index} href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{parts[1]}</a>);
      } else output.push(token);
    }
    cursor = match.index + token.length;
  }
  if (cursor < value.length) output.push(value.slice(cursor));
  return output;
}

function cells(line: string) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
}

function isTableDivider(line: string) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

export function MarkdownContent({ content }: { content: string }) {
  const lines = content.replace(/\r/g, '').split('\n');
  const blocks: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) { index += 1; continue; }

    if (line.trim().startsWith('```')) {
      const language = line.trim().slice(3).trim();
      index += 1;
      const code: string[] = [];
      while (index < lines.length && !lines[index].trim().startsWith('```')) {
        code.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push(<pre className="markdown-code" key={blocks.length} data-language={language || undefined}><code>{code.join('\n')}</code></pre>);
      continue;
    }

    if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      blocks.push(<hr key={blocks.length} />);
      index += 1;
      continue;
    }

    const heading = /^(#{1,4})\s+(.+)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      const children = inlineMarkdown(heading[2]);
      if (level <= 2) blocks.push(<h2 key={blocks.length}>{children}</h2>);
      else if (level === 3) blocks.push(<h3 key={blocks.length}>{children}</h3>);
      else blocks.push(<h4 key={blocks.length}>{children}</h4>);
      index += 1;
      continue;
    }

    if (line.includes('|') && index + 1 < lines.length && isTableDivider(lines[index + 1])) {
      const headers = cells(line);
      index += 2;
      const rows: string[][] = [];
      while (index < lines.length && lines[index].includes('|') && lines[index].trim()) {
        rows.push(cells(lines[index]));
        index += 1;
      }
      blocks.push(
        <div className="table-wrap markdown-table" key={blocks.length}>
          <table>
            <thead><tr>{headers.map((cell, cellIndex) => <th key={cellIndex}>{inlineMarkdown(cell)}</th>)}</tr></thead>
            <tbody>{rows.map((row, rowIndex) => <tr key={rowIndex}>{headers.map((_, cellIndex) => <td key={cellIndex}>{inlineMarkdown(row[cellIndex] ?? '')}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quote: string[] = [];
      while (index < lines.length && /^\s*>/.test(lines[index])) {
        quote.push(lines[index].replace(/^\s*>\s?/, ''));
        index += 1;
      }
      blocks.push(<blockquote key={blocks.length}>{quote.map((item, i) => <p key={i}>{inlineMarkdown(item)}</p>)}</blockquote>);
      continue;
    }

    const listMatch = /^\s*(?:[-*+]\s+|\d+[.)]\s+)/.exec(line);
    if (listMatch) {
      const ordered = /^\s*\d/.test(line);
      const items: string[] = [];
      const matcher = ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*+]\s+/;
      while (index < lines.length && matcher.test(lines[index])) {
        items.push(lines[index].replace(matcher, ''));
        index += 1;
      }
      const ListTag = ordered ? 'ol' : 'ul';
      blocks.push(<ListTag key={blocks.length}>{items.map((item, i) => <li key={i}>{inlineMarkdown(item)}</li>)}</ListTag>);
      continue;
    }

    const paragraph = [line.trim()];
    index += 1;
    while (index < lines.length && lines[index].trim() &&
      !/^(#{1,4})\s+/.test(lines[index]) &&
      !lines[index].trim().startsWith('```') &&
      !/^\s*>/.test(lines[index]) &&
      !/^\s*(?:[-*+]\s+|\d+[.)]\s+)/.test(lines[index])) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    blocks.push(<p key={blocks.length}>{inlineMarkdown(paragraph.join(' '))}</p>);
  }

  return <div className="markdown-body">{blocks}</div>;
}
