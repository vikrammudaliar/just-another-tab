// Paper lighthouse: a live theme. A coast in layered cut paper inside a paper shadow box, a lighthouse on the cliff
// whose beam sweeps round at dusk and night, a sea of cut waves; the scene shifts behind the frame with the pointer. engine.js draws it;
// the colours here show before its first frame.

const FRAME = { dawn: '#f4e9e4', day: '#f5f0e6', dusk: '#f6e6da', night: '#1c2646' };

export default {
  id: 'paper',
  name: 'Paper lighthouse',
  line: 'A cut-paper coast with passing ships and a whale; click the sea and dolphins leap',
  kind: 'live',
  tone: time => (time === 'night' ? 'light' : 'dark'),
  sounds: { sea: true, wild: true, voices: ['gulls', 'foghorn'] },   // surf, gulls, and the foghorn in fog
  clock: { font: 'Clock Jost', weight: 300, track: '0em' },
  // the frame of the shadow box carries the top bar and the shortcuts, so they need no fade behind them
  paint: ({ time, wx, season }) => ({ live: true, room: time === 'night' ? 'dark' : 'light', floor: false, look: { time, wx, season }, bg: FRAME[time] || FRAME.day }),
  engine: () => import('./engine.js').then(m => m.PaperCoast),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=dusk&wx=clear&season=summer&u=0.5' },
};
