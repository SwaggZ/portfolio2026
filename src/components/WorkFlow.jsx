import "../styles/work.css";

export default function WorkFlow({ steps }) {
  return (
    <ol className="workFlow">
      {steps.map((step) => (
        <li key={step.title}>
          <strong>{step.title}</strong>
          <span>{step.text}</span>
        </li>
      ))}
    </ol>
  );
}
