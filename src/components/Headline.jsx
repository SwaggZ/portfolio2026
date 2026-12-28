/** When the headline doesn't fit on one line, it breaks after the first "|" instead of mid-phrase. */
export default function Headline({ text }) {
  const [first, ...rest] = text.split(" | ");
  const parts = rest.length ? [first, rest.join(" | ")] : [first];

  return parts.map((part, i) => (
    <span key={part}>
      <span style={{ display: "inline-block" }}>
        {i < parts.length - 1 ? `${part} |` : part}
      </span>{" "}
    </span>
  ));
}
