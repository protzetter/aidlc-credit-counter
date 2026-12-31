import { useCallback, useEffect, useRef, useState } from 'react';
import Header from './Header.jsx';
import IntentList from './IntentList.jsx';
import IntentDetail from './IntentDetail.jsx';
import Explanation from './Explanation.jsx';
import { DEFAULT_CONTROLS, resolveRoute, routeHash } from './model.js';

export const DISCLAIMER =
  'This is ongoing research and part of a personal project. It is not an official Kiro or AI-DLC product. Figures are estimates and may be wrong.';

const DARK_QUERY = '(prefers-color-scheme: dark)';

/** The colour theme: the system setting until the person presses the toggle. Kept in memory only. */
function useTheme() {
  const [override, setOverride] = useState(null);
  const [system, setSystem] = useState(() => (typeof window !== 'undefined' && window.matchMedia?.(DARK_QUERY).matches ? 'dark' : 'light'));
  useEffect(() => {
    const mq = window.matchMedia?.(DARK_QUERY);
    if (!mq) return undefined;
    const on = (e) => setSystem(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    if (override) root.dataset.theme = override;
    else delete root.dataset.theme;
  }, [override]);
  const theme = override ?? system;
  return { theme, toggle: () => setOverride(theme === 'dark' ? 'light' : 'dark') };
}

const readHash = () => (typeof window === 'undefined' ? '' : window.location.hash);

export default function App({ data }) {
  const [hash, setHash] = useState(readHash);
  const [controls, setControls] = useState(DEFAULT_CONTROLS);
  const [explainOpen, setExplainOpen] = useState(false);
  const [announce, setAnnounce] = useState('');
  const { theme, toggle } = useTheme();
  const intents = data && Array.isArray(data.intents) ? data.intents : [];
  const route = resolveRoute(hash, intents);
  const scrollAt = useRef(null); // scroll position of the overview when a detail was opened
  const pushed = useRef(false); // the detail was opened from this page, so Back is one step in history
  const lastIntent = useRef(null);
  const lastView = useRef(route.view);

  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const open = useCallback((slug) => {
    scrollAt.current = window.scrollY;
    pushed.current = true;
    window.location.hash = routeHash(slug);
  }, []);

  const back = useCallback(() => {
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      setHash('');
    }
  }, []);

  // Back to the overview: restore the scroll position and put focus on the card that was open.
  useEffect(() => {
    if (route.view === 'detail') lastIntent.current = route.intent;
    if (lastView.current === 'detail' && route.view === 'overview') {
      const button = [...document.querySelectorAll('[data-testid^="open-"]')].find((el) => el.dataset.testid === `open-${lastIntent.current}`);
      if (scrollAt.current !== null) window.scrollTo(0, scrollAt.current);
      button?.focus({ preventScroll: scrollAt.current !== null });
    }
    lastView.current = route.view;
  }, [route.view, route.intent]);

  // Esc leaves the detail view.
  useEffect(() => {
    if (route.view !== 'detail') return undefined;
    const on = (e) => {
      if (e.key === 'Escape' && !e.defaultPrevented) back();
    };
    document.addEventListener('keydown', on);
    return () => document.removeEventListener('keydown', on);
  }, [route.view, back]);

  // The explain link opens the block, brings it into view, moves focus to its heading and says so.
  const showExplanation = () => {
    setExplainOpen(true);
    const text = 'The explanation of how the hours are worked out is open.';
    setAnnounce((prev) => (prev === text ? `${text}\u00a0` : text)); // a changed text is announced again
    requestAnimationFrame(() => {
      const box = document.getElementById('explanation');
      box?.scrollIntoView({ block: 'start' });
      box?.querySelector('summary')?.focus({ preventScroll: true });
    });
  };

  if (!data || !Array.isArray(data.intents)) {
    return (
      <main className="shell">
        <p role="alert" data-testid="data-error" className="alert">
          The page data could not be read. Run the dashboard command again.
        </p>
      </main>
    );
  }
  const current = route.view === 'detail' ? intents.find((i) => i.intent === route.intent) : null;
  const notice = route.notFound ? `No intent named \u201c${route.notFound}\u201d in this report. Showing all intents.` : null;
  const hasExplanation = Boolean(data.explanationHtml);
  return (
    <div className="shell">
      <Header data={data} theme={theme} onToggleTheme={toggle} />
      <main id="main">
        {current ? (
          <IntentDetail intent={current} onBack={back} onExplain={showExplanation} canExplain={hasExplanation} tools={data.tools} />
        ) : (
          <IntentList intents={intents} onOpen={open} controls={controls} onControls={setControls} notice={notice} tools={data.tools} />
        )}
        <Explanation html={data.explanationHtml} open={explainOpen} onToggle={setExplainOpen} cocomo={data.totals?.cocomo} />
      </main>
      <p className="sr-only" role="status" aria-live="polite" data-testid="live-status">
        {announce}
      </p>
      <footer className="footer">
        <p data-testid="disclaimer">{DISCLAIMER}</p>
        <p className="muted">
          {data.tool.name} {data.tool.version}
        </p>
      </footer>
    </div>
  );
}
