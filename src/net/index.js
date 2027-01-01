import config from '../firebase-config.js';
import * as local from './local.js';
const isLocal = () => new URLSearchParams(location.search).get('net') === 'local';
const T = async () => (isLocal() ? local : import('./firebase.js'));
// Firebase waits for ever when there's no internet; people shouldn't have to.
const within = (p) => Promise.race([p, new Promise((_, no) => setTimeout(no, 12000, new Error('no answer from Firebase')))]);
export const openHost = async (c) => within((await T()).openHost(c, config));
export const openPlayer = async (c) => within((await T()).openPlayer(c, config));
export const roomExists = async (c) => within((await T()).roomExists(c, config));
