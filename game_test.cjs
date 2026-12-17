// Run with node --test game_test.cjs. Exercise the inline game loop without a browser.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const html = readFileSync(__dirname + '/game.html', 'utf8');
const script = html.split('<script>')[1].split('</script>')[0];

function simulate(scenario) {
  const surface = {
    addEventListener() {},
    getContext: () => ({ fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }) })
  };
  const elements = {};
  function element(id) {
    return elements[id] ||= {
      ...surface, handlers:{}, focus(){}, setPointerCapture(){}, hasPointerCapture(){return true;},
      classList:{toggle(){}},
      addEventListener(type, handler){this.handlers[type]=handler;}
    };
  }
  const events = {};
  const env = {
    assert, URL, Image: class {}, window: {addEventListener(type, handler) { events[type]=handler; }, events}, requestAnimationFrame() {},
    document: { getElementById: element, createElement: () => surface }
  };
  // Insert the scenario inside the closure so production code needs no test hooks.
  const setup = `
    function tick(frames=1) {
      for (let i=0; i<frames; i++) updateGame(1/60);
    }
    resetGame();
    return (${scenario})();
  `;
  return runInNewContext(script.replace('})();', setup + '})();'), env, { timeout: 2000 });
}

test('bonbons are random, wait at full life and heal one heart', () => simulate(() => {
  for (const roll of [0.9, 0.105, 0.104]) {
    Math.random = () => roll;
    beginWave(1, 'front');
    boss.x = player.x;
    defeatBoss();
    tick(50);
    assert.equal(pickups.length, roll < 0.105 ? 1 : 0);
  }
  player.hearts = 2;
  tick();
  assert.equal(player.hearts, 3);
  assert.equal(pickups.length, 0);
}));

test('held movement and airborne jump attempts do not accelerate the car', () => simulate(() => {
  const initial = movesLeft;
  keys.right = true;
  tick(60);
  assert.equal(movesLeft, initial-1);
  jumpQueued = true;
  tick();
  jumpQueued = true;
  tick();
  assert.equal(movesLeft, initial-2);
}));

test('cars alternate approaches, clear the wave and drop the next weapon', () => simulate(() => {
  for (let round=1; round<=3; round++) {
    if (round===1) beginWave(1, 'front');
    player.x = round===2 ? 260 : 120;
    tick(55);
    assert.equal(wave, round);
    assert(movesLeft>=7 && movesLeft<=10);
    const count = movesLeft;
    for (let i=0; i<count; i++) {
      keys.right = i%2===0;
      keys.left = !keys.right;
      tick();
    }
    keys.left = keys.right = false;
    assert.equal(car.dir, round===2 ? -1 : 1);
    assert.equal(car.talkTimer, 0);
    player.hearts = 1;
    player.invuln = 4; // Isolate crate effects from incoming guest fire.
    for (let i=0; i<100 && !car.flight; i++) tick();
    assert(car.flight && !boss);
    updateStatusDom();
    assert(lastStatus.startsWith('Driver  /  Sorry Lucy, aeh Lucia'));
    if (round===3) assert.equal(guest.hp,3);
    assert(car.talkTimer > 1);
    assert.equal(pickups[0].kind, 'crate');
    tick(50);
    assert(car.talkTimer > 0 && car.x > 0 && car.x < W);
    if (pickups.length) player.x = pickups[0].x;
    tick();
    assert.equal(player.hearts, 1);
    assert.equal(player.gun, round%3);
    keys.shoot = true;
    tick();
    keys.shoot = false;
    assert.equal(bullets.at(-1).gun, round%3);
    tick(60);
    assert.equal(car, null);
  }
  resetGame();
  assert.equal(player.gun, 0);
  assert.equal(pickups.length, 0);
}));

test('guests take three tennis balls and only award points on defeat', () => simulate(() => {
  beginWave(3, 'front');
  tick(55);
  const hp = boss.hp;
  player.face = -1;
  keys.shoot = true;
  tick();
  keys.shoot = false;
  assert.equal(guns[bullets[0].gun].name, 'TENNIS BALLS');
  assert.equal(bullets[0].w, bullets[0].h);
  tick(20);
  assert.equal(guest.hp,2);
  assert.equal(score,0);
  keys.shoot=true;
  tick(17);
  assert.equal(guest.hp,1);
  assert.equal(score,0);
  tick(12);
  assert.equal(guest, null);
  assert.equal(score, 50);
  assert.equal(boss.hp, hp);
}));

