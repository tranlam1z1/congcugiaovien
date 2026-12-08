/** Markdown tối giản cho trang tĩnh: tiêu đề ##/###, danh sách "- ", **đậm**, [chữ](liên kết). */
// Dựng thẳng thành phần tử React nên không chèn được HTML.
const INLINE = /(\*\*[^*]+\*\*|\[[^\]]+\]\((?:https:\/\/|mailto:|\/(?![\/\\]))[^)\s]*\))/;

const inline = (text: string) =>
  text.split(INLINE).map((part, i) => {
    if (i % 2 === 0) return part;
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    const split = part.indexOf('](');
    return (
      <a key={i} className="underline" href={part.slice(split + 2, -1)}>
        {part.slice(1, split)}
      </a>
    );
  });

export function Markdown({ text }: { text: string }) {
  return (
    <>
      {text
        .replace(/\r/g, '')
        .split(/\n{2,}|\n(?=#)|(?<=^#.*)\n/m)
        .filter((block) => block.trim())
        .map((block, i) => {
          if (block.startsWith('### ')) {
            return <h3 key={i} className="font-semibold">{inline(block.slice(4))}</h3>;
          }
          if (block.startsWith('## ')) {
            return <h2 key={i} className="heading-2">{inline(block.slice(3))}</h2>;
          }
          const lines = block.split('\n');
          if (lines.every((line) => line.startsWith('- '))) {
            return (
              <ul key={i} className="list-disc pl-6">
                {lines.map((line, j) => (
                  <li key={j}>{inline(line.slice(2))}</li>
                ))}
              </ul>
            );
          }
          return <p key={i} className="whitespace-pre-line">{inline(block)}</p>;
        })}
    </>
  );
}
