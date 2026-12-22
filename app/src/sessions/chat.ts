// The chat apps, and the links that open one with a prompt in its box.
import type { ChatApp } from '../schedule/history.ts';

interface Chat {
  name: string;
  /** Where to go by hand. */
  home: string;
  /** Opens a new chat with the prompt filled in, not sent. */
  link: (prompt: string) => string;
  /** The same in the installed app, where it has a link of its own. */
  appLink?: (prompt: string) => string;
}

export const CHATS: Readonly<Record<ChatApp, Chat>> = {
  claude: {
    name: 'Claude',
    home: 'claude.ai',
    link: (prompt) => `https://claude.ai/new?q=${encodeURIComponent(prompt)}`,
    appLink: (prompt) => `claude://claude.ai/new?q=${encodeURIComponent(prompt)}`,
  },
  chatgpt: {
    name: 'ChatGPT',
    home: 'chatgpt.com',
    link: (prompt) => `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`,
  },
};
