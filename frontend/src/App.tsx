import { useCallback, useEffect, useState } from 'react';
import { ConceptDrawer } from './components/ConceptDrawer';
import { Pebble } from './components/Pebble';
import { Landing } from './pages/Landing';
import { Practice } from './pages/Practice';
import { Topics } from './pages/Topics';
import { api } from './lib/api';
import { useRoute } from './lib/router';
import { applyTheme, getInitialTheme, type Theme } from './lib/theme';
import type { ConceptCard, Exercise } from './types';

export default function App() {
  const { route, navigate } = useRoute();
  const [theme, setTheme] = useState<Theme>(() => getInitialTheme());
  const [card, setCard] = useState<ConceptCard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [ruleNonce, setRuleNonce] = useState(0);
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const loadCard = useCallback(async () => {
    try {
      const data = await api.card();
      setCard(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the concept card.');
    }
  }, []);

  useEffect(() => {
    void loadCard();
  }, [loadCard]);

  const toggleTheme = () => setTheme((current) => (current === 'dark' ? 'light' : 'dark'));

  if ((route === '/practice' || route === '/topics') && !card) {
    return (
      <div className="grid min-h-dvh place-items-center bg-paper px-6 paper-grain">
        <div className="max-w-sm text-center">
          <Pebble className="mx-auto h-14 w-14" />
          <p className="mt-3 font-serif text-[28px] text-aubergine">Halfstep</p>

          {error ? (
            <>
              <p className="mt-2 text-[13px] leading-relaxed text-ink">{error}</p>
              <button
                type="button"
                onClick={() => void loadCard()}
                className="btn-solid mt-4 rounded-md px-4 py-2.5 text-[13px] font-medium"
              >
                Try again
              </button>
            </>
          ) : (
            <p className="mt-2 text-[13px] text-ink">Preparing the workspace…</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {route === '/practice' && card ? (
        <Practice
          card={card}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenConcept={() => setDrawerOpen(true)}
          onOpenConceptRule={() => {
            setRuleNonce((current) => current + 1);
            setDrawerOpen(true);
          }}
          onExerciseChange={setActiveExercise}
          navigate={navigate}
        />
      ) : route === '/topics' && card ? (
        <Topics
          card={card}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenConcept={() => setDrawerOpen(true)}
          navigate={navigate}
        />
      ) : (
        <Landing
          navigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenConcept={() => setDrawerOpen(true)}
        />
      )}

      <ConceptDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        card={card}
        practice={route === '/practice' ? activeExercise : null}
        highlightRule={ruleNonce}
      />
    </>
  );
}
