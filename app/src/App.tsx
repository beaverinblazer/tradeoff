import type { JSX } from 'preact';
import type { Route } from './routes';
import { routeFromHash } from './routes';

function Today() {
  return (
    <>
      <h1>Today</h1>
      <p class="empty">Your decisions for today will appear here.</p>
    </>
  );
}

const screens: Record<Route, () => JSX.Element> = { today: Today };

/** The shell: the name, and the screen the hash names. Only Today exists so far. */
export function App() {
  const Screen = screens[routeFromHash(location.hash)];
  return (
    <div class="shell">
      <header class="masthead">
        <a class="name" href="#/today">
          Tradeoff
        </a>
      </header>
      <main class="screen">
        <Screen />
      </main>
    </div>
  );
}
