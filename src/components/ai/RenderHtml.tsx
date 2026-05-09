/**
 * RenderHtml — lightweight HTML-to-RN renderer for AI assistant responses & system notifications.
 *
 * Block tags: h1-h6, p, div, ul, ol, li, blockquote
 * Inline tags: strong, b, em, i, u, s, del, a (href), span (style color), font (color attr)
 * Nested inline tags handled correctly via a stack-based tokenizer.
 */

import React from 'react';
import { Linking, Text, TextStyle, View } from 'react-native';
import { Semantic } from '@/constants';

interface Props {
  html: string;
  textColor: string;
}

function decodeEntities(str: string): string {
  return str
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/** Extract color from style="...color:..." — handles hex, rgb(), rgba(), named colors. */
function parseStyleColor(attrs: string): string | null {
  const m = /color\s*:\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|[a-z]+)/i.exec(attrs);
  return m?.[1]?.trim() ?? null;
}

interface InlineFrame {
  bold?: true;
  italic?: true;
  underline?: true;
  strikethrough?: true;
  color?: string;
  href?: string;
}

/**
 * Stack-based inline HTML renderer.
 * Handles arbitrary nesting: <span style="color:red"><u><strong>text</strong></u></span>
 * → red + underline + bold "text" (all three applied simultaneously).
 */
export function renderInline(
  html: string,
  baseColor: string,
  baseFontSize = 14.5,
  baseFrame: InlineFrame = {},
): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const stack: InlineFrame[] = [baseFrame];
  const tagRe = /<(\/?)(\w+)(\s[^>]*)?>/g;
  let cursor = 0;
  let nodeIdx = 0;

  const computeStyle = (): { style: TextStyle; href: string | null } => {
    let bold = false;
    let italic = false;
    let underline = false;
    let strikethrough = false;
    let color = baseColor;
    let href: string | null = null;

    for (const frame of stack) {
      if (frame.bold) bold = true;
      if (frame.italic) italic = true;
      if (frame.underline) underline = true;
      if (frame.strikethrough) strikethrough = true;
      if (frame.color != null) color = frame.color;
      if (frame.href != null) href = frame.href;
    }

    if (href) {
      color = '#06b6d4';
      underline = true;
    }

    const style: TextStyle = { fontSize: baseFontSize, color };
    if (bold) style.fontWeight = '700';
    if (italic) style.fontStyle = 'italic';

    const decorations: string[] = [];
    if (underline) decorations.push('underline');
    if (strikethrough) decorations.push('line-through');
    if (decorations.length > 0) {
      style.textDecorationLine = decorations.join(' ') as TextStyle['textDecorationLine'];
    }

    return { style, href };
  };

  const pushText = (raw: string) => {
    const text = decodeEntities(raw);
    if (!text) return;
    const { style, href } = computeStyle();
    parts.push(
      <Text
        key={nodeIdx++}
        style={style}
        onPress={href ? () => void Linking.openURL(href!) : undefined}
      >
        {text}
      </Text>,
    );
  };

  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(html)) !== null) {
    if (m.index > cursor) pushText(html.slice(cursor, m.index));
    cursor = m.index + m[0].length;

    const isClose = m[1] === '/';
    const tag = m[2].toLowerCase();
    const attrs = m[3] ?? '';

    if (isClose) {
      if (stack.length > 1) stack.pop();
    } else {
      if (tag === 'br') continue;
      const frame: InlineFrame = {};
      if (tag === 'strong' || tag === 'b') frame.bold = true;
      if (tag === 'em' || tag === 'i') frame.italic = true;
      if (tag === 'u') frame.underline = true;
      if (tag === 's' || tag === 'del') frame.strikethrough = true;
      if (tag === 'a') {
        const hrefM = /href=["']([^"']+)["']/i.exec(attrs);
        frame.href = hrefM?.[1] || null;
      }
      if (tag === 'span') {
        const c = parseStyleColor(attrs);
        if (c) frame.color = c;
      }
      if (tag === 'font') {
        const c = /color=["']([^"']+)["']/i.exec(attrs);
        if (c?.[1]) frame.color = c[1].trim();
      }
      stack.push(frame);
    }
  }

  if (cursor < html.length) pushText(html.slice(cursor));
  return parts;
}

