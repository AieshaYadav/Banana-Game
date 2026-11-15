// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
// Keep keys in sync with server/src/constants.js
export const AVATARS = {
  banana: '🍌',
  monkey: '🐵',
  palm: '🌴',
  coconut: '🥥',
  pineapple: '🍍',
  parrot: '🦜',
  ape: '🦍',
  sun: '🌞',
};
export const avatarFor = (key) => AVATARS[key] ?? AVATARS.banana;
