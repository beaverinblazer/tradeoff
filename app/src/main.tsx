import { render } from 'preact';
import { App } from './App';
import { ProgressStore, guardUnsaved } from './progress/store';
import './tokens.css';
import './app.css';

const root = document.getElementById('app');
if (!root) throw new Error('index.html has no #app');
const store = new ProgressStore();
void store.load();
guardUnsaved(store);
render(<App store={store} />, root);