test('coworkers keep firing until defeated and rotate independently', () => simulate(() => {
  beginWave(1, 'front');
  assert.equal(guest, null);
  for (const name of ['KIT', 'NELL', 'BEA', 'JULES', 'PIP', 'KIT']) {
    for (let advance=0; advance<6 && !guest; advance++) {
      defeatBoss();
      tick(wave===FINAL_WAVE ? 121 : 70);
      if (wave===FINAL_WAVE) assert.equal(guest, null);
    }
    assert.equal(boss.title, EMILY.title);
    assert.equal(guest.title, name);
    const gap = nextGuestWave - (loop-1)*FINAL_WAVE - wave;
    assert(gap >= 3 && gap <= 5);
    const color = guest.outfit;
    player.invuln = 10;
    tick(120);
    assert.equal(guest.speech, guest.quote);
    assert.equal(projectiles.filter(p => p.color === color).length, 1);
    const current=guest;
    tick(150);
    assert.equal(guest,current);
    assert.equal(guest.hp,3);
    assert(projectiles.some(p=>p.sender===current && p.life>3.5));
    const emilyShot=projectiles.find(p=>p.sender===boss);
    assert(emilyShot);
    bullets.push({x:guest.x,y:guest.y+10,vx:0,vy:0,w:18,h:10,gun:2,life:1});
    tick();
    assert.equal(guest,null);
    assert.equal(boss.title,EMILY.title);
    assert(projectiles.includes(emilyShot));
  }
  resetGame();
  assert.equal(nextGuestWave, 3);
  assert.equal(guestIndex, 0);
}));

test('the Director draws four distinct sources and changes between loops', () => simulate(() => {
  let last;
  for (let i=0; i<100; i++) {
    const d=createDirector();
    assert.equal(new Set([d.head,d.clothes,d.prop,d.voice]).size,4);
    assert.notEqual(d.head,last);
    assert.equal(d.quote,d.voice.quote);
    assert.equal(d.hair,d.head.hair);
    assert.equal(d.outfit,d.prop.outfit);
    assert(!d.intro.includes('undefined'));
    last=d.head;
  }
}));

test('wave nine defers new guests, pauses traffic and fires paired emails', () => simulate(() => {
  nextGuestWave=9;
  player.invuln=5; // Count both projectiles even if the first reaches Snake.
  movesLeft=1;
  beginWave(9,'front');
  assert.equal(guest,null);
  assert.equal(boss.maxHp,12);
  jumpQueued=true;
  tick(55);
  assert.equal(movesLeft,1);
  movesLeft=0;
  tick(158); // The Director resumes paired shots after the opening rain.
  assert.equal(car,null);
  assert.equal(projectiles.length,2);
  assert.equal(boss.speech,boss.voice.quote);
  defeatBoss();
  assert.equal(projectiles.length,0);
  tick(121);
  assert.equal(wave,1);
  assert.equal(guest.title,'KIT');
  tick(55);
  assert(car);
}));

test('shoot through two complete loops without resetting the player', () => simulate(() => {
  player.gun=2;
  player.hearts=2;
  player.invuln=300;
  Math.random=()=>0.5;
  beginWave(1,'front');
  for (let i=0; i<18; i++) {
    assert.equal(wave,1+i%9);
    assert.equal(!!boss.final,wave===9);
    player.x=180;
    player.face=boss.side==='front'?1:-1;
    keys.shoot=true;
    const before=score;
    for (let frame=0; frame<600 && boss; frame++) tick();
    assert.equal(boss,null);
    assert(score>before);
    keys.shoot=false;
    tick(wave===9 ? 121 : 70);
  }
  assert.equal(loop,3);
  assert.equal(defeated,18);
  assert.equal(wave,1);
  assert.equal(boss.title,EMILY.title);
  assert.equal(player.gun,2);
  assert.equal(player.hearts,2);
  resetGame();
  assert.equal(loop,1);
  assert.equal(defeated,0);
  assert.equal(previousHair,null);
}));

