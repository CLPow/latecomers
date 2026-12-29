import { configureNet } from '../net.js';
import { GAME } from './game.js';

configureNet({ game: GAME.folder, prefix: `${GAME.key}/v1/`, cid: GAME.key });

export * from '../net.js';