export const RenderHtml: React.FC<Props> = ({ html, textColor }) => {
  const blocks = React.useMemo(() => {
    const src = html.replace(/\r\n/g, '\n').replace(/<\/?\s*br\s*\/?>/gi, '\n');

    const result: Array<{ type: string; content: string }> = [];
    const blockRe = /<(h[1-6]|p|ul|ol|li|div|blockquote)(\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = blockRe.exec(src)) !== null) {
      // Preserve inline HTML in the "before" fragment so renderInline can process it
      const before = src.slice(lastIndex, match.index).trim();
      if (before) result.push({ type: 'p', content: before });

      result.push({ type: match[1].toLowerCase(), content: match[3] });
      lastIndex = match.index + match[0].length;
    }

    // Preserve inline HTML in the "after" fragment
    const after = src.slice(lastIndex).trim();
    if (after) result.push({ type: 'p', content: after });

    if (result.length === 0) {
      // No block tags found — treat entire source as a paragraph (inline tags intact)
      result.push({ type: 'p', content: src });
    }

    return result;
  }, [html]);

  return (
    <View style={{ gap: 4 }}>
      {blocks.map((block, idx) => {
        const tag = block.type;
        const inner = block.content.trim();

        if (tag === 'h1') {
          return (
            <Text key={idx} style={{ fontSize: 18, lineHeight: 26, marginTop: idx > 0 ? 10 : 0 }}>
              {renderInline(inner, textColor, 18, { bold: true })}
            </Text>
          );
        }
        if (tag === 'h2') {
          return (
            <Text key={idx} style={{ fontSize: 16, lineHeight: 24, marginTop: idx > 0 ? 8 : 0 }}>
              {renderInline(inner, textColor, 16, { bold: true })}
            </Text>
          );
        }
        if (tag === 'h3') {
          return (
            <Text key={idx} style={{ fontSize: 15, lineHeight: 22, marginTop: idx > 0 ? 6 : 0 }}>
              {renderInline(inner, textColor, 15, { bold: true })}
            </Text>
          );
        }
        if (tag === 'h4' || tag === 'h5' || tag === 'h6') {
          return (
            <Text key={idx} style={{ fontSize: 14, lineHeight: 20, marginTop: idx > 0 ? 4 : 0 }}>
              {renderInline(inner, textColor, 14, { bold: true })}
            </Text>
          );
        }
        if (tag === 'blockquote') {
          return (
            <View
              key={idx}
              style={{ borderLeftWidth: 3, borderLeftColor: '#06b6d4', paddingLeft: 12, marginTop: 4, opacity: 0.85 }}
            >
              <Text style={{ fontSize: 14.5, lineHeight: 22 }}>
                {renderInline(inner, textColor, 14.5, { italic: true })}
              </Text>
            </View>
          );
        }
        if (tag === 'li') {
          return (
            <View key={idx} style={{ flexDirection: 'row', marginTop: 2 }}>
              <Text style={{ color: Semantic.dangerMid, fontSize: 14.5, marginRight: 6, lineHeight: 22 }}>
                {'•'}
              </Text>
              <Text style={{ color: textColor, fontSize: 14.5, lineHeight: 22, flex: 1 }}>
                {renderInline(inner, textColor)}
              </Text>
            </View>
          );
        }
        if (tag === 'ul' || tag === 'ol') {
          const liRe = /<li(\s[^>]*)?>([\s\S]*?)<\/li>/gi;
          const items: React.ReactNode[] = [];
          let liMatch: RegExpExecArray | null;
          let liIdx = 0;
          while ((liMatch = liRe.exec(inner)) !== null) {
            const liContent = liMatch[2].trim();
            items.push(
              <View key={liIdx} style={{ flexDirection: 'row', marginTop: 2 }}>
                <Text style={{ color: Semantic.dangerMid, fontSize: 14.5, marginRight: 6, lineHeight: 22 }}>
                  {tag === 'ol' ? `${liIdx + 1}.` : '•'}
                </Text>
                <Text style={{ color: textColor, fontSize: 14.5, lineHeight: 22, flex: 1 }}>
                  {renderInline(liContent, textColor)}
                </Text>
              </View>,
            );
            liIdx++;
          }
          return <View key={idx} style={{ marginTop: 4, gap: 2 }}>{items}</View>;
        }
        if (!inner) return null;
        return (
          <Text key={idx} style={{ fontSize: 14.5, lineHeight: 22 }}>
            {renderInline(inner, textColor)}
          </Text>
        );
      })}
    </View>
  );
};
