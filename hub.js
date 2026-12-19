/* Farm progress, daily checklist, harvest inventory and imaginary coin market. */
let hubTab='progress',marketNotice='';
const hubTabs={progress:['🌱','Farm Progress'],tasks:['📋','Daily Tasks'],inventory:['🧺','Inventory'],market:['🏪','Farm Market'],book:['📖','Farm Book'],kitchen:['🍳','Kitchen']};
function produceCatalog(){
 return {...Object.fromEntries(Object.entries(cropKinds).map(([key,k])=>[key,{name:k.name,icon:k.icon,price:Math.max(1,k.reward-1),art:k.cell}])),
 milk:{name:'Milk',icon:'🥛',price:animalKinds.cow.reward-1},eggs:{name:'Eggs',icon:'🥚',price:animalKinds.chicken.reward-1},...Object.fromEntries(Object.entries(recipes).map(([id,r])=>[id,{name:r.name,icon:r.icon,price:recipePrice(r),photo:'assets/enclosures/recipe-'+id+'.webp'}]))};
}
function inventoryCount(key){return Math.max(0,Math.floor(Number(state.farm.inventory?.[key])||0))}
function inventoryTotal(){return Object.keys(produceCatalog()).reduce((n,key)=>n+inventoryCount(key),0)}
function storeProduce(key){state.farm.inventory[key]=inventoryCount(key)+1}
function saleValue(){return Object.entries(produceCatalog()).reduce((n,[key,k])=>n+k.price*inventoryCount(key),0)}
function marketSell(key,all=false){
 const catalog=produceCatalog(),keys=all&&key==='all'?Object.keys(catalog):[key];let units=0,coins=0;
 for(const id of keys){if(!catalog[id])continue;const count=inventoryCount(id),n=all?count:Math.min(1,count);if(!n)continue;state.farm.inventory[id]=count-n;units+=n;coins+=n*catalog[id].price;state.farm.sold=(state.farm.sold||0)+n}
 if(!units)return;
 earnFarm(coins);save();marketNotice='Wonderful! You sold '+units+' '+(units===1?'item':'items')+' and earned '+coins+' farm coins.';render();chime();speak(marketNotice);
}
const farmList=kind=>kind==='garden'?state.farm.crops:state.farm.animals;
function farmTaskInfo(kind,item){
 const crop=kind==='garden',k=(crop?cropKinds:animalKinds)[item.type],task=crop?cropWork(item,k):animalWork(item,k);
 const title=crop?k.name:item.growth>=k.days?k.name:k.baby;
 const info={plant:['🌱','Plant seeds'],water:['💧','Needs water'],harvest:['🧺','Ready to harvest'],feed:[k.feedIcon||'🌾','Needs food'],collect:[k.produceIcon||'❤️',k.action||'Care for animal'],wait:['✓',crop?(farmWeather().rain?'Watered by rain':'Watered today'):'Cared for today']}[task];
 return {kind,item,k,task,title,icon:info[0],status:info[1]};
}
function pendingFarm(kind){return farmList(kind).filter(a=>farmTaskInfo(kind,a).task!=='wait').length}
function phaseLessonRemaining(){return ['home','explore'].filter(a=>!done(a)).length}
function taskTotals(){const total=state.farm.crops.length+state.farm.animals.length+2,left=pendingFarm('garden')+pendingFarm('animals')+phaseLessonRemaining();return {total,left,done:total-left}}
function farmDashboardQuick(){
 const t=taskTotals(),garden=pendingFarm('garden'),animals=pendingFarm('animals');
 return '<div class="map-quick" aria-label="Farm dashboard shortcuts">'+control('hub:progress','<span>🌱 <b>'+state.farm.crops.length+' crops</b></span><small>'+garden+' need care</small>','quick-chip','Farm progress, '+state.farm.crops.length+' crops')+control('hub:progress','<span>🐄 <b>'+state.farm.animals.length+' animals</b></span><small>'+animals+' need care</small>','quick-chip','Farm progress, '+state.farm.animals.length+' animals')+control('hub:tasks','<span>📋 <b>'+t.done+'/'+t.total+' done</b></span><small>Daily Tasks</small>','quick-chip')+control('hub:inventory','<span>🧺 <b>'+inventoryTotal()+' items</b></span><small>Inventory</small>','quick-chip')+control('hub:market','<span>🏪 <b>Market</b></span><small>'+saleValue()+' coins waiting</small>','quick-chip')+'</div>';
}
function progressRow(kind,item){
 const {k,task,title,icon,status}=farmTaskInfo(kind,item),crop=kind==='garden';
 const art=crop?cropArt(item,k):animalArt(item,k);
 return '<button class="progress-row '+(task==='harvest'||task==='collect'?'progress-ready':'')+'" data-act="visit:'+kind+':'+item.id+'" aria-label="'+esc(title+', '+status)+'"><span class="progress-portrait">'+art+'</span><span class="progress-details"><span class="progress-name"><b>'+esc(title)+'</b><small>'+item.growth+'/'+k.days+' growth days</small></span>'+growthBar(item.growth,k.days)+'<span class="progress-status '+(task==='wait'?'progress-done':'')+'">'+icon+' '+esc(status)+' · Age '+daysLabel(farmAge(item))+(crop?'':' <span class="small-bond">'+hearts(bondKey(item))+'</span>')+'</span></span></button>';
}
function progressGroup(kind,limited=false){
 const list=farmList(kind),crop=kind==='garden',limit=limited?3:list.length;
 return '<section class="progress-group"><div class="progress-group-head"><h3>'+(crop?'🌱 My Garden':'🐄 My Animals')+'</h3>'+control('manage:'+kind,'View all','pill small-pill')+'</div>'+(list.length?list.slice(0,limit).map(a=>progressRow(kind,a)).join(''):'<p class="hub-empty">Nothing growing yet. Visit the Farm Shop.</p>')+(limited&&list.length>limit?control('hub:progress','Show '+(list.length-limit)+' more','pill small-pill'):'')+'</section>';
}
function dashboardHome(){
 return '<section class="home-progress" aria-label="Your farm progress"><div class="home-progress-title"><div><h2>My Farm Progress</h2><p>See how your little friends are growing.</p></div>'+control('hub:tasks','📋 Daily Tasks','pill')+'</div><div class="progress-columns">'+progressGroup('garden',true)+progressGroup('animals',true)+'</div><div class="home-progress-links">'+control('hub:inventory','🧺 Inventory · '+inventoryTotal(),'pill')+control('hub:market','🏪 Farm Market','pill next')+control('hub:book','📖 Farm Book','pill')+control('hub:kitchen','🍳 Kitchen','pill')+'</div></section>';
}
function hubNav(){
 return '<nav class="hub-tabs" aria-label="Farm dashboard sections">'+Object.entries(hubTabs).map(([id,[icon,label]])=>control('hub:'+id,icon+' '+label,'pill hub-tab '+(hubTab===id?'active-visit':''))).join('')+'</nav>';
}
function tasksPane(){
 const t=taskTotals();
 const group=kind=>{const list=farmList(kind),crop=kind==='garden';return '<section class="task-group"><h3>'+(crop?'🌱 Garden care':'🐄 Animal care')+'</h3>'+(list.length?list.map(a=>{const info=farmTaskInfo(kind,a);return '<button class="task-row '+(info.task==='wait'?'task-finished':'')+'" data-act="visit:'+kind+':'+a.id+'"><span class="task-icon">'+info.icon+'</span><span><b>'+esc(info.title)+'</b><small>'+esc(info.status)+'</small></span><span class="task-go">'+(info.task==='wait'?'✓':'Visit')+'</span></button>'}).join(''):'<p class="hub-empty">No friends here yet.</p>')+'</section>'};
 const phase=phases[state.phase],activities=['home','explore'].map(a=>'<button class="task-row '+(done(a)?'task-finished':'')+'" data-act="area:'+a+'"><span class="task-icon">'+A[a].icon+'</span><span><b>'+A[a].name+'</b><small>'+getProgress(a)+' / '+lessons[a][state.phase].length+' activities</small></span><span class="task-go">'+(done(a)?'✓':'Play')+'</span></button>').join('');
 return '<section class="hub-task-summary"><span class="task-big">📋</span><div><h2>'+t.done+' of '+t.total+' activities cared for</h2><p>Day '+state.day+' · '+phase.name+' — play at your own pace.</p>'+growthBar(t.done,t.total)+'</div></section><div class="task-columns">'+group('garden')+group('animals')+'<section class="task-group"><h3>'+phase.icon+' '+phase.name+' activities</h3>'+activities+'<p class="hub-empty">Feed and water once per game day. Explore new questions each time of day.</p></section></div>';
}
function produceCard(key,k,sell){
 const count=inventoryCount(key);
 const art=k.photo?'<img class="product-photo" src="'+k.photo+'" alt="">':k.art?cellArt(k.art):'<span class="product-emoji">'+k.icon+'</span>';
 return '<article class="product-card"><div class="product-art">'+art+'<span class="product-count">× '+count+'</span></div><div class="product-detail"><h3>'+k.name+'</h3><p>'+ (sell?'🪙 '+k.price+' coins each':count===0?'Not collected yet':count+' in your basket')+'</p>'+(sell?'<button class="pill next" data-act="sell:'+key+'" '+(!count?'disabled':'')+'>Sell one · +'+k.price+'</button>'+(count>1?'<button class="pill" data-act="sellAll:'+key+'">Sell all · +'+count*k.price+'</button>':''):'')+'</div></article>';
}
function inventoryPane(sell){
 const catalog=produceCatalog(),owned=Object.entries(catalog).filter(([key])=>inventoryCount(key)>0);
 const cards=(sell?owned:Object.entries(catalog)).map(([key,k])=>produceCard(key,k,sell)).join('');
 return '<section class="hub-task-summary market-summary"><span class="task-big">'+(sell?'🏪':'🧺')+'</span><div><h2>'+(sell?'Sell your farm produce':'Your harvest basket')+'</h2><p>'+inventoryTotal()+' items · '+(sell?saleValue()+' coins available from sales':'Keep your fruit, vegetables, milk, and eggs here.')+'</p></div>'+(sell?'<button class="pill next sell-all" data-act="sellAll:all" '+(!owned.length?'disabled':'')+'>Sell all · 🪙 '+saleValue()+'</button>':control('hub:market','🏪 Visit Market','pill next'))+'</section>'+(marketNotice?'<div class="farm-notice" role="status">'+esc(marketNotice)+'</div>':'')+(cards?'<div class="product-grid">'+cards+'</div>':'<section class="hub-empty-panel"><div>🧺</div><h2>Your market basket is empty</h2><p>Harvest a plant or collect milk or eggs to sell here.</p>'+control('manage:garden','Visit Garden','pill next')+control('manage:animals','Visit Animals','pill')+'</section>')+'<p class="hub-footer-note">Only imaginary farm coins. No real money or purchases.</p>';
}
function hubWorld(){
 const p=phases[state.phase],titles={progress:'Watch your plants and animals grow.',tasks:'Choose a little task and help your farm.',inventory:'See everything you have collected.',market:'Sell your produce and use farm coins in the shop.',book:'Discover new words and special moments.',kitchen:'Cook simple things from your little farm.'};
 let body=hubTab==='progress'?'<div class="progress-columns">'+progressGroup('garden')+progressGroup('animals')+'</div>':hubTab==='tasks'?tasksPane():hubTab==='book'?bookPane():hubTab==='kitchen'?kitchenPane():inventoryPane(hubTab==='market');
 return '<main class="world manage-world hub-world '+p.css+(!state.motion?' quiet':'')+'">'+scene(hubTab==='kitchen'?'kitchen':undefined)+header()+farmHeading(hubTabs[hubTab][1],titles[hubTab],control('shop','🌱 Farm Shop','pill next'))+hubNav()+body+'<div class="grow-footer"><span>Day '+state.day+' · '+p.name+'</span>'+control('map','Back to farm','pill next')+'</div></main>';
}
function hubAction(action){
 if(action.startsWith('hub:')){const id=action.split(':')[1];if(!hubTabs[id])return true;hubTab=id;marketNotice='';page='hub';modal=null;render();window.scrollTo?.(0,0);return true}
 if(action.startsWith('sell:')){marketSell(action.split(':')[1]);return true}
 if(action.startsWith('sellAll:')){marketSell(action.split(':')[1],true);return true}
 return false
}
