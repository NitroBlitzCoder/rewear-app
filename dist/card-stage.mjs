export function mountCardStage(walk) {
  if (!walk) return;
  const stage = walk.querySelector('.card-stage');
  const cards = [...stage.querySelectorAll('.card-object')];
  const itemButtons = cards.map(card=>card.querySelector('button'));
  const [previous,next] = stage.querySelectorAll('.stage-arrow');
  const counter = stage.querySelector('.stage-position');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  const listener = {signal:events.signal};
  let frame = 0;
  let current = 0;
  let position;
  let previousTime;
  let idleTimer;
  const clamp = (number,min,max) => Math.max(min,Math.min(max,number));
  const travel = () => Math.max(1, walk.offsetHeight - stage.offsetHeight);

  function draw(time = performance.now()) {
    frame = 0;
    const elapsed = previousTime === undefined ? 16 : Math.min(36, time-previousTime);
    previousTime = time;
    const target = clamp(-walk.getBoundingClientRect().top / travel(),0,1)*(cards.length-1);
    position = position === undefined || reduced.matches || Math.abs(target-position)<.003
      ? target : position + (target-position)*(1-Math.exp(-elapsed/82));
    current = Math.round(position);
    previous.disabled = current === 0;
    next.disabled = current === cards.length-1;
    const label = `${current+1} / ${cards.length}`;
    if (counter.textContent !== label) counter.textContent = label;
    const spacing = Math.min(345, stage.clientWidth*.62);
    cards.forEach((card,index)=>{
      const delta = index-position;
      const distance = Math.abs(delta);
      const active = index===current;
      card.toggleAttribute('data-current',active);
      card.inert = !active;
      card.setAttribute('aria-hidden',String(!active));
      itemButtons[index].tabIndex = active ? 0 : -1;
      card.hidden = reduced.matches ? !active : delta < -1.2 || delta > 3.8;
      if (card.hidden || reduced.matches) return;
      const entering = delta >= 0;
      const x = entering ? delta*spacing : delta*spacing*.91;
      const y = entering ? -97*(1-Math.exp(-distance*.66)) : -distance*88;
      const z = entering ? -distance*245 : -distance*90 + Math.sin(Math.min(distance,1)*Math.PI)*63;
      const yaw = (entering ? -39 : 64)*Math.tanh(distance*.83);
      const roll = (entering ? 17 : -18)*Math.tanh(distance*.71);
      card.style.transform = `translate3d(${x}px,${y}px,${z}px) rotateY(${yaw}deg) rotateZ(${roll}deg)`;
      card.style.opacity = String(entering ? clamp((4.05-distance)/1.12,0,1) : clamp(1-distance*.9,0,1));
    });
    if (position !== target) schedule();
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function scrollToCard(index) {
    window.scrollTo({
      top:window.scrollY+walk.getBoundingClientRect().top+index/(cards.length-1)*travel(),
      behavior:reduced.matches?'instant':'smooth'
    });
  }

  function settle() {
    if (reduced.matches || cards.length<2 || document.querySelector('dialog[open]')) return;
    const offset = -walk.getBoundingClientRect().top;
    const span = travel();
    // Leave the rest of the page free-scrolling.
    if (offset <= 0 || offset >= span) return;
    const stride = span/(cards.length-1);
    const nearest = Math.round(offset/stride);
    if (Math.abs(offset-nearest*stride)>2) scrollToCard(nearest);
  }

  function step(direction) {
    if (cards.length>1) scrollToCard(clamp(current+direction,0,cards.length-1));
  }

  previous.addEventListener('click',()=>step(-1),listener);
  next.addEventListener('click',()=>step(1),listener);
  stage.addEventListener('keydown',event=>{
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    step(event.key==='ArrowLeft'?-1:1);
  },listener);
  if ('onscrollend' in document) {
    document.addEventListener('scrollend',settle,listener);
    window.addEventListener('scroll',schedule,{...listener,passive:true});
  } else {
    window.addEventListener('scroll',()=>{
      schedule();
      clearTimeout(idleTimer);
      idleTimer = setTimeout(settle,160);
    },{...listener,passive:true});
  }
  window.addEventListener('resize',schedule,listener);
  reduced.addEventListener('change',schedule,listener);
  draw();
  return ()=>{
    events.abort();
    cancelAnimationFrame(frame);
    clearTimeout(idleTimer);
  };
}
