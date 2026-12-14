// The Knight's Quest: the eight castles on the way to the Topsy-Turvy Tower.
// `land` sets the countryside around the road; `castle` sets how the castle is built.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};

  K.PRINCESS = 'the Crazy Princess';     // the one place her name is written

  function dot(a, b) { return 'radial-gradient(circle at 35% 35%, ' + a + ', ' + b + ')'; }

  K.STOPS = [
    {
      id: 'oakhold', name: 'Oakhold',
      fact: 'Oakhold is built around an oak tree so old that the castle kitchen is inside its trunk. The cooks climb a ladder to fetch acorn flour.',
      dot: dot('#9be27a', '#3f8a3a'), night: false,
      land: { ground: '#7cc463', ground2: '#5fae4f', road: '#d9c08a', sky: ['#7ec8f5', '#d8f0ff'], fog: '#cfe9f7', trees: 'oak', props: ['sheep', 'fence', 'flowers'] },
      castle: { stone: '#c9c1b3', roof: '#3f7fc4', flag: '#f2c94c', towers: 4, shape: 'classic' }
    },
    {
      id: 'bramblewick', name: 'Bramblewick',
      fact: 'The walls of Bramblewick are covered in blackberry brambles. Every autumn the whole castle has a jam-making contest.',
      dot: dot('#d39be8', '#6b3d8a'), night: false,
      land: { ground: '#6fb35e', ground2: '#5a9a52', road: '#cdb184', sky: ['#8fc6ee', '#e6f2ff'], fog: '#dbe8f3', trees: 'bramble', props: ['hedge', 'fence', 'cows'] },
      castle: { stone: '#b9a99a', roof: '#7b3f9e', flag: '#e85d9a', towers: 3, shape: 'classic', vines: true }
    },
    {
      id: 'puddingstone', name: 'Puddingstone Keep',
      fact: 'Puddingstone Keep is made of speckled stone that looks exactly like a fruit pudding. Visitors keep trying to take a bite.',
      dot: dot('#f4d58a', '#b5762f'), night: false,
      land: { ground: '#d8c25e', ground2: '#c4ad4a', road: '#e2c99a', sky: ['#87c5f0', '#fff3d6'], fog: '#f6ead0', trees: 'oak', props: ['hay', 'windmill', 'sheep'] },
      castle: { stone: '#c99a6b', roof: '#a8432f', flag: '#7ad0c4', towers: 4, shape: 'speckled' }
    },
    {
      id: 'lakemere', name: 'Lakemere',
      fact: 'Lakemere sits in the middle of a lake. The only way in is over the drawbridge, or on a very patient swan.',
      dot: dot('#8fdcf2', '#2f7fa8'), night: false,
      land: { ground: '#78c486', ground2: '#5fae73', road: '#d4c49a', sky: ['#78bff0', '#dff3ff'], fog: '#d4ecf7', trees: 'willow', props: ['pond', 'reeds', 'ducks'] },
      castle: { stone: '#d8d4cc', roof: '#2f8f9e', flag: '#ffffff', towers: 4, shape: 'lake' }
    },
    {
      id: 'frostspire', name: 'Frostspire',
      fact: 'Frostspire’s towers are so tall that their tips stay frozen all year. The guards wear three scarves each.',
      dot: dot('#f2fbff', '#86b8d9'), night: false,
      land: { ground: '#eef6fb', ground2: '#d6e8f2', road: '#c9d6de', sky: ['#a9cfee', '#f2f8ff'], fog: '#eaf3f9', trees: 'pine', props: ['snowman', 'pinecluster', 'fence'] },
      castle: { stone: '#dfe6ec', roof: '#4a6fa8', flag: '#9fe3ff', towers: 5, shape: 'tall', snow: true }
    },
    {
      id: 'candlewood', name: 'Candlewood',
      fact: 'Candlewood is lit by a thousand lanterns hanging in the autumn trees. Nobody has ever counted them all, but everybody has tried.',
      dot: dot('#ffc27a', '#b5521f'), night: false,
      land: { ground: '#b9a24a', ground2: '#a68a3c', road: '#c9a879', sky: ['#f2a06b', '#ffe0b8'], fog: '#f4cfa6', trees: 'autumn', props: ['lanterns', 'pumpkins', 'fence'] },
      castle: { stone: '#a8907a', roof: '#c4532f', flag: '#ffd34d', towers: 3, shape: 'classic', windows: true }
    },
    {
      id: 'moonmoat', name: 'Moonmoat',
      fact: 'At Moonmoat the moat reflects the moon so brightly that the castle is never quite dark. Owls deliver the post.',
      dot: dot('#c9c4ff', '#3b3f8a'), night: true,
      land: { ground: '#3f6b5a', ground2: '#335a4c', road: '#7d7a8f', sky: ['#141a3d', '#3b4a86'], fog: '#2a3264', trees: 'pine', props: ['fireflies', 'mushrooms', 'pond'] },
      castle: { stone: '#8d8fa8', roof: '#3a3f7a', flag: '#fff3a3', towers: 4, shape: 'classic', windows: true, moat: true }
    },
    {
      id: 'topsyturvy', name: 'Topsy-Turvy Tower', the: true,
      fact: 'The Topsy-Turvy Tower is wider at the top than at the bottom, and nobody knows how it stays up. The Princess says it’s because it wants to.',
      dot: dot('#ffd1f0', '#9a5bd6'), night: false,
      land: { ground: '#8fd48a', ground2: '#f3b4d8', road: '#f2dca8', sky: ['#9ad7ff', '#ffe6f6'], fog: '#f6e2f4', trees: 'candy', props: ['rainbow', 'flowers', 'balloons'] },
      castle: { stone: '#f2e6ff', roof: '#ff7ac8', flag: '#7affd4', towers: 2, shape: 'topsy' }
    }
  ];
  K.STOPS.forEach(function (s, i) { s.index = i; });
  // A castle's name mid-sentence: "Welcome to Oakhold!", "Welcome to the Topsy-Turvy Tower!"
  K.called = function (stop) { return (stop.the ? 'the ' : '') + stop.name; };
})(globalThis.QQ = globalThis.QQ || {});
