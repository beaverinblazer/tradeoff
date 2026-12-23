// Sends feedback from a preview page to the stand-in.
import { sendTo } from '../src/feedback/send.ts';
import { SERVICE } from '../src/feedback/setting.ts';

/** `reply` names the answer to get, as in the stand-in; without it, the message decides. */
export const sendHere = (reply = '', wait?: () => number) =>
  sendTo(
    { ...SERVICE, address: `/preview/service${reply === '' ? '' : `?reply=${reply}`}` },
    () => 'preview',
    wait,
  );
