// What a learner reads first: only until their first episode is done.
export function Welcome({ episodes }: { episodes: number }) {
  return (
    <section class="welcome">
      <h2>Welcome to Tradeoff</h2>
      <p>
        Here you learn to judge system designs: when to choose one over another, and what that
        choice costs. The course follows a growing company, in {episodes} short episodes. A day
        takes 15 to 20 minutes, and the first ones are shorter. If you learn on most days, the whole
        course takes about eight to ten months, or a year if many answers go wrong. What you do is
        saved on this device only, with no account.
      </p>
      <p>
        Coming from another device? <a href="#/backup">Import your progress</a>.
      </p>
    </section>
  );
}
