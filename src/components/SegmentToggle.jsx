import "./../styles/toggle.css";

export default function SegmentToggle({ options, value, onChange }) {
  const index = options.findIndex((option) => option.value === value);

  return (
    <div
      className="segWrap"
      role="tablist"
      aria-label="Section toggle"
      style={{ ["--seg-x"]: index }}
    >
      <div className="segIndicator" aria-hidden="true" />

      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`segBtn ${value === option.value ? "selected" : ""}`}
          onClick={() => onChange(option.value)}
          role="tab"
          aria-selected={value === option.value}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
