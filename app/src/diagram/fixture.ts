// FIXTURE: made-up diagrams for the tests and the preview page. None of them is course content.
import { Diagram } from '@tradeoff/content/schema';

type Kind = Diagram['boxes'][number]['kind'];
/** Steps: from, and until if it goes. */
type Steps = readonly [from: number, until?: number];

const steps = ([from, until]: Steps) => (until === undefined ? { from } : { from, until });

export const box = (
  label: string,
  kind: Kind,
  [column, row]: readonly [number, number],
  ...shown: Steps
) => ({
  id: label.toLowerCase().replaceAll(' ', '-'),
  label,
  kind,
  column,
  row,
  ...steps(shown),
});

const link =
  (kind: Diagram['arrows'][number]['kind']) =>
  (start: string, end: string, label = '', ...shown: Steps | []) => ({
    id: `${start}-${end}`,
    start,
    end,
    ...(label === '' ? {} : { label }),
    kind,
    ...steps(shown.length === 0 ? [1] : shown),
  });
export const arrow = link('waits');
export const event = link('does-not-wait');

export const diagram = (id: string, boxes: object[], arrows: object[] = []): Diagram =>
  Diagram.parse({ id, title: `FIXTURE: ${id.replaceAll('-', ' ')}`, boxes, arrows });

/** The one the content check's fixture has. */
export const shop = diagram(
  'a-shop',
  [
    box('App', 'client', [0, 0], 1),
    box('Server', 'service', [1, 0], 1),
    box('Cache', 'cache', [2, 0], 2),
  ],
  [arrow('app', 'server', 'orders'), arrow('server', 'cache', 'reads', 2)],
);

/** Every kind of box, arrows both ways, long labels, a part that goes. */
export const company = diagram(
  'a-company-that-grows',
  [
    box('App', 'client', [0, 1], 1),
    box('Server', 'service', [1, 1], 1),
    box('Orders database', 'store', [2, 1], 1),
    box('Menu cache', 'cache', [2, 0], 2),
    box('Payment provider', 'external', [0, 2], 3),
    box('Order events', 'queue', [1, 2], 4),
    box('Kitchen', 'service', [2, 2], 4),
    box('Notifications', 'service', [1, 3], 5),
    box('Support model', 'model', [0, 0], 6),
  ],
  [
    arrow('app', 'server', 'places an order', 1),
    arrow('server', 'orders-database', 'writes', 1),
    arrow('server', 'menu-cache', 'reads the menu', 2),
    arrow('server', 'payment-provider', 'charges the card', 3),
    event('server', 'order-events', 'order placed', 4),
    event('order-events', 'kitchen', 'new order', 4),
    arrow('kitchen', 'orders-database', '', 4),
    event('order-events', 'notifications', '', 5),
    event('notifications', 'app', 'order is on its way', 5),
    arrow('app', 'support-model', 'asks for help', 6),
    arrow('support-model', 'orders-database', 'looks up an order', 6),
  ],
);

/** Six in a row: too wide for a phone, so it is turned there. */
const NAMES = ['one', 'two', 'three', 'four', 'five', 'six'];
export const line = diagram(
  'six-in-a-row',
  NAMES.map((name, i) => box(name, 'service', [i, 0], 1)),
  NAMES.slice(1).map((name, i) => arrow(NAMES[i] ?? '', name, 'calls')),
);

/** Three by three with very long words: too wide for a phone both ways. */
export const longWords = diagram(
  'long-words',
  ['Recommendations', 'Personalisation', 'Internationalisation'].flatMap((word, x) =>
    ['one', 'two', 'three'].map((row, y) => box(`${word} ${row}`, 'service', [x, y], 1)),
  ),
  [arrow('recommendations-one', 'internationalisation-three')],
);

/** Two databases to read from: many arrows in and out of one box. */
export const replicas = diagram(
  'reads-from-replicas',
  [
    box('Customer app', 'client', [0, 1], 1),
    box('Menu service', 'service', [1, 1], 1),
    box('Primary database', 'store', [2, 1], 1),
    box('Dashboard', 'client', [0, 2], 1),
    box('Menu cache', 'cache', [1, 0], 2),
    box('Replica A', 'store', [2, 2], 3),
    box('Replica B', 'store', [2, 3], 3),
  ],
  [
    arrow('customer-app', 'menu-service', 'opens a menu', 1),
    { ...arrow('menu-service', 'primary-database', 'reads the menu', 1, 2), id: 'reads' },
    { ...arrow('menu-service', 'primary-database', 'writes only', 3), id: 'writes' },
    arrow('menu-service', 'menu-cache', 'looks here first', 2),
    arrow('dashboard', 'menu-service', 'changes a price', 1),
    event('primary-database', 'replica-a', 'replication log', 3),
    event('primary-database', 'replica-b', 'replication log', 3),
    arrow('menu-service', 'replica-a', 'reads on a miss', 3),
    arrow('menu-service', 'replica-b', 'reads on a miss', 3),
    { ...event('menu-service', 'menu-cache', 'deletes the key after a write', 4), id: 'deletes' },
  ],
);

/** A tall one with long words, an arrow from the bottom to the top, and one to its own box. */
export const outbox = diagram(
  'orders-through-an-outbox',
  [
    box('Customer app', 'client', [0, 0], 1),
    box('Order service', 'service', [1, 0], 1),
    box('Orders and outbox tables', 'store', [1, 1], 1),
    box('Outbox relay', 'service', [1, 2], 2),
    box('Event log', 'queue', [1, 3], 2),
    box('Kitchen service', 'service', [0, 4], 2),
    box('Courier matching', 'service', [1, 4], 2),
    box('Notification service', 'service', [2, 4], 3),
    box('Push provider', 'external', [2, 3], 3),
    box('Analytics warehouse', 'store', [0, 3], 4),
    box('Dead-letter queue', 'queue', [2, 2], 5),
  ],
  [
    arrow('customer-app', 'order-service', 'places an order', 1),
    arrow('order-service', 'orders-and-outbox-tables', 'order and event in one transaction', 1),
    arrow('outbox-relay', 'orders-and-outbox-tables', 'polls for unsent events', 2),
    event('outbox-relay', 'event-log', 'publishes at least once', 2),
    event('event-log', 'kitchen-service', 'order placed', 2),
    event('event-log', 'courier-matching', 'order placed', 2),
    event('event-log', 'notification-service', 'order placed', 3),
    arrow('notification-service', 'push-provider', 'sends', 3),
    event('event-log', 'analytics-warehouse', 'every event', 4),
    event('kitchen-service', 'order-service', 'order accepted', 4),
    event('notification-service', 'dead-letter-queue', 'after 5 failed tries', 5),
    arrow('courier-matching', 'courier-matching', 'retries', 5),
  ],
);
