/**
 * Whether the app works offline. Set to false when the worker itself does harm: the next deploy then
 * ships one that deletes the app's copies and removes itself, and the page asks for none.
 */
export const OFFLINE = true as boolean;
