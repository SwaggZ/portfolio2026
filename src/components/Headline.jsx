/** The part before the first "|" gets its own line, and the rest goes below it. */
export default function Headline({ text }) {
  const [first, ...rest] = text.split(" | ");

  return (
    <>
      <span style={{ display: "block" }}>{first}</span>
      {rest.length > 0 && (
        <span style={{ display: "block" }}>{rest.join(" | ")}</span>
      )}
    </>
  );
}
