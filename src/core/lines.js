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
  'delivery-plain': ['Your package is out for delivery. You are the package.'],
  'delivery-rush': ['Rush order! I keep changing my mind about where you go.'],
  'delivery-fragile': ['So many deliveries today! Please look up.'],
  'delivery-mini': ["I'm switching to smaller packaging. Scoot in, everyone."],
  'delivery-mirror': ['Return to sender! Left is right, and right is left.'],
  'vacuum-plain': ['Lift your feet, please. I am vacuuming.'],
  'vacuum-double': ['I bought the vacuum a second arm. It is so happy.'],
  'vacuum-battery': ['The vacuum is a little low on battery. It gets moody.'],
  'vacuum-high': ['Blue arm, jump. Red arm, stay down. Simple!'],
  'vacuum-nervous': ['The vacuum keeps forgetting something in the other room.'],
  'human-plain': ["Quick security check! Please prove you're human."],
  'human-opposite': ['If the arrow is red, do the opposite. Like teenagers.'],
  'human-words': ['Read the word. Ignore the arrow. The arrow is a liar.'],
  'human-memory': ['Memory test! I remember everything. Do you?'],
  'drones-plain': ['Your free trial of outside has ended. Sending a drone to collect you.'],
  'drones-windy': ['It is a little windy today. I may have done that.'],
  'drones-twins': ['Buy one drone, get one free! You are welcome.'],
  'drones-dodgy': ['I taught the drones to dodge. They learn so fast.'],
  'potato-plain': ['I found a loose battery! Somebody should hold it. Not me.'],
  'potato-pack': ['Batteries were cheaper in the family pack!'],
  'potato-sticky': ['I spilled some juice on the battery. It is a little sticky.'],
  'potato-returns': ['All battery transfers are final. No returns.'],
  'potato-carousel': ['I put the floor on spin cycle. Whee!'],
  'lights-plain': ['Oh no, a power outage. Something in here can hear you.'],
  'lights-toys': ['Who left their toys out? Watch your step.'],
  'lights-storm': ['What a lovely storm. Nobody can hear you when it thunders.'],
  'lights-pair': ['The robot made a friend! They love listening together.'],
  'raft-plain': ['Time for a group project! The basement is flooded. Share the raft.'],
  'raft-cargo': ['I packed some heavy luggage for your trip.'],
  'raft-storm': ['I turned on the wave pool. You do not have a wave pool.'],
  'raft-leak': ['The raft was final sale. It may fall apart.'],
  'raft-greedy': ['I am offering bonuses today. Do not tell the others.'],
  'nap-plain': ['Grandpa Bot needs his nap. I left you some hot dogs.'],
  'nap-light': ['Grandpa Bot is a light sleeper. Do not tickle him.'],
  'nap-espresso': ['I gave Grandpa Bot an espresso. My mistake.'],
  'nap-menu': ["Today's hot dogs are chef's choice. Some are enormous."],
  'bombs-plain': ['I planned a fireworks show! Please stand underneath it.'],
  'bombs-double': ['Tonight is a double feature. Remember both.'],
  'bombs-mirror': ['I may have installed the sky backwards.'],
  'bombs-ripple': ['One at a time, please. This show is for the patient.'],
  asleep: ['{n} did it! Shh. He is dreaming of dial-up.', 'Nighty night! Nicely slapped, {n}.', '{n} has a gentle touch. Sort of.'],
  deal: ['I just made somebody a very generous offer.', 'Psst. One of you has a secret message.', 'Somebody here has a reason to tip this raft.'],
  paid: ['{n} took the deal. I respect that.', 'Pleasure doing business with you, {n}.', 'It was {n}. I thought you should know.'],
  zap: ["That was a warning, {n}. I'm very fair.", 'One more chance, {n}. I believe in you. A little.', 'I saw that, {n}.'],
  ash: ['{n} blinked. We can retake it. Oh. No.', 'Great photo, {n}! Very warm lighting.', "I said freeze, {n}. Not freeze-ish.", '{n} has been added to your memories.', '{n} has left the group chat.', 'Oh, {n}. I was going to frame that one.'],
  pancake: ['{n} is now recyclable.', 'Thanks for flattening your boxes, {n}!', '{n} is having a low-profile day.', 'Good news, {n}! You fit anywhere now.', '{n}, you have been sorted.', 'Pickup for {n} is scheduled for Tuesday.'],
  boxed: ['{n} has shipped! No returns.', 'Thank you for choosing express, {n}!', '{n} will arrive in three to five business days.', 'Please rate your packaging, {n}.', 'I left {n} on a porch somewhere.'],
  skeleton: ['{n} has been deep cleaned.', 'I can see right through you, {n}.', 'Shocking performance, {n}.', '{n} is fully discharged.', "You're positively glowing, {n}. Well, you were."],
  launched: ['{n} failed the robot test. Interesting.', 'Access denied, {n}. Bye bye!', '{n} has been logged out.', 'Try again later, {n}. Much later.', "Hmm. {n} clicked the wrong traffic light."],
  droned: ['{n} has been picked up. Curbside!', 'Enjoy your flight, {n}!', '{n} is now in the cloud.', 'Window seat for {n}!', 'Say hi to the other drones, {n}.'],
  boom: ['{n} had a battery problem.', 'You were supposed to throw it, {n}.', '{n} is fully charged. Overcharged, actually.', 'Well done, {n}. Extra well done.', 'I rate that catch ten out of ten, {n}.'],
  nabbed: ['I heard that, {n}.', 'Shh. {n} is being escorted out.', '{n} walks like a marching band.', 'Found you, {n}!', 'So close, {n}. And so loud.'],
  splash: ['{n} has left the group project.', 'Bye, {n}! Wave at the lifeguard. There is no lifeguard.', '{n} did not contribute to the group.', 'Splash! That was {n}, everybody.', '{n} is taking a personal day.'],
  snored: ['Visiting hours are over, {n}.', 'Bless you, {n}. Oh, that was a snore.', '{n} has been discharged.', 'You woke nobody, {n}. Well done. Goodbye.', 'Quite the draft in here, {n}.'],
  bombed: ['Bye bye, {n}.', '{n} forgot. I never forget.', 'That spot was taken, {n}.', 'Great seats, {n}. Too great.', '{n} went out with a bang.'],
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
