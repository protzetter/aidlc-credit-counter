import { useState } from 'react';
import Header from './Header.jsx';
import IntentList from './IntentList.jsx';
import IntentDetail from './IntentDetail.jsx';
import Explanation from './Explanation.jsx';

export const DISCLAIMER =
  'This is ongoing research and part of a personal project. It is not an official Kiro or AI-DLC product. Figures are estimates and may be wrong.';

export default function App({ data }) {
  const [selected, setSelected] = useState(null);
  const [explainOpen, setExplainOpen] = useState(false);
  // The figures in the stage table link to the explanation block: open it and bring it into view.
  const showExplanation = () => {
    setExplainOpen(true);
    requestAnimationFrame(() => document.getElementById('explanation')?.scrollIntoView({ block: 'start' }));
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
  const current = selected === null ? null : data.intents.find((i) => i.intent === selected) ?? null;
  return (
    <div className="shell">
      <Header data={data} />
      <main id="main">
        {current ? (
          <IntentDetail intent={current} onBack={() => setSelected(null)} onExplain={showExplanation} />
        ) : (
          <IntentList intents={data.intents} onOpen={setSelected} />
        )}
        <Explanation html={data.explanationHtml} open={explainOpen} onToggle={setExplainOpen} />
      </main>
      <footer className="footer">
        <p data-testid="disclaimer">{DISCLAIMER}</p>
        <p className="muted">
          {data.tool.name} {data.tool.version}
        </p>
      </footer>
    </div>
  );
}
