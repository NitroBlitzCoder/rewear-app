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
  const clamp = (number,min,max) => Math.max(min,Math.min(max,number));
  const travel = () => Math.max(1, walk.offsetHeight - stage.offsetHeight);

  function draw() {
    frame = 0;
    const target = clamp(-walk.getBoundingClientRect().top / travel(),0,1)*(cards.length-1);
    position = position === undefined || reduced.matches || Math.abs(target-position)<.003
      ? target : position + (target-position)*.24;
    current = Math.round(position);
    previous.disabled = current === 0;
    next.disabled = current === cards.length-1;
    const label = `${current+1} / ${cards.length}`;
    if (counter.textContent !== label) counter.textContent = label;
    cards.forEach((card,index)=>{
      const delta = index-position;
      const distance = Math.abs(delta);
      const active = index===current;
      card.toggleAttribute('data-current',active);
      card.inert = !active;
      card.setAttribute('aria-hidden',String(!active));
      itemButtons[index].tabIndex = active ? 0 : -1;
      card.hidden = reduced.matches ? !active : distance>=1.05;
      if (card.hidden || reduced.matches) return;
      const turn = Math.sin(delta*Math.PI/2);
      card.style.transform = `translate3d(${turn*230}px,${turn*155}px,${-distance*315}px) rotateY(${turn*62}deg) rotateZ(${turn*18}deg) scale(${1-distance*.2})`;
      card.style.opacity = String(clamp(1-distance*1.04,0,1));
    });
    if (position !== target) schedule();
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function step(direction) {
    if (cards.length<2) return;
    const index = clamp(current+direction,0,cards.length-1);
    window.scrollTo({
      top:window.scrollY+walk.getBoundingClientRect().top+index/(cards.length-1)*travel(),
      behavior:reduced.matches?'instant':'smooth'
    });
  }

  previous.addEventListener('click',()=>step(-1),listener);
  next.addEventListener('click',()=>step(1),listener);
  stage.addEventListener('keydown',event=>{
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    step(event.key==='ArrowLeft'?-1:1);
  },listener);
  window.addEventListener('scroll',schedule,{...listener,passive:true});
  window.addEventListener('resize',schedule,listener);
  reduced.addEventListener('change',schedule,listener);
  draw();
  return ()=>{
    events.abort();
    cancelAnimationFrame(frame);
  };
}
