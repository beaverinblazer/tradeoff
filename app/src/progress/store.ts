// The learner's progress while the app is open: the log in memory, what the browser has not saved
// yet, and what the learner must be told. The log only grows, so memory is always joined with what
// is read, never replaced by it.
import { type LocalDay, localDay } from '../schedule/days.ts';
import { type History, emptyHistory } from '../schedule/history.ts';
import { DATABASE, type Problem, add, problemOf, readSaved, readSavedByAny } from './database.ts';
import { fileName, fileText } from './file.ts';
import { LISTS, VERSION, append, join, readLog, sizeOf, without } from './log.ts';
import { type Memo, isExportDue, mayAskToKeep, readMemo, writeMemo } from './reminder.ts';

export interface Progress {
  /** The log is here, or this browser can hold none: only now may a day be planned from it. */
  ready: boolean;
  /** The saved log has been read. */
  loaded: boolean;
  history: History;
  /** Saved entries that can't be read. They stay where they are. */
  unreadable: number;
  /** Entries the browser could not save; they are only in this tab. */
  unsaved: History;
  problem: Problem | undefined;
  /** Whether the browser has agreed to keep the data; undefined when it can't be asked. */
  isKept: boolean | undefined;
  memo: Memo;
}

export class ProgressStore {
  state: Progress = {
    ready: false,
    loaded: false,
    history: emptyHistory(),
    unreadable: 0,
    unsaved: emptyHistory(),
    problem: undefined,
    isKept: undefined,
    memo: readMemo(),
  };
  /** What this tab holds and the browser is not known to have saved; `history` has it too. */
  private pending = emptyHistory();
  private queue: Promise<void> = Promise.resolve();
  private readonly listeners = new Set<() => void>();
  private readonly otherTabs = openChannel();

