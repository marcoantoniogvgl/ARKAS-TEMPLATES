/* ===== física pura (sin DOM) ===== */
const R=0.22,VMAX=12,DT=1/240,ALT=8;
const DIR={'>':[1,0],'<':[-1,0],'^':[0,-1],'v':[0,1]};
const RAMPA={'1':[1,0],'2':[-1,0],'3':[0,-1],'4':[0,1]};   // dirección hacia la que SUBE
const CACHE=new Map();
const esMuro=t=>t==='W'||t==='G';
function buscar(niv,ch){let c=CACHE.get(niv);if(!c){c={};CACHE.set(niv,c);
  niv.m.forEach((f,y)=>[...f].forEach((k,x)=>{(c[k]=c[k]||[]).push({x:x+.5,y:y+.5,k:y*niv.C+x});if(k==='G')(c['*']=c['*']||[]).push({x:x+.5,y:y+.5,k:y*niv.C+x,alto:1})}))}
  return c[ch]||[]}
function celda(niv,x,y,b){
  if(x<0||y<0||x>=niv.C||y>=niv.F)return '.';
  const k=y*niv.C+x;if(b.rotas.has(k))return '.';
  const t=niv.m[y][x];return t==='D'&&b.abierto?'_':t;
}
const MARGEN=.17;
function vecino(niv,b,x,y){   // casilla con suelo más cercana (a menos de MARGEN) cuando el centro está sobre el vacío
  const i=Math.floor(x),j=Math.floor(y);let mejor=null,md=MARGEN;
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;
    const q=celda(niv,i+di,j+dj,b);if(q==='.')continue;
    const qx=Math.max(i+di,Math.min(x,i+di+1)),qy=Math.max(j+dj,Math.min(y,j+dj+1)),d=Math.hypot(x-qx,y-qy);
    if(d<md){md=d;mejor=q}}
  return mejor}
function bajo(niv,b,x,y){const t=celda(niv,Math.floor(x),Math.floor(y),b);if(t!=='.')return t;return vecino(niv,b,x,y)?'#':'.'}
function alturaSuelo(niv,b,x,y){
  const i=Math.floor(x),j=Math.floor(y),t=celda(niv,i,j,b);
  if(t==='.'){const q=vecino(niv,b,x,y);return q&&esMuro(q)?1:0}
  if(esMuro(t))return 1;
  const r=RAMPA[t];if(!r)return 0;
  const fx=x-i,fy=y-j;
  return r[0]===1?fx:r[0]===-1?1-fx:r[1]===-1?1-fy:fy;
}
function nuevaBola(niv){const s=buscar(niv,'S')[0];
  return{x:s.x,y:s.y,vx:0,vy:0,z:0,vz:0,aire:0,sobre:-1,arena:0,crack:new Map(),rotas:new Set(),gemas:new Set(),abierto:false,estado:'quieta',t:0,ax:s.x,ay:s.y}}
