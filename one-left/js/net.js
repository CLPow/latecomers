import { configureNet } from '../../shared/net.js';

configureNet({ game: 'one-left', prefix: 'ol/v1/', cid: 'ol' });

export * from '../../shared/net.js';
