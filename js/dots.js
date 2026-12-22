// Background: a field of very small dots, drawn with p5.js, that parts around the pointer.
// It rests when nothing moves, so it costs no power while you work.
(() => {
  const host = document.querySelector('.backdrop');
  if(!host || typeof p5 === 'undefined') return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const REACH = 170, PUSH = 26;
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mix = (a, b, share) => a.map((value, i) => Math.round(value + (b[i] - value) * share));

  new p5(p => {
    let dots = [], ripples = [], lastMove = 0;
    const pointer = { x: -999, y: -999, toX: -999, toY: -999, force: 0, wanted: 0 };

    // Black and white keeps plain dots. Otherwise colors run from the chosen background color through pink to teal, or follow the cover photo.
    function colorDots(){
      const dark = document.body.classList.contains('dark-mode'), paper = dark ? [255, 255, 255] : [17, 17, 17];
      const seed = rgb(document.getElementById('uiColorPicker').value), pink = [240, 78, 160], teal = [22, 178, 190];
      const plain = Math.max(...seed) - Math.min(...seed) < 12; // black and white
      const photo = document.getElementById('backdropPhoto');
      const pixels = photo.classList.contains('on') ? photo.getContext('2d').getImageData(0, 0, photo.width, photo.height).data : null;
      for(const dot of dots){
        const u = dot.homeX / p.width, v = dot.homeY / p.height;
        let color = mix(mix(seed, pink, Math.min(1, Math.max(0, u * 1.25 - v * .75))), teal, Math.min(1, Math.max(0, v * 1.3 + u * .3 - .75)));
        if(plain) color = paper;
        else if(pixels){
          const at = 4 * (Math.min(photo.height - 1, Math.floor(v * photo.height)) * photo.width + Math.min(photo.width - 1, Math.floor(u * photo.width)));
          color = [pixels[at], pixels[at + 1], pixels[at + 2]];
        }
        // Lean toward the ink so dots stay visible on the plain ground.
        dot.color = p.color(...mix(color, paper, dark ? .25 : .12));
      }
    }
    function layDots(){
      const gap = Math.max(22, Math.sqrt(p.width * p.height / 2600));
      dots = [];
      for(let row = 0, y = gap / 2; y < p.height + gap; y += gap * .87, row++)
        for(let x = row % 2 ? gap : gap / 2; x < p.width + gap; x += gap) dots.push({ homeX: x, homeY: y, x, y, vx: 0, vy: 0, lit: 0 });
      colorDots();
    }
    const wake = () => { lastMove = performance.now(); if(!still) p.loop(); };

    p.setup = () => {
      p.createCanvas(innerWidth, innerHeight).elt.setAttribute('aria-hidden', 'true');
      p.pixelDensity(Math.min(2, devicePixelRatio || 1));
      p.noStroke();
      layDots();
      if(still) p.noLoop();
      else { ripples.push({ x: p.width / 2, y: p.height / 2, born: performance.now() }); wake(); }
    };
    p.draw = () => {
      const now = performance.now(), context = p.drawingContext;
      p.clear();
      pointer.x += (pointer.toX - pointer.x) * .16;
      pointer.y += (pointer.toY - pointer.y) * .16;
      pointer.force += (pointer.wanted - pointer.force) * .08;
      ripples = ripples.filter(ripple => now - ripple.born < 1800);
      let moving = 0;
      for(const dot of dots){
        let toX = dot.homeX, toY = dot.homeY, lit = 0;
        const dx = dot.homeX - pointer.x, dy = dot.homeY - pointer.y, distance = Math.hypot(dx, dy) || 1;
        if(distance < REACH){
          const near = (1 - distance / REACH) ** 2 * pointer.force;
          toX += dx / distance * near * PUSH; toY += dy / distance * near * PUSH;
          lit = near;
        }
        for(const ripple of ripples){
          const age = (now - ripple.born) / 1800, rx = dot.homeX - ripple.x, ry = dot.homeY - ripple.y, away = Math.hypot(rx, ry) || 1;
          const band = Math.max(0, 1 - Math.abs(away - age * Math.max(p.width, p.height) * .8) / 90) * (1 - age);
          toX += rx / away * band * 14; toY += ry / away * band * 14;
          lit = Math.max(lit, band * .7);
        }
        dot.vx = (dot.vx + (toX - dot.x) * .08) * .78; dot.vy = (dot.vy + (toY - dot.y) * .08) * .78;
        dot.x += dot.vx; dot.y += dot.vy;
        dot.lit += (lit - dot.lit) * .14;
        moving = Math.max(moving, Math.abs(dot.vx) + Math.abs(dot.vy), Math.abs(lit - dot.lit));
        context.globalAlpha = Math.min(1, .42 + dot.lit * .9);
        p.fill(dot.color);
        p.circle(dot.x, dot.y, 2 + dot.lit * 3.4);
      }
      context.globalAlpha = 1;
      if(!ripples.length && moving < .02 && now - lastMove > 600) p.noLoop();
    };
    p.windowResized = () => { p.resizeCanvas(innerWidth, innerHeight); layDots(); still ? p.redraw() : wake(); };

    addEventListener('pointermove', event => {
      if(pointer.wanted === 0 && pointer.force < .02){ pointer.x = event.clientX; pointer.y = event.clientY; }
      pointer.toX = event.clientX; pointer.toY = event.clientY; pointer.wanted = 1;
      wake();
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { pointer.wanted = 0; wake(); });
    addEventListener('pointerup', event => { if(event.pointerType !== 'mouse'){ pointer.wanted = 0; wake(); } }, { passive: true });
    // A press on the open background sends a ring outward.
    addEventListener('pointerdown', event => {
      if(still || event.target.closest('button, a, input, select, textarea, label, summary, .editor-section, .canvas-wrap')) return;
      ripples = [...ripples.slice(-2), { x: event.clientX, y: event.clientY, born: performance.now() }];
      wake();
    }, { passive: true });
    window.refreshDots = () => { if(!dots.length) return; colorDots(); still ? p.redraw() : wake(); };
    new MutationObserver(window.refreshDots).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(window.refreshDots).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
  }, host);
})();
