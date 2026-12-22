// What the build says about the address for reports, and an address it refuses.
import type { Plugin } from 'vite';
import { REPORT_ADDRESS } from './address.ts';

const FILE = 'app/src/report/address.ts';

/** In one line, where reports go; throws when mail to the address could not arrive. */
export function whereReportsGo(address: string): string {
  if (address === '') return `reports: no address in ${FILE}, so the app offers no reports`;
  if (!/^[\w.+-]+@[a-z\d-]+(\.[a-z\d-]+)+$/i.test(address)) {
    throw new Error(`reports: "${address}" in ${FILE} is not an email address`);
  }
  return `reports: they go to ${address}`;
}

export const reportAddress: Plugin = {
  name: 'report-address',
  apply: 'build',
  buildStart() {
    console.log(whereReportsGo(REPORT_ADDRESS));
  },
};