test('fullscreen fallback expands and exits without resetting the fight', () => simulate(async () => {
  beginWave(9, 'front');
  const director = boss;
  let expanded = false;
  cabinet.classList = {
    contains() { return expanded; },
    toggle(name, value) { assert.equal(name, 'expanded'); expanded=value; }
  };
  canvas.focus = () => {};
  fullscreenBtn.setAttribute = () => {};
  cabinet.requestFullscreen = async () => { throw new Error('Fullscreen unavailable'); };
  await toggleFullscreen();
  assert(expanded);
  assert.equal(fullscreenBtn.textContent, 'EXIT FULLSCREEN');
  await toggleFullscreen();
  assert(!expanded);
  assert.equal(fullscreenBtn.textContent, 'FULLSCREEN');
  assert.equal(boss,director);
}));

test('defeating the Director with multiple shots in flight clears all shots safely', () => simulate(() => {
  beginWave(9,'front');
  tick(55);
  boss.hp=1;
  const shot={x:boss.x+5,y:boss.y+12,w:9,h:9,vx:310,life:1,gun:0};
  bullets.push({...shot,x:40},shot);
  tick();
  assert.equal(boss,null);
  assert.equal(bullets.length,0);
  assert.equal(nextWave,1);
  assert.equal(loop,2);
}));

test('high scores save locally, rank the player and survive restart', () => simulate(() => {
  let saved=null;
  window.localStorage={
    getItem:()=>saved,
    setItem:(key,value)=>{ assert.equal(key,bestKey); saved=value; }
  };
  award(1000000);
  assert.equal(readBest(),1000000);
  assert(standings.innerHTML.indexOf('You')<standings.innerHTML.indexOf('Abliterated Large'));
  resetGame();
  award(25);
  assert.equal(score,25);
  assert.equal(personalBest,1000000);
  assert.equal(readBest(),1000000);
  window.localStorage={getItem(){throw Error('disabled')},setItem(){throw Error('disabled')}};
  award(1000000);
  assert.equal(personalBest,1000025);
}));

test('native fullscreen follows browser exit and keeps the game active', () => simulate(async () => {
  let expanded=false;
  cabinet.classList={
    toggle(name,value){ expanded=value; },
    contains(){ return expanded; }
  };
  canvas.focus=()=>{};
  fullscreenBtn.setAttribute=()=>{};
  cabinet.requestFullscreen=async ()=>{
    document.fullscreenElement=cabinet;
    window.events.fullscreenchange();
  };
  document.exitFullscreen=async ()=>{
    document.fullscreenElement=null;
    window.events.fullscreenchange();
  };
  await toggleFullscreen();
  assert(expanded);
  await document.exitFullscreen();
  assert(!expanded);
  await toggleFullscreen();
  await toggleFullscreen();
  assert(!expanded);
  assert.equal(state,'playing');
}));

test('the initial board lists the leader and recorded automated run in order', () => simulate(() => {
  const board=standings.innerHTML;
  let previous=-1;
  for (const name of ['Abliterated Large','Codex','ChadGPT','Klaude','Grokini','You']) {
    const current=board.indexOf(name);
    assert(current>previous);
    previous=current;
  }
  assert(board.includes('Codex<small>Automated run</small><strong>101800</strong>'));
}));

test('a wounded guest and her shots outlast Emily, new waves and the Director', () => simulate(() => {
  player.invuln=100;
  beginWave(3,'front');
  tick(120);
  const kit=guest;
  const shot=projectiles.find(p=>p.sender===kit);
  assert(shot);
  bullets.push({x:kit.x,y:kit.y+10,vx:0,vy:0,w:13,h:13,gun:1,life:1});
  tick();
  assert.equal(kit.hp,1);
  for (let n=3; n<=9; n++) {
    defeatBoss();
    assert.equal(guest,kit);
    if (n===3) assert(projectiles.includes(shot));
    tick(n===9 ? 121 : 70);
    assert.equal(guest,kit);
    assert.equal(guest.hp,1);
  }
  assert.equal(loop,2);
  assert.equal(wave,1);
  assert.equal(guestIndex,1);
  resetGame();
  assert.equal(guest,null);
}));

