// The coffee link: a plain link to somebody else's page. Nothing of that page is loaded here.
import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import { Icon } from '../look/Icon.tsx';
import './offer.css';

/** Where it leads; while it is empty, nothing about it is shown. */
export const CoffeeAt = createContext('');

/** Its place on Help. */
export function Coffee() {
  const address = useContext(CoffeeAt);
  if (address === '') return null;
  return (
    <section class="coffee">
      <Icon name="cup" size={32} />
      <div>
        <h2>Tradeoff is free</h2>
        <p>No ads and no account. If it helps you, you can say thanks with a coffee.</p>
      </div>
      <a class="button main" href={address} target="_blank" rel="noreferrer">
        Buy me a coffee
      </a>
    </section>
  );
}

/** One line at the end of the course. */
export function CoffeeLine() {
  const address = useContext(CoffeeAt);
  if (address === '') return null;
  return (
    <p>
      Tradeoff is free. If it helped you, you can{' '}
      <a class="in-text" href={address} target="_blank" rel="noreferrer">
        buy me a coffee
      </a>
      .
    </p>
  );
}
