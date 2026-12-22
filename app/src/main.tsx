import { render } from 'preact';
import { App } from './App';
import { ProgressStore } from './progress/store';
import './tokens.css';
import './app.css';

const root = document.getElementById('app');
if (!root) throw new Error('index.html has no #app');
const store = new ProgressStore();
void store.load();
render(<App store={store} />, root);
