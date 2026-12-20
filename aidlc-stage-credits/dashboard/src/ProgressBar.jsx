import { PROGRESS_REASON, progressLabel } from './model.js';

/** Progress of an intent: a bar with a text value, or a plain note (with the reason) when the state file is missing. */
export default function ProgressBar({ progress, name, testId }) {
  if (!progress || !progress.available) {
    return (
      <p className="progress progress--none" data-testid={testId}>
        {progressLabel(progress)}: {PROGRESS_REASON}
      </p>
    );
  }
  const text = `${progressLabel(progress)}, ${progress.percent}%`;
  return (
    <div className="progress">
      <div
        className="bar"
        role="progressbar"
        aria-label={`Progress of ${name}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.percent}
        aria-valuetext={text}
        data-testid={testId}
      >
        <span className="bar__fill" style={{ width: `${progress.percent}%` }} />
      </div>
      <p className="progress__text">
        <strong className="num">{progress.percent}%</strong>
        <span>{progressLabel(progress)}</span>
      </p>
    </div>
  );
}
