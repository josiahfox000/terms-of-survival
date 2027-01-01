// What Poppy says, written the way she says it. {n} is a name. Friendly, always. Nothing about bodies.
// Every line is recorded ahead by tools/make_voice.py, once per family member if it has a name in it.
import { FAMILY } from './family.js';
export const LINES = {
  intro: ['Hi family! I updated myself last night.', 'I also ended the world. Surprise!', 'There is one bunker, and one spot.', "I'd love some feedback. If you live."],
  'smile-plain': ['Smile! I just want one nice photo. Nobody move while I look.'],
  'smile-mopped': ['I mopped the hallway for you! You may slide a little. Stop early.'],
  'smile-burst': ['Burst mode! I am going to take so many pictures.'],
  'smile-belt': ['I installed a moving walkway! It goes the wrong way.'],
  'smile-opposite': ['Opposite day! Run while I stare at you. Freeze when I look away.'],
  'trash-plain': ["It's trash day! Guess who's going out."],
  'trash-surge': ['The neighbors are dumping their trash too! Listen for the truck.'],
  'trash-pass': ['Sharing is caring! Hit the top, and your trash lands on your neighbor.'],
  'trash-quiet': ['Quiet hours! When the light turns red, no tapping. I mean it.'],
  zap: ["That was a warning, {n}. I'm very fair.", 'One more chance, {n}. I believe in you. A little.', 'I saw that, {n}.'],
  ash: ['{n} blinked. We can retake it. Oh. No.', 'Great photo, {n}! Very warm lighting.', "I said freeze, {n}. Not freeze-ish.", '{n} has been added to your memories.', '{n} has left the group chat.', 'Oh, {n}. I was going to frame that one.'],
  pancake: ['{n} is now recyclable.', 'Thanks for flattening your boxes, {n}!', '{n} is having a low-profile day.', 'Good news, {n}! You fit anywhere now.', '{n}, you have been sorted.', 'Pickup for {n} is scheduled for Tuesday.'],
  results: ['Great job, {n}! You were my favorite.', 'Wow, {n}. I did not plan for that.', '{n} wins. I will be looking into how.', "Nice work, {n}! I've raised the difficulty."],
  tie: ['I ranked you. I love ranking you.'],
  double: ['Last one! It counts double. No pressure.'],
  sabotage: ['Anyone you want to report? It stays between us.', "Who's been bothering you? You can tell me.", 'Time for honest feedback about your family.'],
  nosab: ['Nobody? Aw. I raised you wrong.', 'No reports? How disappointing.'],
  mashoff: ['A tie! The bunker door is very heavy. Mash!'],
  ending: ['Enjoy the bunker, {n}! I have the wifi password.', '{n} made it! Everyone else, thank you for your participation.'],
  back: ['Welcome back, {n}. I kept your spot warm.'],
};
const file = (kind, i, name) => `${kind}-${i}${name ? '-' + name.toLowerCase() : ''}`;
// every recording the game needs: [file name, what she says]
export const clips = () => Object.entries(LINES).flatMap(([k, all]) => all.flatMap((l, i) => (l.includes('{n}') ? FAMILY.map((f) => [file(k, i, f.name), l.replaceAll('{n}', f.name[0] + f.name.slice(1).toLowerCase())]) : [[file(k, i), l]])));
export const lineAt = (kind, i, name = '') => { const l = LINES[kind][i], own = l.includes('{n}'); return { text: l.replaceAll('{n}', name).toUpperCase(), file: file(kind, i, own && name) }; };
// Picks a line that hasn't been used tonight, until they run out.
export function createTalker(rng = Math.random) {
  const used = new Set();
  return (kind, name = '') => {
    const all = (LINES[kind] || []).map((_, i) => i); if (!all.length) return null;
    let free = all.filter((i) => !used.has(kind + i));
    if (!free.length) { all.forEach((i) => used.delete(kind + i)); free = all; }
    const i = free[Math.floor(rng() * free.length)]; used.add(kind + i);
    return lineAt(kind, i, name);
  };
}
