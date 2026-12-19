/* Persistent, gentle farm simulation. All currency is imaginary. */
const cropKinds={
 carrot:{name:'Carrot',icon:'🥕',days:3,cost:4,reward:9,cell:[0,0],regrow:0},
 tomato:{name:'Tomato',icon:'🍅',days:4,cost:6,reward:13,cell:[1,0],regrow:2},
 strawberry:{name:'Strawberry',icon:'🍓',days:4,cost:7,reward:15,cell:[2,0],regrow:2},
 pumpkin:{name:'Pumpkin',icon:'🎃',days:5,cost:8,reward:20,cell:[3,0],regrow:0},
 corn:{name:'Corn',icon:'🌽',days:4,cost:6,reward:14,cell:[0,1],regrow:0},
 lettuce:{name:'Lettuce',icon:'🥬',days:2,cost:3,reward:7,cell:[1,1],regrow:0}
};
const animalKinds={
 cow:{name:'Cow',baby:'Little Calf',icon:'🐄',days:5,cost:24,reward:10,babyCell:[0,2],adult:'cow',feed:'Hay',feedIcon:'🌾',produce:'Milk',produceIcon:'🥛',action:'Milk the cow'},
 chicken:{name:'Hen',baby:'Little Chick',icon:'🐔',days:3,cost:10,reward:6,babyCell:[1,2],adult:'hen',feed:'Grain',feedIcon:'🌽',produce:'Eggs',produceIcon:'🥚',action:'Collect eggs'},
 horse:{name:'Horse',baby:'Little Foal',icon:'🐴',days:5,cost:28,reward:8,babyCell:[2,2],adult:'horse',feed:'Hay',feedIcon:'🌾',produce:'Care reward',produceIcon:'🪮',action:'Brush the horse'}
};
const cropLimit=12,animalLimit=9;
let manageKind='garden',shopTab='seeds',shopReturn='map',farmNotice='',pendingCare=null,careResult=null;
function farmRecord(day=1){let id=0;const seed=type=>({id:++id,type,planted:false,bornDay:day,growth:0,lastWater:0,harvests:0});const baby=type=>({id:++id,type,bornDay:day,growth:0,lastFed:0,lastCollected:0,products:0});const crops=[seed('carrot'),seed('tomato'),seed('strawberry')],animals=[baby('cow'),baby('chicken'),baby('horse')];return {coins:20,nextId:id+1,crops,animals,earned:0,harvests:0,products:0,history:{},inventory:{},sold:0}}
function initFarm(s){if(!s.farm||!Array.isArray(s.farm.crops)||!Array.isArray(s.farm.animals)){s.farm=farmRecord(s.day)}if(!Number.isFinite(s.farm.coins))s.farm.coins=20;s.farm.history||={};s.farm.earned||=0;s.farm.harvests||=0;s.farm.products||=0;s.farm.nextId||=1;s.farm.inventory=s.farm.inventory&&typeof s.farm.inventory==='object'&&!Array.isArray(s.farm.inventory)?s.farm.inventory:{};s.farm.sold||=0}
function earnFarm(n){state.farm.coins+=n;state.farm.earned+=n}
function farmAge(item){return Math.max(0,state.day-item.bornDay)}
function daysLabel(n){return n+' '+(n===1?'day':'days')}
function tickFarm(){for(const c of state.farm.crops){const k=cropKinds[c.type];if(c.planted&&k&&c.lastWater===state.day&&c.growth<k.days)c.growth++}for(const a of state.farm.animals){const k=animalKinds[a.type];if(k&&a.lastFed===state.day&&a.growth<k.days)a.growth++}}
function cellArt(cell){const x=cell[0]*100/3,y=cell[1]*50;return '<div class="growth-sprite" aria-hidden="true" style="--gx:'+x+'%;--gy:'+y+'%"></div>'}
function adultArt(key){return '<div class="farm-adult-sprite sprite-'+key+'" aria-hidden="true"></div>'}
function cropStage(c,k){if(!c.planted)return 'Seed packet';if(c.growth>=k.days)return 'Ready to harvest';if(c.growth===0)return 'Planted seed';if(c.growth===1)return 'Tiny sprout';if(c.harvests>0)return 'Growing again';return 'Growing plant'}
function cropArt(c,k){if(!c.planted)return '<div class="seed-packet"><span>🌱</span><b>'+k.icon+'</b><small>'+k.name+' seeds</small></div>';if(c.growth===0)return cellArt([2,1]);if(c.growth===1)return '<div class="farm-adult-sprite sprite-plant"></div>';if(c.growth<k.days)return cellArt([3,1]);return cellArt(k.cell)}
function animalArt(a,k,pose){return a.growth>=k.days?lifeImage(k.adult,pose||adultPose(a,k),'care-life'):cellArt(k.babyCell)}
function cropWork(c,k){return !c.planted?'plant':c.growth>=k.days?'harvest':c.lastWater===state.day?'wait':'water'}
function animalWork(a,k){return a.lastFed!==state.day?'feed':a.growth>=k.days&&a.lastCollected!==state.day?'collect':'wait'}
function readyCrops(){return state.farm.crops.filter(c=>c.planted&&c.growth>=cropKinds[c.type].days).length}
function readyAnimals(){return state.farm.animals.filter(a=>animalWork(a,animalKinds[a.type])==='collect').length}
function farmTabBadge(a){if(a==='garden')return readyCrops()?readyCrops()+' ready':state.farm.crops.length+' crops';if(a==='animals')return readyAnimals()?readyAnimals()+' ready':state.farm.animals.length+' animals';return null}
const farmWallet=()=>control('shop','<span aria-hidden="true">🪙</span> '+state.farm.coins,'pill coin-count','Farm shop, '+state.farm.coins+' coins');
const growthBar=(growth,days)=>'<div class="growth-track" role="progressbar" aria-label="Growth" aria-valuenow="'+growth+'" aria-valuemin="0" aria-valuemax="'+days+'"><span style="width:'+Math.min(100,100*growth/days)+'%"></span></div>';
function careCard(kind,item){const crop=kind==='garden',k=(crop?cropKinds:animalKinds)[item.type],adult=item.growth>=k.days,task=crop?cropWork(item,k):animalWork(item,k),stage=crop?cropStage(item,k):adult?(task==='collect'?'Ready for '+(k.produce==='Care reward'?'care':k.produce.toLowerCase()):'Grown-up '+k.name):'Baby '+k.name;
 const title=crop?k.name:adult?k.name:k.baby,art='<button class="animal-friend" data-act="visit:'+kind+':'+item.id+'" aria-label="Visit '+esc(title)+'">'+(crop?cropArt(item,k):animalArt(item,k))+'</button>';
 let label='',cls='pill next care-action',disabled=false;
 if(task==='plant')label='🌱 Visit & plant seed';if(task==='water')label='💧 Visit & water · +1';if(task==='harvest')label='🧺 Harvest crop';if(task==='feed')label=k.feedIcon+' Visit & feed · +1';if(task==='collect')label=k.produceIcon+' '+k.action+(item.type==='horse'?' · +'+k.reward:'');
 if(task==='wait'){label=crop?'✓ Visit garden':'✓ Visit '+(item.type==='cow'?'barn':item.type==='chicken'?'coop':'stable');cls='pill care-done care-action'}
 return '<article class="growth-card '+(task==='harvest'||task==='collect'?'ready-card':'')+'"><div class="growth-visual">'+art+'<span class="stage-label '+(task==='harvest'||task==='collect'?'ripe':'')+'">'+stage+'</span></div><div class="growth-info"><h2>'+title+'</h2><div class="age-line"><span>'+(crop&&!item.planted?'Not planted yet':'Age '+daysLabel(farmAge(item)))+'</span><b>'+item.growth+' / '+k.days+' growth days</b></div>'+growthBar(item.growth,k.days)+'<p class="growth-help">'+(crop?(item.planted?(task==='harvest'?'Ready to collect!':item.harvests>0?'This plant grows fruit again.':'Water daily to help it grow.'):'Plant it in the soil to begin.'):(adult?'Produces '+k.produce.toLowerCase()+' after daily feeding.':'Feed daily to help your baby grow.'))+'</p><button data-act="visit:'+kind+':'+item.id+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+label+'</button></div></article>'
}
function farmHeading(title,subtitle,actions=''){return '<section class="farm-heading"><div class="farm-heading-main">'+control('growthBack','⌂ &nbsp; Back','pill','Back to the farm')+'<div><h1>'+title+'</h1><p>'+subtitle+'</p></div></div><div class="farm-heading-actions">'+actions+'</div></section>'}
function farmManage(){const p=phases[state.phase],crop=manageKind==='garden',list=crop?state.farm.crops:state.farm.animals,heading=crop?'My Growing Garden':'My Growing Animals',sub=crop?'Plant, water, grow and harvest!':'Feed your little friends and help them grow.',quiz=control('quiz:'+manageKind,'🎓 &nbsp; Learn & Play','pill learn-btn'),shop=control('shop','🧺 &nbsp; Farm Shop','pill next');return '<main class="world manage-world '+p.css+(!state.motion?' quiet':'')+'">'+scene(manageKind)+header()+farmHeading(heading,sub,quiz+shop)+'<div class="farm-notice" role="status">'+(farmNotice?esc(farmNotice):crop?'Water once each game day. Plants grow the next morning.':'Feed once each game day. Baby animals grow the next morning.')+'</div>'+(crop?gardenPlotTabs():'')+'<section class="growth-grid" aria-label="'+heading+'">'+(list.length?list.map(item=>careCard(manageKind,item)).join(''):'<div class="empty-farm"><div>🌱</div><h2>Room to grow!</h2><p>Visit the farm shop to choose a new seed or baby animal.</p>'+shop+'</div>')+'</section><div class="grow-footer"><span>'+list.length+' / '+(crop?cropLimit:animalLimit)+' '+(crop?'garden spaces':'animal spaces')+'</span>'+control('nextphase',state.phase===2?'🌙 &nbsp; Bedtime':phases[state.phase+1].icon+' &nbsp; '+phases[state.phase+1].name,'pill next')+'</div><div class="fx"></div></main>'}
function shopCard(kind,key,k){const seed=kind==='seeds',limit=seed?cropLimit:animalLimit,items=seed?state.farm.crops:state.farm.animals,full=items.length>=limit,can=state.farm.coins>=k.cost&&!full;return '<article class="growth-card shop-card"><div class="growth-visual">'+(seed?cellArt(k.cell):cellArt(k.babyCell))+'<span class="stage-label">'+(seed?'Seed':'Baby animal')+'</span></div><div class="growth-info"><h2>'+(seed?k.name+' seeds':k.baby)+'</h2><div class="shop-details"><span>🌱 '+daysLabel(k.days)+' to grow</span><span>🪙 +'+k.reward+' total '+(seed?'harvest value':key==='horse'?'daily care reward':k.produce.toLowerCase()+' value')+'</span></div><p class="growth-help">'+(seed&&k.regrow?'Fruit grows back after '+k.regrow+' watered days.':seed?'Plant a new seed after harvesting.':'Feed every day to help it grow.')+'</p><button class="pill '+(can?'next':'care-done')+' care-action" '+(!can?'disabled':'')+' data-act="buy:'+kind+':'+key+'">'+(full?'Farm is full':!can?'Need '+k.cost+' coins':'Buy · 🪙 '+k.cost)+'</button></div></article>'}
function farmShop(){const p=phases[state.phase],isSeeds=shopTab==='seeds',catalog=isSeeds?cropKinds:animalKinds;return '<main class="world manage-world '+p.css+(!state.motion?' quiet':'')+'">'+scene()+header()+farmHeading('Farm Shop','Use your farm coins to grow your little farm.',control('manage:garden','🌱 Garden','pill')+control('manage:animals','🐄 Animals','pill'))+'<section class="shop-toolbar" aria-label="Shop categories"><div class="shop-tabs">'+control('shopTab:seeds','🌱 Seeds','pill '+(isSeeds?'active-tab':''))+control('shopTab:animals','🐣 Baby animals','pill '+(!isSeeds?'active-tab':''))+'</div><div class="balance-chip">🪙 '+state.farm.coins+' coins</div></section><div class="farm-notice" role="status">'+(farmNotice?esc(farmNotice):'Only imaginary farm coins. No real money.')+'</div><section class="growth-grid shop-grid" aria-label="Shop items">'+Object.entries(catalog).map(([key,k])=>shopCard(shopTab,key,k)).join('')+'</section><div class="grow-footer"><span>Buy a seed, then plant it in your garden.</span>'+control('growthBack','Back to farm','pill next')+'</div></main>'}
function openManagement(kind){manageKind=kind;area=kind;page='manage';modal=null;farmNotice='';render();speak(kind==='garden'?'Let’s care for our little garden.':'Let’s take care of our farm animals.')}
function openShop(){if(page!=='shop')shopReturn=page;shopTab=page==='manage'&&manageKind==='animals'?'animals':'seeds';farmNotice='';page='shop';modal=null;render();speak('Welcome to the farm shop! What would you like to grow?')}
function shopBuy(kind,key){const seed=kind==='seeds',k=(seed?cropKinds:animalKinds)[key];if(!k)return;const list=seed?state.farm.crops:state.farm.animals;if(list.length>=(seed?cropLimit:animalLimit)||state.farm.coins<k.cost)return;state.farm.coins-=k.cost;const id=state.farm.nextId++;list.push(seed?{id,type:key,planted:false,bornDay:state.day,growth:0,lastWater:0,harvests:0}:{id,type:key,bornDay:state.day,growth:0,lastFed:0,lastCollected:0,products:0});save();farmNotice=seed?'A new '+k.name.toLowerCase()+' seed is waiting in your garden!':'A new '+k.baby.toLowerCase()+' joined your farm!';render();chime();speak(farmNotice)}
function carePrompt(kind,id){
 const crop=kind==='garden',list=crop?state.farm.crops:state.farm.animals,item=list.find(i=>i.id===id);if(!item)return;const k=(crop?cropKinds:animalKinds)[item.type],task=crop?cropWork(item,k):animalWork(item,k);if(task==='wait')return;
 const questions={
 plant:{q:'Where should we plant the seed?',opts:[['🧸','Toy box'],['🪴','Soil'],['🏀','Ball']],right:1},
 water:{q:'The little plant is thirsty. What does it need?',opts:[['🍎','Apple'],['💧','Water'],['🧸','Toy']],right:1},
 harvest:{q:'Our crop is ready! What can we use to collect it?',opts:[['🧺','Basket'],['🛏️','Bed'],['👢','Boot']],right:0},
 feed:{q:'Our little friend is hungry. What should we give it?',opts:[['🧸','Toy'],[k.feedIcon||'🌾',k.feed||'Hay'],['🧦','Sock']],right:1},
 collect:{q:item.type==='cow'?'The cow is ready to be milked. What do we need?':item.type==='chicken'?'The hen has laid eggs! What can we use to collect them?':'The horse is ready for grooming. What should we use?',opts:item.type==='cow'?[['🪣','Milk pail'],['⚽','Ball'],['🧦','Sock']]:item.type==='chicken'?[['🧸','Toy'],['🧺','Egg basket'],['👢','Boot']]:[['🍎','Apple'],['🧦','Sock'],['🪮','Brush']],right:item.type==='cow'?0:item.type==='chicken'?1:2}
 };
 pendingCare={...questions[task],kind,id,task,title:crop?k.name:item.growth>=k.days?k.name:k.baby,art:crop?cropArt(item,k):animalArt(item,k),picked:-1};careResult=null;modal=page==='visit'?null:'care';render();speak(pendingCare.q);
}
function careAnswer(i){
 if(!pendingCare||careResult)return;const care=pendingCare;care.picked=i;if(i!==care.right){render();speak('Almost! Let’s try another picture.');return}
 const isCrop=care.kind==='garden',list=isCrop?state.farm.crops:state.farm.animals,item=list.find(i=>i.id===care.id);if(!item){modal=null;render();return}
 const k=(isCrop?cropKinds:animalKinds)[item.type],actual=isCrop?cropWork(item,k):animalWork(item,k);if(actual!==care.task){modal=null;render();return}
 let coins=0,message='',effect='✨',product=null;switch(care.task){
 case'plant':item.planted=true;item.bornDay=state.day;message='You planted the seed! Now give it some water.';effect='🌱';break;
 case'water':item.lastWater=state.day;coins=1;message='You watered the plant! It will grow a little tomorrow.';effect='💧';break;
 case'harvest':coins=1;product=item.type;storeProduce(product);state.farm.harvests++;state.farm.history[k.name]=(state.farm.history[k.name]||0)+1;message='Wonderful harvest! Your '+k.name.toLowerCase()+' is in your basket. Sell it at the farm market for more coins.';effect=k.icon;if(k.regrow){item.growth=k.days-k.regrow;item.lastWater=0;item.harvests++}else list.splice(list.indexOf(item),1);break;
 case'feed':item.lastFed=state.day;coins=1;message='Thank you for feeding your little friend!';effect='❤️';break;
 case'collect':item.lastCollected=state.day;item.products++;coins=item.type==='horse'?k.reward:1;if(item.type!=='horse'){product=item.type==='cow'?'milk':'eggs';storeProduce(product)}state.farm.products++;state.farm.history[k.produce]=(state.farm.history[k.produce]||0)+1;message=item.type==='horse'?'The horse is clean and happy! You earned '+coins+' coins.':'Wonderful! Your '+k.produce.toLowerCase()+' is in your basket. Sell it at the farm market for more coins.';effect=k.produceIcon;break
 }
 if(!isCrop)care.art=animalArt(item,k,care.task==='feed'?'eat':'happy');if(coins)earnFarm(coins);save();careResult={coins,message,effect,product};farmNotice=message;render();chime();speak(message);
}
function farmCareDialog(){
 const c=pendingCare;if(!c)return '';const body='<h2 id="dialogtitle">'+esc(c.title)+'</h2><div class="care-prompt-art '+(careResult?'reward-art':'')+'">'+c.art+(careResult?'<div class="care-effect">'+careResult.effect+'</div>':'')+'</div><div class="care-question"><h3>'+esc(c.q)+'</h3>'+control('careListen','🔊','listen','Listen to the question')+'</div><div class="care-choices">'+c.opts.map(([i,label],idx)=>'<button class="choice '+(careResult&&idx===c.right?'correct':careResult?'muted':c.picked===idx?'try':'')+'" data-act="careAnswer:'+idx+'" '+(careResult?'disabled':'')+'><span class="pic">'+i+'</span>'+label+'</button>').join('')+'</div>'+(careResult?'<div class="care-reward"><strong>'+esc(careResult.message)+'</strong>'+(careResult.coins?'<span>🪙 +'+careResult.coins+' farm coins</span>':'')+'</div>'+control('careClose','Continue','pill next rowbtn'):c.picked>=0?'<p>Almost! Try another picture.</p>':'<p>Tap a picture to help your farm.</p>')+(!careResult?control('careClose','Not now','pill rowbtn'):'');
 return '<div class="overlay"><section class="dialog care-dialog" role="dialog" aria-modal="true" aria-labelledby="dialogtitle">'+body+'</section></div>';
}
function journalSummary(){const f=state.farm;return '<div class="journal-summary"><h3>Farm Journal</h3><div class="journal-stats"><span>🪙 <b>'+f.coins+'</b><small>Coins</small></span><span>🧺 <b>'+f.harvests+'</b><small>Harvests</small></span><span>🥛 <b>'+f.products+'</b><small>Animal rewards</small></span></div>'+ (Object.keys(f.history).length?'<div class="journal-history">'+Object.entries(f.history).map(([name,n])=>'<span>'+esc(name)+' <b>× '+n+'</b></span>').join('')+'</div>':'<p>Care for your plants and animals to fill your journal.</p>')+'</div>'}
function growthAction(action){
 if(action.startsWith('area:')){const k=action.split(':')[1];if(k==='garden'||k==='animals'){openManagement(k);return true}return false}
 if(action.startsWith('manage:')){openManagement(action.split(':')[1]);return true}
 if(action.startsWith('quiz:')){startArea(action.split(':')[1]);return true}
 if(action==='shop'){openShop();return true}
 if(action.startsWith('shopTab:')){shopTab=action.split(':')[1];farmNotice='';render();return true}
 if(action.startsWith('buy:')){const [,kind,key]=action.split(':');shopBuy(kind,key);return true}
 if(action.startsWith('care:')){const [,kind,id]=action.split(':');carePrompt(kind,Number(id));return true}
 if(action.startsWith('careAnswer:')){careAnswer(Number(action.split(':')[1]));return true}
 if(action==='careListen'){if(pendingCare)speak(pendingCare.q,true);return true}
 if(action==='careClose'){if(visitContinue())return true;modal=null;pendingCare=null;careResult=null;render();return true}
 if(action==='growthBack'){if(page==='shop'&&shopReturn==='hub'){page='hub';farmNotice='';render()}else if(page==='shop'&&shopReturn==='visit'){page='visit';farmNotice='';render()}else if(page==='shop'&&shopReturn==='manage'){page='manage';farmNotice='';render()}else{page='map';modal=null;farmNotice='';render()}return true}
 return false
}
