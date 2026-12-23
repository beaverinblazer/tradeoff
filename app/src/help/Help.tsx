// Help: how the app works, the back-up and privacy, each a page of its own.
import { PageHead } from '../look/Head.tsx';
import { Row, Rows } from '../look/Rows.tsx';

export const Help = () => (
  <div class="help">
    <PageHead title="Help" />
    <Rows>
      <Row
        icon="help"
        title="How Tradeoff works"
        about="Episodes, reviews and tests"
        href="#/how"
      />
      <Row
        icon="save"
        title="Back up and move"
        about="To another phone or computer"
        href="#/backup"
      />
      <Row icon="lock" title="Privacy" about="What is saved, and where" href="#/privacy" />
    </Rows>
    {/* The place for feedback and the coffee link: each a section of its own, under this. */}
  </div>
);