test('layoff warning matches four rows of falling mail and leaves safe gaps', () => simulate(() => {
  Math.random=()=>0.5;
  player.x=41; // centre of a two-lane gap for this roll
  beginWave(9,'front');
  tick(60);
  updateStatusDom();
  assert(lastStatus.includes('LAYOFF WAVE'));
  const {lanes}=boss.rain;
  assert.equal(new Set(lanes).size,12);
  assert.equal(projectiles.length,0);
  const seen=new Set();
  for(let i=0;i<120;i++) {
    tick();
    for(const p of projectiles) {
      assert(lanes.includes(p.x+p.w/2));
      assert(p.vy>0);
      seen.add(p);
    }
  }
  assert.equal(seen.size,48);
  assert.equal(player.hearts,4);
  assert.equal(boss.rain,null);
  assert.equal(projectiles.length,0);
  player.invuln=12;
  tick(395);
  assert(boss.rain);
  assert(projectiles.some(p=>p.vy));
  defeatBoss();
  assert.equal(projectiles.length,0);
  tick(125);
  assert.equal(wave,1);
  assert.equal(projectiles.length,0);
}));

test('white and red layoff emails deal one and two damage with hit protection', () => simulate(() => {
  for (const roll of [0.8,0.1]) {
    resetGame();
    Math.random=()=>roll;
    beginWave(9,'front');
    tick(60);
    player.x=boss.rain.lanes[1]-player.w/2;
    tick(115);
    assert.equal(player.hearts,roll===0.8?3:2);
    assert(player.invuln>0);
  }
  player.invuln=0;
  player.hearts=1;
  hurtPlayer(0,2);
  assert.equal(player.hearts,0);
  assert.equal(state,'gameover');
}));

test('engine, layoff alarm and row pings schedule on the sound effects channel and mute', () => simulate(() => {
  const tones=[];
  const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
  audio.sfxGain={};
  audio.noiseBuf={};
  audio.ctx={
    currentTime:10,
    createGain(){return {gain:param,connect(dest){assert.equal(dest,audio.sfxGain)}}},
    createOscillator(){return {frequency:param,connect(){},stop(){},start(t){tones.push(t)}}},
    createBufferSource(){return {connect(){},start(){},stop(){}}},
    createBiquadFilter(){return {frequency:param,connect(){}}}
  };
  sfx('engine');
  assert.equal(tones.length,3);
  assert(Math.max(...tones)<11);
  tones.length=0;
  sfx('layoff');
  assert.equal(tones.length,8);
  for(let row=0;row<4;row++) sfx('mailRain',row);
  assert.equal(tones.length,17);
  audio.muted=true;
  sfx('engine');
  sfx('layoff');
  sfx('mailRain',0);
  assert.equal(tones.length,17);
}));

test('the moving car fades the riff in, plays through impact and restores the soundtrack', () => simulate(() => {
  const tones=[];
  const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},
    setTargetAtTime(value){this.value=value;}};
  audio.sfxGain={};
  audio.musicGain={gain:{...param,value:0.8}};
  audio.ctx={
    state:'running',currentTime:1,
    createGain(){return {gain:{...param},connect(out){this.out=out;}}},
    createOscillator(){return {frequency:param,connect(){},stop(){},start(t){tones.push(t)}}}
  };
  for (const dir of [-1,1]) {
    const x=dir>0?-52:W+52;
    car={dir,x,impactX:x+dir*300,runUp:300,flight:null,talkTimer:0};
    updateCarMusic(car);
    const amp=car.amp;
    assert.equal(amp.out,audio.sfxGain);
    assert(amp.gain.value<0.2);
    const intro=tones.length;
    assert(intro>0);
    for(let i=0;i<60;i++){
      audio.ctx.currentTime+=1/60;
      car.x+=dir*5;
      const before=amp.gain.value;
      updateCarMusic(car);
      assert(amp.gain.value>before);
    }
    assert(amp.gain.value>1);
    assert(audio.musicGain.gain.value<0.4);
    car.flight={};
    car.talkTimer=1;
    const atImpact=tones.length;
    for(let i=0;i<50;i++){
      audio.ctx.currentTime+=1/60;
      updateCarMusic(car);
    }
    assert(tones.length>atImpact && atImpact>intro);
    car.talkTimer=0;
    car.x=dir>0?W:0;
    updateCarMusic(car);
    assert(amp.gain.value<0.7);
    audio.muted=true;
    const count=tones.length;
    audio.ctx.currentTime+=1;
    updateCarMusic(car);
    assert.equal(tones.length,count);
    resetGame();
    assert.equal(amp.gain.value,0);
    assert.equal(audio.musicGain.gain.value,0.8);
    audio.muted=false;
  }
}));