  constructor() {
    if (!this.otherTabs) return;
    this.otherTabs.onmessage = () => {
      this.set({ memo: readMemo() });
      void this.sync(true);
    };
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Stops listening to other tabs. */
  close(): void {
    this.otherTabs?.close();
  }

  /** Reads the saved log; again, after a problem. Tries to save what is not saved. */
  async load(): Promise<void> {
    const asked = storage()
      ?.persisted()
      .catch(() => undefined);
    await this.sync(true);
    this.set({ isKept: await asked });
  }

  /** Whether something recorded here would be lost if the tab closed now. */
  get hasUnsaved(): boolean {
    return sizeOf(this.pending) > 0;
  }

  /** Records what the learner did, at once: `record(recordAnswer(emptyHistory(), answer, now))`. */
  async record(entries: History): Promise<void> {
    this.pending = append(this.pending, entries);
    this.set({ history: append(this.state.history, entries) });
    await this.sync(false);
    // Not waited for: the learner may take a while to answer the browser's question.
    if (!this.hasUnsaved && mayAskToKeep(this.state.memo, today())) void this.askToKeep();
  }

  /** Adds another log to this one, all of it or nothing, and says how many entries were new. */
  async import(log: History): Promise<number> {
    const { added } = await add(log);
    this.set({ history: join(this.state.history, log) });
    this.remember({ ...this.state.memo, imported: { on: today(), entries: sizeOf(log) } });
    // It read nothing: if the log was gone, or something was not saved before, this puts it right.
    await this.sync(true);
    return added;
  }

  /**
   * The file to export: everything saved, as it is, and what only this tab holds. When the saved log
   * can't be read, or a newer version saved it and this tab has something unsaved, it is what this
   * tab holds. Undefined when there is nothing at all.
   */
  async export(): Promise<{ name: string; text: string } | undefined> {
    const name = fileName(today());
    const saved = await readSavedByAny().catch(() => undefined);
    // If the log was gone, reading made an empty one, to be filled again. The file does not wait.
    void this.sync(true);
    if (!saved || (saved.version !== VERSION && this.hasUnsaved)) {
      const { history } = this.state;
      return sizeOf(history) > 0 ? { name, text: fileText(VERSION, { ...history }) } : undefined;
    }
    const { version, lists } = saved;
    const all = { ...lists };
    if (version === VERSION) {
      const more = without(this.state.history, readLog(lists).log);
      for (const list of LISTS) all[list] = [...(lists[list] ?? []), ...more[list]];
    }
    const isEmpty = Object.values(all).every((entries) => entries.length === 0);
    return isEmpty ? undefined : { name, text: fileText(version, all) };
  }

  /** The learner has taken a copy. */
  exported(): void {
    const { history, memo } = this.state;
    this.remember({ ...memo, exported: { on: today(), entries: sizeOf(history) } });
  }

  isExportDue(): boolean {
    const { history, memo, isKept } = this.state;
    return isExportDue(history, memo, isKept === true, today());
  }

  putOffExport(): void {
    this.remember({ ...this.state.memo, putOffOn: today() });
  }

  /** The learner has seen how many entries can't be read. */
  toldUnreadable(): void {
    this.remember({ ...this.state.memo, toldUnreadable: this.state.unreadable });
  }

  /** Asks the browser not to clear the data by itself. Firefox puts this to the learner. */
  async askToKeep(): Promise<void> {
    if (this.state.isKept !== false) return;
    this.remember({ ...this.state.memo, askedOn: today() });
    const isKept = await storage()
      ?.persist()
      .catch(() => false);
    this.set({ isKept });
  }

  /** Saves what is pending. Nothing ever deletes an entry, so a new log means the old one is gone. */
  private async save(): Promise<{ wasGone: boolean }> {
    const writing = this.pending;
    if (sizeOf(writing) === 0) return { wasGone: false };
    const { added, isNew } = await add(writing);
    this.pending = without(this.pending, writing);
    if (added > 0) this.tellOtherTabs();
    return { wasGone: isNew };
  }

  /**
   * Saves what is pending, then reads if asked to, if that has not worked yet, or if the log was
   * gone. What this tab holds and the saved log lacks is saved again. One at a time.
   */
  private sync(read: boolean): Promise<void> {
    this.queue = this.queue.then(async () => {
      try {
        const { wasGone } = await this.save();
        if (read || wasGone || !this.state.loaded) {
          const { lists, isNew } = await readSaved();
          // Another tab may still hold what was in the log before it was gone.
          if (isNew) this.tellOtherTabs();
          const { log, unreadable } = readLog(lists);
          this.pending = without(this.state.history, log);
          this.set({ loaded: true, history: join(this.state.history, log), unreadable });
          await this.save();
        }
        this.set({ ready: true, problem: undefined, unsaved: emptyHistory() });
      } catch (error) {
        const problem = problemOf(error);
        this.set({
          ready: this.state.loaded || problem === 'blocked',
          problem,
          unsaved: this.pending,
        });
      }
    });
    return this.queue;
  }

  private remember(memo: Memo): void {
    writeMemo(memo);
    this.set({ memo });
    this.tellOtherTabs();
  }

  private tellOtherTabs(): void {
    this.otherTabs?.postMessage('changed');
  }

  private set(change: Partial<Progress>): void {
    this.state = { ...this.state, ...change };
    for (const listener of this.listeners) {
      try {
        listener();
      } catch (error) {
        // A screen that fails must not stop the saving.
        reportError(error);
      }
    }
  }
}

/** Has the browser ask before it closes or reloads a tab that holds something not saved. */
export function guardUnsaved(store: ProgressStore): () => void {
  const ask = (event: Event) => {
    if (store.hasUnsaved) event.preventDefault();
  };
  addEventListener('beforeunload', ask);
  return () => {
    removeEventListener('beforeunload', ask);
  };
}

/** The browser's say on site data; an older browser, or a page not on https, has none. */
const storage = () => (navigator as { storage?: StorageManager }).storage;

const today = (): LocalDay => localDay(new Date());

/** Other tabs of this browser; none where site data is blocked, which also refuses this. */
function openChannel(): BroadcastChannel | undefined {
  try {
    return new BroadcastChannel(DATABASE);
  } catch {
    return undefined;
  }
}
