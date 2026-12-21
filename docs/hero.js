import {icon} from './icons.js';

// Posições fechada e aberta de cada peça em relação ao palco quadrado.
// Cada posição define centro X/Y, largura, altura e inclinação em graus.
const ingredients = [
  ['topo',    [ 0, 20, 94, 37, -1],  [ 0, -7,71,25,-2]],
  ['bacon',   [ 0, 37,101, 17,  1],  [-2, 16,77,10, 2]],
  ['cebola',  [-1, 44, 91, 14, -2],  [ 2, 28,69, 8,-3]],
  ['cheddar', [ 0, 51, 99, 22, -1],  [-1, 41,75,13, 1]],
  ['carne',   [ 0, 58, 99, 25,  0],  [ 1, 58,76,16,-2]],
  ['tomate',  [ 1, 68, 94, 16,  1],  [ 0, 74,71,10, 2]],
  ['alface',  [-1, 76,104, 21, -1],  [-2, 88,79,12,-2]],
  ['base',    [ 0, 85, 94, 26,  0],  [ 0,105,73,17, 0]]
];
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
const weakDevice=navigator.connection?.saveData || navigator.deviceMemory<=2 || navigator.hardwareConcurrency<=2;
function pose([x,y,width,height,tilt]){
  return 'translate3d('+x+'%,'+(y-50)+'%,0) rotate('+tilt+'deg) scale('+width/100+','+height/100+')';
}
function movement(closed,open,i){
  const floated=open.slice();
  floated[0]+=Math.sin(i*4)*1.2;
  floated[1]+=Math.cos(i*2.3)*.8;
  floated[4]+=Math.sin(i+1)*1.45;
  const frame=(offset,values,easing='cubic-bezier(.45,0,.28,1)')=>({offset,transform:pose(values),easing});
  return [frame(0,closed), frame(.13+i*.008,closed),frame(.39+i*.007,open),
          frame(.535+i*.006,floated),frame(.64+i*.006,open,'cubic-bezier(.6,0,.3,1)'),
          frame(.90-i*.006,closed),frame(1,closed)];
}
export function animateBurger(){
  const hero=document.getElementById('hero');
  const stage=hero.querySelector('.stage');
  const stack=hero.querySelector('.stack');
  const control=hero.querySelector('.motion-toggle');
  const depth=hero.querySelector('.depth');
  const embers=hero.querySelector('.embers');
  const staticOnly=()=>reduceMotion.matches||weakDevice||!Element.prototype.animate;
  let layers=[];
  let loading=false,failed=false;
  function loadLayers(){
    if(loading||layers.length||failed)return;
    loading=true;
    layers=ingredients.map(([asset,closed],i)=>{
    const piece=new Image();
    piece.src='./assets/brasa-'+asset+'.webp';
    piece.alt='';piece.draggable=false;piece.decoding='async';
    piece.fetchPriority='high';
    piece.className='ingredient';
    piece.style.transform=pose(closed);
    piece.style.zIndex=ingredients.length-i;
    stack.append(piece);
    return piece;
    });
    Promise.all(layers.map(image=>image.decode())).then(()=>{
      loading=false;ready=true;update();
    }).catch(()=>{
      failed=true;loading=false;
      for(const image of layers)image.remove();
      layers=[];update();
    });
  }
  const poster=new Image();
  poster.className='poster';poster.alt='';poster.draggable=false;
  stack.append(poster);
  const anims=[];
  let paused=false,visible=true,ready=false;
  function update(){
    const staticMode=staticOnly()||failed;
    if(staticMode&&!poster.hasAttribute('src'))poster.src='./assets/brasa-montado.webp';
    poster.hidden=!staticMode;
    stack.classList.toggle('poster-mode',staticMode);
    stack.classList.toggle('ready',staticMode||ready);
    if(!staticMode)loadLayers();
    const run=!staticMode&&!paused&&visible&&ready&&!document.hidden;
    stage.classList.toggle('still',staticMode);
    hero.classList.toggle('quiet',!run);
    control.hidden=staticMode||!ready;
    control.innerHTML=icon(paused?'play':'pause',17);
    control.setAttribute('aria-label',paused?'Reproduzir animação':'Pausar animação');
    if(staticMode){
      for(const anim of anims)anim.cancel();
      anims.length=0;
    }else if(run&&!anims.length){
      for(const [i,image] of layers.entries()){
        const [,closed,open]=ingredients[i];
        anims.push(image.animate(movement(closed,open,i),{duration:8000,iterations:Infinity}));
      }
    }
    for(const anim of anims)run?anim.play():anim.pause();
    if(!run)depth.style.transform='';
  }
  if(!weakDevice){
    for(let i=0;i<15;i++){
      const ember=document.createElement('i');
      ember.style.cssText='left:'+((i*37)%111-6)+'%;bottom:'+(8+i*23%62)+'%;animation-delay:-'+i*.61+'s;animation-duration:'+(3+i%5*.68)+'s';
      embers.append(ember);
    }
  }
  control.addEventListener('click',()=>{paused=!paused;update()});
  if(matchMedia('(pointer:fine)').matches){
    stage.addEventListener('pointermove',event=>{
      if(hero.classList.contains('quiet'))return;
      const rect=stage.getBoundingClientRect();
      const x=(event.clientX-rect.left)/rect.width-.5;
      const y=(event.clientY-rect.top)/rect.height-.5;
      depth.style.transform='translate3d('+x*13+'px,'+y*9+'px,0) rotate('+x*1.3+'deg)';
    });
    stage.addEventListener('pointerleave',()=>{depth.style.transform=''});
  }
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()});
  observer.observe(hero);
  document.addEventListener('visibilitychange',update);
  reduceMotion.addEventListener('change',update);
  update();
}

