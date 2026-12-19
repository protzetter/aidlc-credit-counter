/** The "How the hours are worked out" block. The HTML is made by the command with every name escaped. */
export default function Explanation({ html, open, onToggle }) {
  if (!html) return null;
  return (
    <details id="explanation" className="explain" data-testid="explanation" open={open} onToggle={(e) => onToggle(e.currentTarget.open)}>
      <summary data-testid="explanation-toggle">How the hours are worked out</summary>
      <div className="explain__body" dangerouslySetInnerHTML={{ __html: html }} />
    </details>
  );
}
