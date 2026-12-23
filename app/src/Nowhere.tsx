import { useMissing } from './title.ts';

/** For an address that nothing is at. */
export function Nowhere() {
  useMissing('No such page');
  return (
    <>
      <h1>No such page</h1>
      <p>There is nothing at this address.</p>
      <p>
        <a class="button main" href="#/today">
          Go to Today
        </a>
      </p>
    </>
  );
}
