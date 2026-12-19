import { useState } from 'react';
import IntentCard from './IntentCard.jsx';
import { filterIntents, sortIntents } from './model.js';

const SORTS = [
  ['name', 'Name'],
  ['progress', 'Progress'],
  ['credits', 'Credits'],
  ['saved', 'Hours saved'],
];

export default function IntentList({ intents, onOpen }) {
  const [query, setQuery] = useState('');
  const [key, setKey] = useState('name');
  const [dir, setDir] = useState('asc');
  const shown = sortIntents(filterIntents(intents, query), key, dir);
  const word = dir === 'asc' ? 'ascending' : 'descending';
  return (
    <section aria-labelledby="intents-title" className="intents">
      <div className="intents__head">
        <h2 id="intents-title">Intents</h2>
        <p className="muted" data-testid="intent-count" aria-live="polite">
          {shown.length === intents.length ? `${intents.length} intents` : `${shown.length} of ${intents.length} intents`}
        </p>
      </div>
      <div className="toolbar" role="group" aria-label="Find and order the intents">
        <label className="field field--grow">
          <span>Find an intent</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, scope or level" data-testid="filter-input" autoComplete="off" />
        </label>
        <label className="field">
          <span>Order by</span>
          <select value={key} onChange={(e) => setKey(e.target.value)} data-testid="sort-select">
            {SORTS.map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn" onClick={() => setDir(dir === 'asc' ? 'desc' : 'asc')} aria-label={`Order is ${word}. Switch the direction.`} data-testid="sort-direction">
          <span aria-hidden="true" className={`arrow arrow--${dir}`} />
          {dir === 'asc' ? 'Ascending' : 'Descending'}
        </button>
      </div>
      {shown.length === 0 ? (
        <p className="empty" data-testid="empty">
          {intents.length === 0 ? 'No intents in this report.' : 'No intent matches. Clear the search to see all intents.'}
        </p>
      ) : (
        <ul className="grid">
          {shown.map((i) => (
            <li key={i.intent}>
              <IntentCard intent={i} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
