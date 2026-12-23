// Where feedback goes, and the coffee link: the one place to set, switch or change either.

/** The service that takes a message, and what it is told about the app. */
export interface Service {
  /** Where a message is sent to. */
  address: string;
  /** The private repository in which the service makes an issue of it: never the one with the code. */
  repository: string;
  /** Begins the title of each issue, since several apps share the repository. */
  app: string;
  /** The app's own address. The service asks for a page, and is told this for every one. */
  site: string;
}

export const SERVICE: Service = {
  address: 'https://bugdrop.neonwatty.workers.dev/api/feedback',
  repository: 'beaverinblazer/app-feedback',
  app: 'Tradeoff',
  site: 'https://tradeoffapp.pages.dev/',
};

/** While it is false, the app offers no feedback and says nothing about it. */
export const TAKES_FEEDBACK = false as boolean;

/** The page where someone can pay for a coffee. While it is empty, nothing about it shows. */
export const COFFEE_ADDRESS = '';
