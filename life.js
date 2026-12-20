/* Original character art: each state is an individual transparent sprite.
   Animation is deliberately calm and never modifies persistent farm progress. */
const livingKinds=new Set(['cow','hen','horse','dog','fish']);
const livingNames={cow:'cow',hen:'hen',horse:'horse',dog:'puppy',fish:'goldfish',girl:'Neya'};
const posePath=(kind,pose)=>'assets/living/'+kind+'-'+pose+'.webp';
function lifeImage(kind,pose,extra=''){
 return '<img class="life-sprite pose-'+pose+' '+extra+'" src="'+posePath(kind,pose)+'" alt="" draggable="false" data-kind="'+kind+'" data-pose="'+pose+'">';
}
function adultPose(a,k){return page==='bedtime'||(state.phase===2&&a.lastFed===state.day)?'sleep':a.lastFed===state.day&&a.lastCollected!==state.day?'eat':'happy'}
function girlPose(){return page==='play'&&success?'happy':state.phase===2||page==='bedtime'?'sleep':'guide'}
function quizPose(item){if(!success)return 'happy';if(/sleep|rest|good night|before bed/i.test(item.question+' '+item.success))return 'sleep';if(/hungry|feed|eat|food|breakfast/i.test(item.question))return 'eat';return 'happy'}
function girlActor(){
 const pose=girlPose();
 return '<button class="farmgirl girl-actor" data-act="pet:girl" aria-label="Say hello to Neya">'+lifeImage('girl',pose)+'</button>';
}
function mapFriend(id,kind,pose,x,y,w,mx,my,art='',label=''){
 return '<button class="map-friend friend-'+kind+'" style="--px:'+x+'%;--py:'+y+'%;--pw:'+w+'%;--mx:'+mx+'%;--my:'+my+'%" data-act="'+(id.startsWith('animal:')?'visit:animals:'+id.split(':')[1]:'pet:'+id)+'" aria-label="'+esc(label||'Say hello to '+livingNames[kind])+'">'+(art||lifeImage(kind,pose))+'</button>';
}
function livingScene(night=false){
 const pose=night||state.phase===2?'sleep':'happy';
 // Only three visible friends in the main scene; all owned animals remain in the farm.
 const dogPose=pose==='sleep'?'sleep':state.phase===0&&getProgress('home')>=1?'eat':'happy';
 let actors=mapFriend('dog','dog',dogPose,59,90,9.5,53,94);
 if(!night){
  const spots={cow:[68,65,12,67,65],horse:[80,71,12,83,71]};
  for(const type of ['cow','horse']){
   const a=state.farm.animals.find(a=>a.type===type);if(!a)continue;
   const k=animalKinds[a.type],adult=a.growth>=k.days,name=adult?k.name:k.baby;
   actors+=mapFriend('animal:'+a.id,k.adult,adultPose(a,k),...spots[type],adult?'':cellArt(k.babyCell),'Say hello to '+name);
  }
 }
 return '<div class="living-scene '+(night?'sleeping-scene':'')+'" aria-label="Your little farm friends">'+actors+'</div>';
}
const petTimers=new WeakMap();
function lifeAction(action,target){
 if(!action.startsWith('pet:'))return false;
 if(modal)return true;
 const parts=action.split(':'),actor=target||Array.from(document.querySelectorAll('button[data-act]')).find(b=>b.dataset.act===action);
 if(!actor)return true;
 const img=actor.querySelector('img.life-sprite');
 const original=img?.dataset.pose,kind=img?.dataset.kind||parts[1];
 let name=livingNames[kind]||'little friend';if(kind==='dog'||kind==='fish'){discover(kind);bondCare(kind);save();}
 if(parts[1]==='animal'){
  const a=state.farm.animals.find(a=>a.id===Number(parts[2]));if(a){const k=animalKinds[a.type];name=(a.growth>=k.days?k.name:k.baby).toLowerCase()}
 }
 const old=petTimers.get(actor);if(old)clearTimeout(old);
 actor.classList.remove('petting');void actor.offsetWidth;actor.classList.add('petting');
 if(img&&!['sleep'].includes(original)){img.src=posePath(kind,'happy')}
 actor.querySelector('.pet-heart')?.remove();
 const heart=document.createElement('span');heart.className='pet-heart';heart.textContent=original==='sleep'?'💤':'♡';heart.setAttribute('aria-hidden','true');actor.appendChild(heart);
 announce(original==='sleep'?'Sweet dreams, '+name+'!':kind==='girl'?'Hello, little farmer!':'Hello, '+name+'!');
 if(state.voice)speak(original==='sleep'?'Sweet dreams, '+name+'!':kind==='girl'?'Hello, little farmer!':'Hello, '+name+'!');
 petTimers.set(actor,setTimeout(()=>{actor.classList.remove('petting');heart.remove();if(img&&original)img.src=posePath(kind,original);petTimers.delete(actor)},1700));
 return true;
}
function preloadLife(){
 if(typeof Image==='undefined')return;
 for(const k of ['girl',...livingKinds])for(const p of [k==='girl'?'guide':'eat','happy','sleep']){const img=new Image();img.src=posePath(k,p)}
}
