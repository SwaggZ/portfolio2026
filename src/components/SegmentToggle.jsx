import "./../styles/toggle.css";

/** Two tabs, plus an optional third button that opens another page. */
export default function SegmentToggle({
  leftLabel,
  rightLabel,
  linkLabel,
  onLink,
  value,
  onChange,
}) {
  const isRight = value === "right";

  return (
    <div
      className="segWrap"
      role="tablist"
      aria-label="Section toggle"
      style={{ ["--seg-x"]: isRight ? "1" : "0" }}
    >
      <div className="segIndicator" aria-hidden="true" />

      <button
        type="button"
        className={`segBtn ${value === "left" ? "selected" : ""}`}
        onClick={() => onChange("left")}
        role="tab"
        aria-selected={value === "left"}
      >
        {leftLabel}
      </button>

      <button
        type="button"
        className={`segBtn ${value === "right" ? "selected" : ""}`}
        onClick={() => onChange("right")}
        role="tab"
        aria-selected={value === "right"}
      >
        {rightLabel}
      </button>

      {linkLabel && (
        <button type="button" className="segBtn" onClick={onLink}>
          {linkLabel}
        </button>
      )}
    </div>
  );
}