test('two thumbs can move, shoot, swipe to jump and slide to turn independently', () => simulate(() => {
  audio.muted=true;
  const finger=(pointerId,clientY=100)=>({pointerId,clientY,pointerType:'touch',button:0,preventDefault(){}});
  controls.right.handlers.pointerdown(finger(1));
  controls.shoot.handlers.pointerdown(finger(2));
  tick();
  assert.equal(player.face,1);
  assert(player.x>118 && bullets.length===1);
  controls.shoot.handlers.pointermove(finger(2,60));
  tick();
  assert(player.vy<0);
  document.elementFromPoint=()=>controls.left;
  controls.right.handlers.pointermove(finger(1));
  tick(12);
  assert.equal(player.face,-1);
  assert(bullets.some(b=>b.vx<0));
  controls.right.handlers.pointercancel(finger(1));
  assert(touch.shoot && !touch.left && !touch.right);
  controls.shoot.handlers.lostpointercapture(finger(2));
  assert(!touch.shoot);
  controls.jump.handlers.pointerdown(finger(3));
  window.events.blur();
  assert(!jumpQueued && pointers.size===0);
}));

test('quick fire taps survive between frames and tapping the arena jumps', () => simulate(() => {
  audio.muted=true;
  const tap={pointerId:1,button:0,pointerType:'touch',preventDefault(){}};
  controls.shoot.handlers.pointerdown(tap);
  controls.shoot.handlers.pointerup(tap);
  tick(15);
  assert.equal(bullets.length,1);
  canvas.handlers.pointerdown(tap);
  tick();
  assert(player.vy<0);
}));

test('analytics distinguishes restarts, active time and exits', () => simulate(() => {
  const reports = [];
  globalThis.location = new URL('https://games.because-security.com/play?private=1');
  globalThis.fetch = async (_, options) => reports.push(JSON.parse(options.body));
  state = 'title';
  startGame(false);
  startGame(false);
  tick(30);
  startGame(true);
  window.events.pagehide({persisted:true});
  window.events.pagehide({persisted:false});
  assert.deepEqual(reports.filter(e => e.event === 'start').map(e => e.run), [1,2]);
  const exits = reports.filter(e => e.event === 'exit');
  assert.deepEqual(exits.map(e => e.duration_ms), [500,0]);
  assert.equal(exits[0].restart, true);
  assert.equal(exits[0].session, exits[1].session);
  assert.equal(exits[1].run, 2);
  assert.equal(exits[1].hearts, 4);
  assert.equal(exits[1].path, '/play');
}));

test('link reports omit queries, fragments, external and cancelled clicks', () => simulate(() => {
  const reports = [];
  globalThis.location = new URL('https://games.because-security.com/play');
  globalThis.Blob = class { constructor(parts) { this.body = parts[0]; } };
  globalThis.navigator = {sendBeacon(url, blob) {
    reports.push(JSON.parse(blob.body));
    return true;
  }};
  function click(href, button=0, defaultPrevented=false) {
    const type = button ? 'auxclick' : 'click';
    window.events[type]({type, button, defaultPrevented, target:{closest:()=>({href})}});
  }
  click('/report-card.md?private=1#test');
  click('/llms.txt', 1);
  click('/llms.txt', 2);
  click('/llms.txt', 0, true);
  click('https://example.org/');
  assert.deepEqual(reports.map(e => e.target), ['/report-card.md','/llms.txt']);
  assert.ok(reports.every(e => e.event === 'link_click'));
}));
