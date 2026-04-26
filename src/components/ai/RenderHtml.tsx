/**
 * RenderHtml — lightweight HTML-to-RN renderer for AI assistant responses.
 * Handles: h2, h3, h4, p, strong, em, ul, ol, li, br. Strips unknown tags.
 */

import React from 'react';
import { View, Text } from 'react-native';
import { Semantic } from '@/constants';

interface Props {
  html: string;
  textColor: string;
}

/** Render inline formatting: <strong>, <em> inside a text block */
function renderInline(raw: string, baseColor: string, baseFontSize = 14.5): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const inlineRe = /<(strong|em|b|i)(\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
  let cursor = 0;
  let m: RegExpExecArray | null;

  while ((m = inlineRe.exec(raw)) !== null) {
    if (m.index > cursor) {
      const plain = raw.slice(cursor, m.index).replace(/<[^>]+>/g, '');
      if (plain) parts.push(<Text key={cursor} style={{ color: baseColor, fontSize: baseFontSize }}>{plain}</Text>);
    }
    const tag = m[1].toLowerCase();
    const innerText = m[3].replace(/<[^>]+>/g, '');
    parts.push(
      <Text key={m.index} style={{
        color: baseColor,
        fontSize: baseFontSize,
        fontWeight: (tag === 'strong' || tag === 'b') ? '700' : '400',
        fontStyle: (tag === 'em' || tag === 'i') ? 'italic' : 'normal',
      }}>{innerText}</Text>,
    );
    cursor = m.index + m[0].length;
  }

  const tail = raw.slice(cursor).replace(/<[^>]+>/g, '');
  if (tail) parts.push(<Text key={cursor + 1} style={{ color: baseColor, fontSize: baseFontSize }}>{tail}</Text>);

  return parts;
}

export const RenderHtml: React.FC<Props> = ({ html, textColor }) => {
  const blocks = React.useMemo(() => {
    // Normalise line breaks — handle <br>, <br/>, <br />, </br>
    const src = html.replace(/\r\n/g, '\n').replace(/<\/?\s*br\s*\/?>/gi, '\n');

    // Extract block-level elements in order
    const result: Array<{ type: string; content: string }> = [];
    const blockRe = /<(h[1-6]|p|ul|ol|li)(\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = blockRe.exec(src)) !== null) {
      const before = src.slice(lastIndex, match.index).replace(/<[^>]+>/g, '').trim();
      if (before) result.push({ type: 'p', content: before });

      result.push({ type: match[1].toLowerCase(), content: match[3] });
      lastIndex = match.index + match[0].length;
    }

    const after = src.slice(lastIndex).replace(/<[^>]+>/g, '').trim();
    if (after) result.push({ type: 'p', content: after });

    if (result.length === 0) {
      result.push({ type: 'p', content: src.replace(/<[^>]+>/g, '') });
    }

    return result;
  }, [html]);

  return (
    <View style={{ gap: 4 }}>
      {blocks.map((block, idx) => {
        const tag = block.type;
        const inner = block.content.trim();

        if (tag === 'h2') {
          return (
            <Text key={idx} style={{ color: textColor, fontSize: 16, fontWeight: '700', marginTop: idx > 0 ? 8 : 0, lineHeight: 24 }}>
              {inner.replace(/<[^>]+>/g, '')}
            </Text>
          );
        }
        if (tag === 'h3') {
          return (
            <Text key={idx} style={{ color: textColor, fontSize: 15, fontWeight: '700', marginTop: idx > 0 ? 6 : 0, lineHeight: 22 }}>
              {inner.replace(/<[^>]+>/g, '')}
            </Text>
          );
        }
        if (tag === 'h4') {
          return (
            <Text key={idx} style={{ color: textColor, fontSize: 14, fontWeight: '700', marginTop: idx > 0 ? 4 : 0, lineHeight: 20 }}>
              {inner.replace(/<[^>]+>/g, '')}
            </Text>
          );
        }
        if (tag === 'li') {
          return (
            <View key={idx} style={{ flexDirection: 'row', marginTop: 2 }}>
              <Text style={{ color: Semantic.dangerMid, fontSize: 14.5, marginRight: 6, lineHeight: 22 }}>•</Text>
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
              <View key={liIdx++} style={{ flexDirection: 'row', marginTop: 2 }}>
                <Text style={{ color: Semantic.dangerMid, fontSize: 14.5, marginRight: 6, lineHeight: 22 }}>
                  {tag === 'ol' ? `${liIdx}.` : '•'}
                </Text>
                <Text style={{ color: textColor, fontSize: 14.5, lineHeight: 22, flex: 1 }}>
                  {renderInline(liContent, textColor)}
                </Text>
              </View>,
            );
          }
          return <View key={idx} style={{ marginTop: 4, gap: 2 }}>{items}</View>;
        }
        if (!inner) return null;
        return (
          <Text key={idx} style={{ color: textColor, fontSize: 14.5, lineHeight: 22 }}>
            {renderInline(inner, textColor)}
          </Text>
        );
      })}
    </View>
  );
};
