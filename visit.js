/* A real place to care for each animal or crop, never just a floating card. */
let visitKind='garden',visitId=null,visitType=null;
const placeInfo={
 garden:{title:'The Garden',icon:'🌱',className:'garden-place',description:'Visit your growing plants.'},
 carrot:{title:'Carrot Patch',icon:'🥕',className:'carrot-place'},
 tomato:{title:'Tomato Garden',icon:'🍅',className:'tomato-place'},
 strawberry:{title:'Strawberry Bed',icon:'🍓',className:'strawberry-place'},
 pumpkin:{title:'Pumpkin Patch',icon:'🎃',className:'pumpkin-place'},
 corn:{title:'Corn Field',icon:'🌽',className:'corn-place'},
 lettuce:{title:'Lettuce Garden',icon:'🥬',className:'lettuce-place'},
 cow:{title:'Cow Barn',icon:'🐄',className:'cow-place',description:'Our cows have a cozy barn.'},
 chicken:{title:'Chicken Coop',icon:'🐔',className:'hen-place',description:'Our hens live in a little coop.'},
 horse:{title:'Horse Stable',icon:'🐴',className:'horse-place',description:'Our horses have a warm stable.'}
};
function visitList(){return visitKind==='garden'?state.farm.crops.filter(a=>a.type===visitType):state.farm.animals.filter(a=>a.type===visitType)}
function openVisit(kind,id){
 const crop=kind==='garden',item=(crop?state.farm.crops:state.farm.animals).find(a=>a.id===id);if(!item)return;
 discover(item.type);save();visitKind=kind;visitId=id;visitType=item.type;manageKind=kind;area=kind;page='visit';modal=null;pendingCare=null;careResult=null;
 const k=(crop?cropKinds:animalKinds)[item.type],task=crop?cropWork(item,k):animalWork(item,k);
 if(task==='wait'){render();speak(crop?(farmWeather().rain?'The rain is watering your plant today.':'Your plant has enough water today.'):'Your little friend is happy and cared for.');return}
 carePrompt(kind,id);
}
function openPlot(type){
 if(!cropKinds[type])return;const item=state.farm.crops.find(c=>c.type===type);if(item){openVisit('garden',item.id);return}
 visitKind='garden';visitType=type;visitId=null;manageKind='garden';area='garden';page='visit';modal=null;pendingCare=null;careResult=null;render();speak('This '+cropKinds[type].name.toLowerCase()+' patch is ready for a new seed.');
}
function gardenPlotTabs(){
 return '<nav class="garden-plots" aria-label="Choose a crop garden">'+Object.entries(cropKinds).map(([type,k])=>control('plot:'+type,k.icon+' '+k.name+' <small>'+state.farm.crops.filter(a=>a.type===type).length+'</small>','pill plot-tab '+(visitType===type?'active-visit':''),'Visit '+k.name+' planting area')).join('')+'</nav>';
}
function visitBack(){pendingCare=null;careResult=null;modal=null;page='manage';manageKind=visitKind;area=visitKind;render()}
function visitContinue(){
 if(page!=='visit')return false;
 const item=visitList().find(a=>a.id===visitId);
 pendingCare=null;careResult=null;modal=null;
 if(item){const crop=visitKind==='garden',k=(crop?cropKinds:animalKinds)[item.type],task=crop?cropWork(item,k):animalWork(item,k);if(task!=='wait'){carePrompt(visitKind,item.id);return true}}
 render();return true
}
function plotArt(c,k){
 if(!c.planted)return '<span class="plot-seeds">'+k.icon+'<small>Seeds</small></span>';
 if(c.growth===0)return cellArt([2,1]);
 if(c.growth===1)return '<img class="plot-leaf sprout" src="assets/enclosures/sprout.webp" alt="" draggable="false">';
 if(c.growth<k.days)return '<img class="plot-leaf" src="assets/enclosures/leaves.webp" alt="" draggable="false">';
 return cellArt(k.cell);
}
function visitAnimalArt(a,k,selected){
 if(selected&&pendingCare&&careResult&&pendingCare.id===a.id)return pendingCare.art;
 return animalArt(a,k);
}
function visitActor(a,i,n){
 const crop=visitKind==='garden',k=(crop?cropKinds:animalKinds)[a.type],selected=a.id===visitId;
 let x,y,w;
 if(crop){
  // Actual planted beds, two staggered rows aligned with the background soil.
  const plots=[[50,83,26],[23,78,19],[77,78,19],[19,60,16],[81,60,16],[36,64,16],[64,64,16],[13,90,15],[36,92,15],[64,92,15],[87,90,15],[50,51,11]];
  [x,y,w]=plots[Math.min(i,plots.length-1)];if(n>6)w*=.78;
 }else{
  const spots=[[50,88,33],[23,73,22],[78,73,22],[13,86,18],[87,86,18],[35,63,14],[65,63,14],[6,72,12],[94,72,12]];
  // Put the selected animal in the foreground; companions remain within its own stall.
  [x,y,w]=spots[Math.min(i,spots.length-1)];if(a.growth<k.days)w*=.85;
 }
 const title=crop?k.name:a.growth>=k.days?k.name:k.baby;
 const art=crop?plotArt(a,k):visitAnimalArt(a,k,selected);
 const effect=selected&&careResult?'<span class="visit-effect" aria-hidden="true">'+careResult.effect+'</span>':'';
 return '<button class="visit-actor '+(crop?'crop-actor':'stall-actor')+(selected?' chosen-actor':'')+'" style="--vx:'+x+'%;--vy:'+y+'%;--vw:'+w+'%" data-act="visit:'+visitKind+':'+a.id+'" aria-label="'+esc('Visit '+title)+'" '+(selected?'aria-current="true"':'')+'>'+art+effect+'<span class="visit-name">'+esc(title)+'</span></button>';
}
function visitDeck(item){
 const c=pendingCare;
 if(c&&careResult)return '<div class="visit-result" role="status"><span class="result-icon">'+careResult.effect+'</span><div><strong>'+esc(careResult.message)+'</strong>'+(careResult.coins?'<p>🪙 +'+careResult.coins+' farm coins</p>':'')+'</div>'+(careResult.product?control('hub:inventory','🧺 Basket','pill'): '')+control('careClose','Continue','pill next visit-continue')+'</div>';
 if(c)return '<section class="visit-questions" aria-label="Care activity"><div class="visit-question"><h2>'+esc(c.q)+'</h2>'+control('careListen','🔊','listen','Listen to the question')+'</div><div class="care-choices">'+c.opts.map(([icon,label],idx)=>'<button class="choice '+(c.picked===idx?'try':'')+'" data-act="careAnswer:'+idx+'"><span class="pic">'+icon+'</span>'+esc(label)+'</button>').join('')+'</div><p class="visit-hint">'+(c.picked>=0?'Almost! Try another picture.':'Tap a picture to help your farm.')+'</p></section>';
 return '<div class="visit-result" role="status"><span class="result-icon">'+(item?'💚':'🌱')+'</span><div><strong>'+(item?'All cared for today!':'This patch is ready for a new seed!')+'</strong><p>'+(item?(visitKind==='garden'?(farmWeather().rain?'The rain is helping your plant grow today.':'Come back tomorrow to help it grow.'):'Your little friend is happy and healthy.'):'Choose another crop patch or visit the farm shop.')+'</p></div>'+(item?control('visitBack','Growth overview','pill next visit-continue'):control('shop','Buy seeds','pill next visit-continue'))+'</div>';
}
function visitWorld(){
 const p=phases[state.phase],crop=visitKind==='garden',info=placeInfo[visitType]||placeInfo.garden,list=visitList(),item=list.find(a=>a.id===visitId),k=item?(crop?cropKinds:animalKinds)[item.type]:null;
 const title=item?(crop?k.name:item.growth>=k.days?k.name:k.baby):pendingCare?.title||info.title;
 const ordered=item?[item,...list.filter(a=>a.id!==item.id)]:list;
 const selection=list.map(a=>{const def=(crop?cropKinds:animalKinds)[a.type];return control('visit:'+visitKind+':'+a.id,def.icon+' '+(crop?def.name:a.growth>=def.days?def.name:def.baby),'pill visit-tab '+(a.id===visitId?'active-visit':''),'Visit '+(crop?def.name:a.growth>=def.days?def.name:def.baby))}).join('');
 const age=item?'<div class="visit-age"><b>'+esc(title)+'</b><span>'+(crop&&!item.planted?'Not planted': 'Age '+daysLabel(farmAge(item)))+' · '+item.growth+' / '+k.days+' growth days</span>'+growthBar(item.growth,k.days)+'</div>':'';
 const love=!crop&&item?control('love:'+item.id,'<span class="bond-hearts">'+hearts(bondKey(item))+'</span><small>Say hello</small>','pill visit-love','Say hello and build friendship'):'';
 return '<main class="world visit-world '+p.css+(!state.motion?' quiet':'')+'">'+scene()+header()+'<div class="visit-toolbar">'+control('visitBack','⌂ &nbsp; Growth overview','pill')+'<h1>'+info.icon+' '+info.title+'</h1>'+control('map','Farm map','pill')+'</div>'+(crop?gardenPlotTabs():'')+'<section class="visit-stage '+info.className+'" aria-label="'+esc(info.title)+'">'+age+love+(crop&&farmWeather().rain?'<span class="plot-weather">🌧️ Rain waters your plants</span>':'')+'<div class="visit-actors">'+ordered.map((a,i)=>visitActor(a,i,ordered.length)).join('')+'</div></section>'+(selection&&(!crop||list.length>1)?'<nav class="visit-tabs" aria-label="Choose your farm friend">'+selection+'</nav>':'')+visitDeck(item)+'<div class="fx"></div></main>';
}
function visitAction(action){
 if(action.startsWith('plot:')){openPlot(action.split(':')[1]);return true}
 if(action.startsWith('visit:')){const [,kind,id]=action.split(':');if(page==='visit'&&Number(id)===visitId&&!careResult){if(pendingCare)speak(pendingCare.q,true);return true}openVisit(kind,Number(id));return true}
 if(action==='visitBack'){visitBack();return true}
 return false
}