function clonar(b){return{...b,rotas:new Set(b.rotas),gemas:new Set(b.gemas),crack:new Map(b.crack)}}
function golpear(b,ang,fuerza){b.vx=Math.cos(ang)*VMAX*fuerza;b.vy=Math.sin(ang)*VMAX*fuerza;b.estado='rodando';b.t=0;b.ax=b.x;b.ay=b.y;b.sobre=-1}
function gemas(b,niv,ev){
  for(const g of buscar(niv,'*')){
    if(b.gemas.has(g.k))continue;
    if((g.alto?b.z>.8:b.z<.5)&&Math.hypot(b.x-g.x,b.y-g.y)<.46){b.gemas.add(g.k);ev.push({k:'gema',x:g.x,y:g.y})}}
}
/* temporizadores: bloques que se agrietan (2 s) y arenas movedizas (3 s) */
function relojes(b,niv,dt,ev){
  const px=Math.floor(b.x),py=Math.floor(b.y),t=celda(niv,px,py,b),id=py*niv.C+px;
  if(b.aire<=0&&b.z<.3&&b.estado!=='cayendo'){
    if(t==='C'&&!b.crack.has(id))b.crack.set(id,0);
    if(t==='A'){b.arena+=dt;if(b.arena>=3&&b.estado!=='hundida'){b.estado='hundida';ev.push({k:'hunde'})}}else b.arena=0;
  }
  for(const [k,v] of b.crack){const n=v+dt;
    if(n>=2){b.crack.delete(k);b.rotas.add(k);ev.push({k:'rompe',i:k%niv.C,j:Math.floor(k/niv.C)})}else b.crack.set(k,n)}
  if(b.estado==='quieta'&&b.aire<=0&&bajo(niv,b,b.x,b.y)==='.'){b.estado='cayendo';ev.push({k:'cae'})}
}
function paso(b,niv,ev){
  if(b.estado!=='rodando')return;
  b.t+=DT;
  const w=niv.v||[0,0];
  relojes(b,niv,DT,ev);if(b.estado!=='rodando')return;
  if(b.aire>0){
    b.vx+=w[0]*1.5*DT;b.vy+=w[1]*1.5*DT;
    b.aire-=DT;b.x+=b.vx*DT;b.y+=b.vy*DT;
    if(b.aire>0)return;
    b.aire=0;b.vx*=.65;b.vy*=.65;b.z=alturaSuelo(niv,b,b.x,b.y);ev.push({k:'aterriza'});
  }
  const px=Math.floor(b.x),py=Math.floor(b.y);
  const suelo=celda(niv,px,py,b);
  const cinta=DIR[suelo];if(cinta){b.vx+=cinta[0]*11*DT;b.vy+=cinta[1]*11*DT}
  const ra=RAMPA[suelo];if(ra){b.vx-=ra[0]*9*DT;b.vy-=ra[1]*9*DT}
  let v=Math.hypot(b.vx,b.vy);
  const vuela=suelo==='.'&&b.z>.3;
  const [c,l]=vuela?[0,0]:suelo==='I'?[.6,.12]:suelo==='A'?[9,2.5]:suelo==='M'?[16,5]:[2.2,.7];
  let nv=Math.max(0,v-(c+l*v)*DT);
  if(v>0){b.vx*=nv/v;b.vy*=nv/v}
  if(nv>.25){const f=suelo==='I'?.3:1;b.vx+=w[0]*f*DT;b.vy+=w[1]*f*DT;nv=Math.hypot(b.vx,b.vy)}
  v=Math.min(nv,VMAX*1.15);if(nv>v){b.vx*=v/nv;b.vy*=v/nv}
  b.x+=b.vx*DT;b.y+=b.vy*DT;
  const cx=Math.floor(b.x),cy=Math.floor(b.y);
  const rc=RAMPA[celda(niv,cx,cy,b)],ate=rc?[cx+rc[0],cy+rc[1]]:null;   // muro al que lleva la rampa
  for(let j=cy-1;j<=cy+1;j++)for(let i=cx-1;i<=cx+1;i++){
    const t=celda(niv,i,j,b);
    if(esMuro(t)||t==='D'){
      if(t!=='D'&&b.z>=.95)continue;
      if(t!=='D'&&ate&&ate[0]===i&&ate[1]===j&&b.z>.5)continue;
      const qx=Math.max(i,Math.min(b.x,i+1)),qy=Math.max(j,Math.min(b.y,j+1));
      const dx=b.x-qx,dy=b.y-qy,d=Math.hypot(dx,dy);
      if(d<R&&d>1e-6){
        const ux=dx/d,uy=dy/d,p=b.vx*ux+b.vy*uy;
        b.x=qx+ux*R;b.y=qy+uy*R;
        if(p<0){b.vx-=1.82*p*ux;b.vy-=1.82*p*uy;if(p<-1)ev.push({k:'muro'})}
      }
    }else if(RAMPA[t]){   // barandillas: a la rampa solo se entra por la parte baja
      const rr=RAMPA[t],horiz=rr[0]!==0;
      for(const Lx of (horiz?[j,j+1]:[i,i+1])){
        const lo=horiz?(rr[0]===1?[i,Lx]:[i+1,Lx]):(rr[1]===1?[Lx,j]:[Lx,j+1]);
        const hi=horiz?(rr[0]===1?[i+1,Lx]:[i,Lx]):(rr[1]===1?[Lx,j+1]:[Lx,j]);
        const sx=(hi[0]-lo[0])*.9,sy=(hi[1]-lo[1])*.9;
        let u=((b.x-lo[0])*sx+(b.y-lo[1])*sy)/(sx*sx+sy*sy);u=Math.max(0,Math.min(1,u));
        if(b.z>u*.9-.1)continue;   // desde la rampa se puede caer por el lateral; desde el suelo no se puede entrar
        const qx=lo[0]+sx*u,qy=lo[1]+sy*u,dx=b.x-qx,dy=b.y-qy,d=Math.hypot(dx,dy);
        if(d<R&&d>1e-6){const ux=dx/d,uy=dy/d,p=b.vx*ux+b.vy*uy;b.x=qx+ux*R;b.y=qy+uy*R;
          if(p<0){b.vx-=1.5*p*ux;b.vy-=1.5*p*uy;if(p<-1)ev.push({k:'muro'})}}
      }
    }else if(t==='B'&&b.z<.5){
      const dx=b.x-i-.5,dy=b.y-j-.5,d=Math.hypot(dx,dy),m=R+.34;
      if(d<m&&d>1e-6){
        const ux=dx/d,uy=dy/d,p=b.vx*ux+b.vy*uy;
        b.x=i+.5+ux*m;b.y=j+.5+uy*m;
        if(p<0){const sal=Math.min(9,Math.max(4.5,-p*1.15));b.vx+=(sal-p)*ux;b.vy+=(sal-p)*uy;ev.push({k:'boing',i,j})}
      }
    }
  }
  const nx=Math.floor(b.x),ny=Math.floor(b.y);
  const aqui=bajo(niv,b,b.x,b.y);
  if(aqui==='.'&&b.z<=.3){b.estado='cayendo';ev.push({k:'cae'});return}   // desde altura la bola vuela y puede aterrizar más allá
  if((aqui==='X'||aqui==='F')&&b.z<.3){b.estado='pinchada';ev.push({k:'pincho',f:aqui});return}
  // altura: la bola sigue la rampa y cae al bajar de un muro
  const G=alturaSuelo(niv,b,b.x,b.y);
  if(b.z-G>.12){b.vz-=22*DT;b.z+=b.vz*DT;if(b.z<=G){if(b.vz<-4)ev.push({k:'baja'});b.z=G;b.vz=0}}else{b.z=G;b.vz=0}
  gemas(b,niv,ev);
  v=Math.hypot(b.vx,b.vy);
  const id=ny*niv.C+nx,centro=Math.hypot(b.x-nx-.5,b.y-ny-.5)<.4;
  if(b.sobre!==id)b.sobre=-1;
  if(centro&&b.sobre!==id&&b.z<.3){
    if(aqui==='J'&&v>.4){b.sobre=id;b.x=nx+.5;b.y=ny+.5;const s=Math.max(2.5,v);b.vx*=s/v;b.vy*=s/v;b.aire=Math.min(.85,.12+.06*s);ev.push({k:'salto',i:nx,j:ny,s});return}
    if(aqui==='T'&&v>.4){b.sobre=id;const s=Math.min(VMAX,Math.max(8.5,v*1.5));b.vx*=s/v;b.vy*=s/v;ev.push({k:'turbo'})}
    if(aqui==='K'){b.sobre=id;if(!b.abierto){b.abierto=true;ev.push({k:'llave'})}}
    if(aqui==='P'||aqui==='Q'){
      const o=buscar(niv,aqui).find(p=>p.k!==id);
      if(o){b.x+=o.x-nx-.5;b.y+=o.y-ny-.5;b.sobre=o.k;ev.push({k:'portal'})}
    }
  }
  const h=buscar(niv,'H')[0],dh=Math.hypot(h.x-b.x,h.y-b.y);
  if(b.z<.3){
    if(dh<.34&&v<6.5){ev.push({k:'hoyo',vx:b.vx,vy:b.vy});b.vx=b.vy=0;b.estado='hoyo';return}
    if(dh<.45){b.vx+=(h.x-b.x)/(dh||1)*7*DT;b.vy+=(h.y-b.y)/(dh||1)*7*DT}
  }
  const enCaida=b.z>G+.01;
  if(!enCaida&&((v<.18&&!DIR[aqui]&&!RAMPA[aqui]&&dh>=.45)||(v<.18&&!DIR[aqui]&&!RAMPA[aqui]&&b.t>6)||b.t>9)){b.vx=b.vy=0;b.estado='quieta';ev.push({k:'para'})}
}

