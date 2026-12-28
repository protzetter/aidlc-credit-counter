import { fmtHours } from './model.js';

/**
 * The "How the hours are worked out" block. The HTML is made by the command with every name escaped.
 * It opens with a labelled note on COCOMO, which is an independent benchmark and not part of the saved hours.
 */
export default function Explanation({ html, open, onToggle, cocomo }) {
  if (!html) return null;
  return (
    <details id="explanation" className="explain" data-testid="explanation" open={open} onToggle={(e) => onToggle(e.currentTarget.open)}>
      <summary data-testid="explanation-toggle">How the hours are worked out</summary>
      <div className="explain__body">
        <p className="explain__note" data-testid="benchmark-note">
          <strong>COCOMO is an independent benchmark.</strong> COCOMO II estimates effort from the lines of code written.
          {typeof cocomo === 'number' ? ` For all intents together it gives about ${fmtHours(cocomo)} hours.` : ''} It does not feed into the estimated hours saved; it is a second opinion to compare against.
        </p>
        <div dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </details>
  );
}
