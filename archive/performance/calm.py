import sys
r=sys.argv[1]+'/src/themes/'
def ed(f,*prs):
    s=open(r+f).read()
    for a,b in prs:
        assert s.count(a)==1,(f,s.count(a),a[:60]); s=s.replace(a,b)
    open(r+f,'w').write(s)
NOTE="  // up to 60 frames a second while someone is at it (and at first, to judge the card); 30 when they only watch\n"
ed('tinycity/engine.js',
("this.onMove = e => at(e, (x, y) => this.stir(x, y)); this.onDown = e => { if (","this.woke = -1e9; this.onMove = e => { this.woke = performance.now(); at(e, (x, y) => this.stir(x, y)); }; this.onDown = e => { this.woke = performance.now(); if ("),
("  start() {\n",NOTE+"  goal(now) { return !this.settled || this.lens.fresh || now - this.woke < 4000 ? 1 / 61 : 1 / 31; }\n  start() {\n"),
("if (gap < 1 / 61 - 0.002) return;","if (gap < this.goal(now) - 0.002) return;"))
ed('rangoli/engine.js',
("this.onMove = e => spot(e, (x, y) => this.stir(x, y)); this.onDown = e => { if (","this.woke = -1e9; this.onMove = e => { this.woke = performance.now(); spot(e, (x, y) => this.stir(x, y)); }; this.onDown = e => { this.woke = performance.now(); if ("),
("  start() {\n",NOTE+"  goal(now) { return !this.settled || now - this.woke < 4000 ? 1 / 61 : 1 / 31; }\n  start() {\n"),
("if (gap < 1 / 66) return;","if (gap < this.goal(now) - 0.002) return;"))
ed('clockwork/engine.js',
("this.onMove = e => at(e, (x, y) => this.stir(x, y)); this.onDown = e => { if (","this.woke = -1e9; this.onMove = e => { this.woke = performance.now(); at(e, (x, y) => this.stir(x, y)); }; this.onDown = e => { this.woke = performance.now(); if ("),
("  start() {\n",NOTE+"  goal(now) { return this.seen < 100 || this.holding || now - this.woke < 4000 ? 1 / 61 : 1 / 31; }\n  start() {\n"),
("const gap = this.last ? at - this.last : 16; this.last = at;","const gap = this.last ? at - this.last : 16; if (this.last && gap < 1000 * this.goal(at) - 2) return; this.last = at;"))
ed('sky/engine.js',
("this.onMove = e => { const h = this.hand,","this.woke = -1e9; this.onMove = e => { this.woke = performance.now(); const h = this.hand,"),
("this.onDown = e => { if (calm(e)","this.onDown = e => { this.woke = performance.now(); if (calm(e)"),
("|| this.open > 0.01 || this.flash","|| this.flash"),
("|| this.rare || this.rings.length || this.drops.length || this.view,","|| this.view || now - this.woke < 4000,"))
