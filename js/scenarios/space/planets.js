// The eight stops on the voyage to Lumora. Facts are made-up and playful.
(function (QQ) {
  var S = QQ.space = QQ.space || {};

  S.STOPS = [
    {
      id: 'verdalia', name: 'Verdalia',
      fact: "Verdalia's mushrooms grow taller than houses. At sunset their caps hum a low tune that you can feel in your toes.",
      sky: ['#5fc4b4', '#e6ffd6'], fog: '#c4ecd2', ground: ['#3d8a3a', '#7cc45a'],
      planet: { base: '#3fa34d', band: '#2a7d5c', ring: false },
      flora: 'mushrooms', night: false,
      theme: { bodies: ['blob', 'egg', 'segmented'], moves: ['walk', 'hop', 'slither'],
        palette: ['#ff9f43', '#f368e0', '#feca57', '#48dbfb', '#ff6b6b'] }
    },
    {
      id: 'coralis', name: 'Coralis',
      fact: 'On Coralis the tide goes up instead of in. Twice a day the sea floats into the sky, and everything swims through the air for an hour.',
      sky: ['#4bb8ea', '#ffd9ea'], fog: '#c2e6f3', ground: ['#f5c49f', '#ff9fb6'],
      planet: { base: '#3cc7d6', band: '#ff8fb1', ring: true },
      flora: 'coral', night: false,
      theme: { bodies: ['jelly', 'blob', 'egg'], moves: ['float', 'hop', 'slither'],
        palette: ['#ff7eb6', '#7afcff', '#fffd82', '#b28dff', '#ffb38a'] }
    },
    {
      id: 'bloomhaven', name: 'Bloomhaven',
      fact: 'Every flower on Bloomhaven smells different. Scientists have counted 4,000 smells so far, including toast, rain and birthday candles.',
      sky: ['#86c5ff', '#fff0f7'], fog: '#ffe6f2', ground: ['#7fcb5e', '#c7ec7a'],
      planet: { base: '#ff9ad5', band: '#ffe066', ring: false },
      flora: 'flowers', night: false,
      theme: { bodies: ['blob', 'egg', 'segmented'], moves: ['fly', 'hop', 'walk'],
        palette: ['#ff5d8f', '#ffd23f', '#3bceac', '#a685e2', '#ff9f1c'] }
    },
    {
      id: 'glimmerdeep', name: 'Glimmerdeep',
      fact: 'The sun never rises on Glimmerdeep. Its plants and animals make their own light, so the whole planet twinkles like a city at night.',
      sky: ['#070722', '#2b1a5a'], fog: '#1b1542', ground: ['#1b2848', '#2e3f6e'],
      planet: { base: '#2b2f77', band: '#53e0ff', ring: true },
      flora: 'glow', night: true,
      theme: { bodies: ['jelly', 'blob', 'segmented'], moves: ['float', 'slither', 'fly'],
        palette: ['#53f3ff', '#b8ff5c', '#ff6ef7', '#ffe45c', '#7c8cff'] }
    },
    {
      id: 'frostfern', name: 'Frostfern',
      fact: "Frostfern's ferns are made of living ice. They grow in the cold and chime softly like wind bells whenever the breeze blows.",
      sky: ['#5fa8f5', '#e3f4ff'], fog: '#cfe9fb', ground: ['#b5dcf3', '#7fb9df'],
      planet: { base: '#bfe8ff', band: '#7fb8ff', ring: false },
      flora: 'crystals', night: false,
      theme: { bodies: ['egg', 'blob', 'segmented'], moves: ['walk', 'slither', 'hop'],
        palette: ['#ffffff', '#8fd3ff', '#c9b6ff', '#ff9ecf', '#7ff0d4'] }
    },
    {
      id: 'emberglow', name: 'Emberglow',
      fact: 'The trees on Emberglow are full of warm, glowing goo that drifts up and down inside them. Creatures snuggle against them to keep cosy at night.',
      sky: ['#ff8f52', '#ffe2a8'], fog: '#ffd2a0', ground: ['#d17a2a', '#f0b45a'],
      planet: { base: '#ff8c42', band: '#ffd166', ring: true },
      flora: 'lavalamps', night: false,
      theme: { bodies: ['blob', 'segmented', 'egg'], moves: ['walk', 'hop', 'fly'],
        palette: ['#ff4d6d', '#ffd60a', '#06d6a0', '#9b5de5', '#f15bb5'] }
    },
    {
      id: 'mistvale', name: 'Mistvale',
      fact: 'Gravity on Mistvale is shy. Rocks, ponds and even small hills float gently above the ground, and the clouds are close enough to touch.',
      sky: ['#8370c0', '#f1d9ff'], fog: '#dccaf3', ground: ['#6c58a6', '#a08cd2'],
      planet: { base: '#9b7fd4', band: '#e0b3ff', ring: false },
      flora: 'floatrocks', night: false,
      theme: { bodies: ['jelly', 'egg', 'blob'], moves: ['float', 'fly', 'hop'],
        palette: ['#ffd6ff', '#c8ffd4', '#fff3b0', '#a0c4ff', '#ffadad'] }
    },
    {
      id: 'lumora', name: 'Lumora',
      fact: 'Lumora is the planet from the old star maps that nobody had ever reached, until today! Its rivers run in rainbow stripes and its creatures love visitors.',
      sky: ['#6f6fff', '#ffd1f7'], fog: '#f3d6ff', ground: ['#76dcae', '#ffd28a'],
      planet: { base: '#ff7ad9', band: '#7afcff', ring: true },
      flora: 'rainbow', night: false,
      theme: { bodies: ['blob', 'egg', 'segmented', 'jelly'], moves: ['walk', 'hop', 'float', 'slither', 'fly'],
        palette: ['#ff5e5b', '#ffed66', '#00cecb', '#a17fe0', '#ff9ff3', '#7bed9f'] }
    }
  ];

  S.speciesCount = function (stopIndex) {
    return stopIndex === S.STOPS.length - 1 ? 6 : 5;
  };
})(globalThis.QQ = globalThis.QQ || {});
