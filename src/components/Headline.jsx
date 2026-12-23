/** When the headline doesn't fit on one line, it breaks after a "|" instead of mid-phrase. */
export default function Headline({ text }) {
  const parts = text.split(" | ");

  return parts.map((part, i) => (
    <span key={part}>
      <span style={{ display: "inline-block" }}>
        {i < parts.length - 1 ? `${part} |` : part}
      </span>{" "}
    </span>
  ));
}
