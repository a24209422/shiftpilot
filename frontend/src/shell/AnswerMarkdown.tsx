import { Fragment, type ReactNode } from "react";

// 模型回答常用的 Markdown 只有段落、條列、編號、粗體與行內程式碼，自己組 React 元素就夠，
// 不用 innerHTML，回答裡就算有 HTML 標籤也只會當文字顯示
type Block =
  | { kind: "paragraph"; lines: string[] }
  | { kind: "list"; ordered: boolean; items: string[] };

const bulletPattern = /^\s*[-*•]\s+(.*)$/;
const numberPattern = /^\s*\d+[.)]\s+(.*)$/;
const headingPattern = /^\s*#{1,6}\s+(.*)$/;

function toBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trimEnd();
    const last = blocks[blocks.length - 1];
    if (line.trim() === "") {
      // 空行只用來分段，連續空行不產生空段落
      if (last) blocks.push({ kind: "paragraph", lines: [] });
      continue;
    }
    const bullet = bulletPattern.exec(line);
    const numbered = bullet ? null : numberPattern.exec(line);
    if (bullet || numbered) {
      const ordered = numbered !== null;
      const item = (bullet ?? numbered)![1];
      if (last?.kind === "list" && last.ordered === ordered) last.items.push(item);
      else blocks.push({ kind: "list", ordered, items: [item] });
      continue;
    }
    // 聊天泡泡太窄，標題用粗體段落表示就好
    const heading = headingPattern.exec(line);
    if (heading) {
      blocks.push({ kind: "paragraph", lines: [`**${heading[1]}**`] }, { kind: "paragraph", lines: [] });
      continue;
    }
    if (last?.kind === "paragraph") last.lines.push(line.trim());
    else blocks.push({ kind: "paragraph", lines: [line.trim()] });
  }
  return blocks.filter((block) => block.kind === "list" || block.lines.length > 0);
}

function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+?\*\*|`[^`]+`)/).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) return <code key={index}>{part.slice(1, -1)}</code>;
    return <Fragment key={index}>{part}</Fragment>;
  });
}

export function AnswerMarkdown({ text }: { text: string }) {
  return (
    <div className="qaAnswer">
      {toBlocks(text).map((block, index) => {
        if (block.kind === "list") {
          const items = block.items.map((item, itemIndex) => <li key={itemIndex}>{renderInline(item)}</li>);
          return block.ordered ? <ol key={index}>{items}</ol> : <ul key={index}>{items}</ul>;
        }
        return (
          <p key={index}>
            {block.lines.map((line, lineIndex) => (
              <Fragment key={lineIndex}>{lineIndex > 0 && <br />}{renderInline(line)}</Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
