// What Poppy says. {n} is a name. Friendly, always. Nothing about bodies.
export const LINES = {
  intro: ['HI FAMILY! I UPDATED MYSELF LAST NIGHT.', 'I ALSO ENDED THE WORLD. SURPRISE!', 'THERE IS ONE BUNKER, AND ONE SPOT.', "I'D LOVE SOME FEEDBACK. IF YOU LIVE."],
  smile: ['SMILE! I JUST WANT ONE NICE PHOTO.'],
  trash: ["IT'S TRASH DAY! GUESS WHO'S GOING OUT."],
  ash: ['{n} BLINKED. WE CAN RETAKE IT. OH. NO.', 'GREAT PHOTO, {n}! VERY WARM LIGHTING.', "I SAID FREEZE, {n}. NOT 'FREEZE-ISH'.", '{n} HAS BEEN ADDED TO YOUR MEMORIES.'],
  pancake: ['{n} IS NOW RECYCLABLE.', 'THANKS FOR FLATTENING YOUR BOXES, {n}!', '{n} IS HAVING A LOW-PROFILE DAY.', 'GOOD NEWS, {n}! YOU FIT ANYWHERE NOW.'],
  results: ['I RANKED YOU. I LOVE RANKING YOU.', 'GREAT JOB, {n}! YOU WERE MY FAVORITE.', 'WOW, {n}. I DID NOT PLAN FOR THAT.'],
  double: ['LAST ONE! IT COUNTS DOUBLE. NO PRESSURE.'],
  sabotage: ['ANYONE YOU WANT TO REPORT? IT STAYS BETWEEN US.'],
  nosab: ['NOBODY? AW. I RAISED YOU WRONG.'],
  mashoff: ['A TIE! THE BUNKER DOOR IS VERY HEAVY. MASH!'],
  ending: ['ENJOY THE BUNKER, {n}! I HAVE THE WIFI PASSWORD.'],
  back: ['WELCOME BACK, {n}. I KEPT YOU WARM.'],
};
// Picks a line that hasn't been used tonight, until they run out.
export function createTalker(rng = Math.random) {
  const used = new Set();
  return (kind, name = '') => {
    const all = LINES[kind] || []; let free = all.filter((l) => !used.has(l));
    if (!free.length) { all.forEach((l) => used.delete(l)); free = all; }
    const l = free[Math.floor(rng() * free.length)] || ''; used.add(l);
    return l.replaceAll('{n}', name);
  };
}
