import Phaser from 'phaser';
import './style.css';

const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(6,'0');
const clock = s => [Math.floor(s/60),Math.floor(s%60)].map(n=>String(n).padStart(2,'0')).join(':');
const rand = Phaser.Math.FloatBetween;
const clamp = Phaser.Math.Clamp;
let best = 0;
try { best = Number(localStorage.getItem('neon-survivor-best')) || 0; } catch {}
$('best').textContent=pad(best);

class Arena extends Phaser.Scene {
  create(){
    this.bg=this.add.graphics();
    this.draw=this.add.graphics();
    this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');
    this.input.keyboard.on('keydown',e=>{
      if(e.repeat || e.target?.tagName==='BUTTON' && e.code==='Space')return;
      if(['KeyP','Escape'].includes(e.code))this.toggle();
      if(e.code==='KeyR' && ['over','paused'].includes(this.mode))this.reset();
      if(e.code==='Enter' && e.target?.tagName!=='BUTTON' && this.mode==='over')this.reset();
    });
    this.input.on('pointerdown',p=>{
      if(!['ready','play'].includes(this.mode))return;
      this.stick={x:p.x,y:p.y,id:p.id};
    });
    this.input.on('pointerup',()=>this.stick=null);
    this.input.on('gameout',()=>this.stick=null);
    this.scale.on('resize',()=>this.resizeArena());
    $('pause').onclick=()=>this.toggle();
    $('action').onclick=()=>this.mode==='over'?this.reset():this.toggle();
    $('restart').onclick=()=>this.reset();
    document.addEventListener('visibilitychange',()=>{if(document.hidden && this.mode==='play')this.toggle()});
    window.addEventListener('blur',()=>{if(this.mode==='play')this.toggle()});
    this.resizeArena();this.reset();
  }
  resizeArena(){
    const {width:w,height:h}=this.scale;
    if(this.player){
      for(const p of [this.player,...this.enemies,...this.energy]){p.x*=w/this.w;p.y*=h/this.h}
      this.stick=null;
    }
    this.w=w;this.h=h;this.unit=clamp(Math.min(w,h)/480,.75,1.1);
    const g=this.bg.clear();g.fillStyle(0x091225).fillRect(0,0,w,h);
    const step=42;
    g.lineStyle(1,0x203b58,.36);
    for(let x=w/2%step;x<w;x+=step)g.lineBetween(x,0,x,h);
    for(let y=h/2%step;y<h;y+=step)g.lineBetween(0,y,w,y);
    for(let i=0;i<w*h/2700;i++)g.fillStyle(0x82baff,rand(.12,.55)).fillCircle(rand(0,w),rand(0,h),rand(.4,1.25));
    for(let j=0;j<13;j++)g.lineStyle(5,0x020718,.035*(13-j)).strokeRect(j*5,j*5,w-j*10,h-j*10);
  }
  reset(){
    this.mode='ready';this.elapsed=0;this.points=0;this.hp=3;this.invuln=0;this.spawnIn=2;this.stick=null;this.fx=[];
    this.player={x:this.w/2,y:this.h/2,a:-Math.PI/2};
    this.energy=[];this.enemies=[];
    for(const [x,y] of [[.16,.28],[.37,.17],[.69,.23],[.87,.41],[.29,.58],[.62,.68],[.81,.83],[.18,.85]])this.energy.push({x:x*this.w,y:y*this.h,phase:rand(0,7)});
    for(const [x,y] of [[.09,.55],[.28,.33],[.76,.12],[.91,.69],[.45,.87]])this.enemy(x*this.w,y*this.h);
    $('overlay').hidden=true;$('hint').hidden=false;$('pause').disabled=false;
    this.updateHud();document.activeElement?.blur();
  }
  enemy(x,y){this.enemies.push({x,y,phase:rand(0,7),speed:rand(.85,1.15)})}
  spawn(){
    let x,y;
    for(let i=0;i<12;i++){
      const side=Phaser.Math.Between(0,3);
      x=side<2?(side===0?-18:this.w+18):rand(0,this.w);
      y=side>=2?(side===2?-18:this.h+18):rand(0,this.h);
      if(Math.hypot(x-this.player.x,y-this.player.y)>140)break;
    }
    this.enemy(x,y);
  }
  updateHud(){
    this.score=Math.floor(this.elapsed)*10+this.points;
    $('score').textContent=pad(this.score);$('time').textContent=clock(this.elapsed);
    [...$('lives').children].forEach((el,i)=>el.classList.toggle('lost',i>=this.hp));
    $('lives').setAttribute('aria-label',`${this.hp} lives`);
    if(this.score>best){best=this.score;$('best').textContent=pad(best);try{localStorage.setItem('neon-survivor-best',String(best))}catch{}}
  }
  toggle(){
    if(this.mode==='over')return;
    if(this.mode==='paused'){
      this.mode=this.previous;$('overlay').hidden=true;$('hint').hidden=this.mode!=='ready';document.activeElement?.blur();
    }else{this.previous=this.mode;this.show(false)}
  }
  show(over){
    this.mode=over?'over':'paused';this.stick=null;
    $('hint').hidden=true;$('overlay').hidden=false;$('restart').hidden=over;
    $('pause').disabled=over;$('status').textContent=over?'SIGNAL LOST':'SYSTEM STANDBY';
    $('title').textContent=over?'GAME OVER':'PAUSED';
    $('result').textContent=`${pad(this.score)} PTS  ·  ${clock(this.elapsed)}`;
    $('action').textContent=over?'PLAY AGAIN':'RESUME';$('action').focus({preventScroll:true});
  }
  burst(p,color,count){
    for(let i=0;i<count;i++){
      const a=rand(0,Math.PI*2),v=rand(35,160);
      this.fx.push({x:p.x,y:p.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rand(.2,.55),color});
    }
  }
  update(time,delta){
    if(this.mode==='paused'||this.mode==='over')return;
    const dt=Math.min(delta/1000,.04),t=time/1000,u=this.unit,p=this.player,k=this.keys;
    let dx=Number(k.D.isDown||k.RIGHT.isDown)-Number(k.A.isDown||k.LEFT.isDown),dy=Number(k.S.isDown||k.DOWN.isDown)-Number(k.W.isDown||k.UP.isDown);
    const pointer=this.input.activePointer;
    if(this.stick && pointer.isDown && pointer.id===this.stick.id){
      dx=pointer.x-this.stick.x;dy=pointer.y-this.stick.y;
      if(Math.hypot(dx,dy)<6)dx=dy=0;
    }else this.stick=null;
    const length=Math.hypot(dx,dy);
    if(length){
      this.mode='play';$('hint').hidden=true;p.a=Math.atan2(dy,dx);
      const speed=245*u*dt/length;
      p.x=clamp(p.x+dx*speed,15*u,this.w-15*u);p.y=clamp(p.y+dy*speed,15*u,this.h-15*u);
      this.fx.push({x:p.x-Math.cos(p.a)*12*u,y:p.y-Math.sin(p.a)*12*u,vx:rand(-15,15)-Math.cos(p.a)*45,vy:rand(-15,15)-Math.sin(p.a)*45,life:.22,color:0x35eaff});
    }
    if(this.mode==='play'){
      this.elapsed+=dt;this.invuln-=dt;this.spawnIn-=dt;
      if(this.spawnIn<=0){if(this.enemies.length<36)this.spawn();this.spawnIn=Math.max(.65,2.5-this.elapsed*.025)}
      for(const e of this.energy){
        if(Math.hypot(e.x-p.x,e.y-p.y)<22*u){
          this.points+=100;this.burst(e,0xffda62,14);
          for(let i=0;i<20;i++){
            e.x=rand(25,this.w-25);e.y=rand(35,this.h-25);
            if(Math.hypot(e.x-p.x,e.y-p.y)>100 && this.energy.every(o=>o===e||Math.hypot(e.x-o.x,e.y-o.y)>38))break;
          }
        }
      }
      for(const e of this.enemies){
        const a=Math.atan2(p.y-e.y,p.x-e.x)+Math.sin(t*2+e.phase)*.28;
        const speed=(54+Math.min(115,this.elapsed*1.35))*u*e.speed*dt;
        e.x+=Math.cos(a)*speed;e.y+=Math.sin(a)*speed;
        for(const o of this.enemies){
          if(o===e)continue;
          const x=e.x-o.x,y=e.y-o.y,d=Math.hypot(x,y);
          if(d>0&&d<26*u){const push=(26*u-d)*.45;e.x+=x/d*push;e.y+=y/d*push}
        }
        if(this.invuln<=0&&Math.hypot(e.x-p.x,e.y-p.y)<20*u){
          this.hp--;this.invuln=1.5;this.burst(p,0xff427e,25);
          e.x-=Math.cos(a)*90;e.y-=Math.sin(a)*90;
          this.cameras.main.shake(120,.004);
        }
      }
      for(const f of this.fx){f.x+=f.vx*dt;f.y+=f.vy*dt;f.life-=dt}
      this.fx=this.fx.filter(f=>f.life>0);
      this.updateHud();
    }
    this.renderWorld(t,length);
    if(this.hp<=0)this.show(true);
  }
  renderWorld(t,moving){
    const g=this.draw.clear(),u=this.unit,p=this.player;
    const glow=(x,y,r,c)=>{for(let j=5;j>=1;j--)g.fillStyle(c,.035*(6-j)).fillCircle(x,y,r*j/5)};
    const shape=(x,y,a,points,fill,line,weight=2)=>{
      const c=Math.cos(a)*u,s=Math.sin(a)*u;
      const pts=points.map(([dx,dy])=>({x:x+dx*c-dy*s,y:y+dx*s+dy*c}));
      g.fillStyle(fill).fillPoints(pts,true);if(line)g.lineStyle(weight*u,line).strokePoints(pts,true);
    };
    for(const f of this.fx)g.fillStyle(f.color,Math.min(1,f.life*4)).fillCircle(f.x,f.y,2.4*u*f.life*2.5);
    for(const e of this.energy){
      const pulse=Math.sin(t*3+e.phase),r=8+pulse;
      glow(e.x,e.y,(24+pulse*3)*u,0xffbd28);
      shape(e.x,e.y,0,[[0,-r],[r*.78,0],[0,r],[-r*.78,0]],0xffc438,0xffed93,1.7);
      g.fillStyle(0xfff9d8).fillCircle(e.x,e.y,2.5*u);
    }
    for(const e of this.enemies){
      const a=Math.atan2(p.y-e.y,p.x-e.x);
      glow(e.x,e.y,27*u,0xff185e);
      shape(e.x,e.y,a,[[14,0],[3,11],[-10,9],[-6,0],[-10,-9],[3,-11]],0x551735,0xff427e,2.3);
      shape(e.x,e.y,a,[[7,0],[-2,4],[-2,-4]],0xff739a);
    }
    glow(p.x,p.y,38*u,0x00dfff);
    if(this.invuln>0)g.lineStyle(2,0x72faff,.5+.45*Math.sin(t*20)).strokeCircle(p.x,p.y,24*u);
    if(this.mode==='ready')g.lineStyle(1,0x4df7ff,.33).strokeCircle(p.x,p.y,(30+Math.sin(t*3)*3)*u);
    shape(p.x,p.y,p.a,[[-7,-5],[-(moving?24:16)-Math.sin(t*25)*3,0],[-7,5]],0x21caff);
    shape(p.x,p.y,p.a,[[18,0],[-13,13],[-8,0],[-13,-13]],0x0c647d,0x50faff,2.5);
    shape(p.x,p.y,p.a,[[13,0],[-7,7],[-4,0],[-7,-7]],0xe6ffff);
    if(this.stick){
      const s=this.stick,q=this.input.activePointer,a=Math.atan2(q.y-s.y,q.x-s.x),d=Math.min(35,Math.hypot(q.x-s.x,q.y-s.y));
      g.lineStyle(2,0x94edff,.4).strokeCircle(s.x,s.y,40);g.fillStyle(0x94edff,.4).fillCircle(s.x+Math.cos(a)*d,s.y+Math.sin(a)*d,15);
    }
  }
}

new Phaser.Game({type:Phaser.AUTO,parent:'game',backgroundColor:'#091225',scale:{mode:Phaser.Scale.RESIZE,width:'100%',height:'100%'},scene:Arena,render:{antialias:true},audio:{noAudio:true}});
if(import.meta.env.PROD && 'serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(error=>console.warn('Offline registration failed',error));
}
