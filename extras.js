/* Original gentle discoveries, weather, friendship, and kitchen activities. */
const weatherCycle=[['☀️','Sunny','The sun is shining!'],['⛅','Cloudy','Soft clouds are floating by.'],['🌧️','Rainy','The rain waters your garden today.'],['🌤️','Sunny','A lovely day for exploring.'],['🍃','Breezy','A gentle breeze is blowing.']];
function farmWeather(day=state.day){const [icon,name,tip]=weatherCycle[(Math.max(1,day)-1)%weatherCycle.length];return {icon,name,tip,rain:name==='Rainy'}}
function rainWaters(c){return c.planted&&farmWeather().rain}
function initExtras(f){f.bonds=f.bonds&&typeof f.bonds==='object'?f.bonds:{};f.discovered=f.discovered&&typeof f.discovered==='object'?f.discovered:{};f.cooked=f.cooked&&typeof f.cooked==='object'?f.cooked:{}}
function discover(id){if(!id)return;state.farm.discovered[id]??=state.day}
function bondKey(a){return 'animal-'+a.id}
function bondValue(key){return Math.min(5,Math.max(0,Number(state.farm.bonds[key]?.level)||0))}
function bondCare(key,event='hello'){
 const b=state.farm.bonds[key]||{level:0};if(b[event]===state.day)return false;
 b[event]=state.day;b.level=Math.min(5,bondValue(key)+1);state.farm.bonds[key]=b;return true
}
function hearts(key){return '♥'.repeat(bondValue(key))+'♡'.repeat(5-bondValue(key))}
function loveAnimal(id){
 const a=state.farm.animals.find(a=>a.id===id);if(!a)return;const k=animalKinds[a.type];discover(a.type);bondCare(bondKey(a));save();const msg='Hello, '+(a.growth>=k.days?k.name:k.baby).toLowerCase()+'! Thank you for being kind.';render();chime();speak(msg)
}
function weatherEffect(which){
 if(!farmWeather().rain||['home','cow','hen','horse','animals','kitchen'].includes(which)||page==='bedtime')return '';
 return '<div class="rainfall" aria-hidden="true">'+Array.from({length:24},(_,i)=>'<i style="--rx:'+((i*17+3)%100)+'%;--rd:-'+(i*.31)+'s"></i>').join('')+'</div>'
}
function weatherChip(){const w=farmWeather();return '<span class="weather-chip" title="'+esc(w.tip)+'">'+w.icon+' '+w.name+'</span>'}
function applyQuizDiscovery(a,item){
 const lookup={'🐶':'dog','🐠':'fish','🐟':'fish','🐄':'cow','🐔':'chicken','🐴':'horse','🥚':'eggs','🥛':'milk','🦋':'butterfly','🌻':'flower','🌷':'flower','🌺':'flower','🦆':'duck','🐦':'bird','🍅':'tomato','🥕':'carrot','💧':'water','☀️':'sun','⭐':'stars','🌱':'seed','🌰':'seed','🪴':'seed'};
 discover(lookup[item.focus]);discover(lookup[item.options[item.correct][0]]);
 if(a==='home'){const id=lookup[item.focus];if(id==='dog'||id==='fish')bondCare(id,'care')}
}
function bookCatalog(){
 const cropWords=Object.entries(cropKinds).map(([id,k])=>({id,name:k.name,icon:k.icon,art:cellArt(k.cell),line:'This is a '+k.name.toLowerCase()+'.'}));
 const animals=Object.entries(animalKinds).map(([id,k])=>({id,name:k.name,icon:k.icon,art:lifeImage(k.adult,'happy','book-animal'),line:id==='cow'?'A cow says moo.':id==='chicken'?'A hen says cluck cluck.':'A horse says neigh.'}));
 return [{title:'Garden words',items:cropWords},{title:'Animal friends',items:[...animals,{id:'dog',name:'Dog',icon:'🐶',art:lifeImage('dog','happy','book-animal'),line:'A dog says woof woof.'},{id:'fish',name:'Goldfish',icon:'🐠',art:lifeImage('fish','happy','book-animal'),line:'A goldfish swims in water.'}]},{title:'Little discoveries',items:[['milk','Milk','🥛','Milk comes from a cow.'],['eggs','Egg','🥚','An egg comes from a hen.'],['butterfly','Butterfly','🦋','A butterfly has wings.'],['flower','Flower','🌷','Flowers grow in the garden.'],['duck','Duck','🦆','A duck swims in water.'],['bird','Bird','🐦','A bird can fly.'],['water','Water','💧','Plants need water.'],['sun','Sun','☀️','The sun gives us light.'],['stars','Star','⭐','Stars shine at night.'],['seed','Seed','🌱','A seed can grow into a plant.']].map(([id,name,icon,line])=>({id,name,icon,line}))}];
}
function milestones(){
 const f=state.farm;return [['🌱','First little plant',f.crops.some(c=>c.planted)||f.harvests>0],['🧺','First harvest',f.harvests>0],['🥛','First milk or eggs',!!(f.history.Milk||f.history.Eggs)],['🏪','First market sale',f.sold>0],['🍳','First kitchen recipe',Object.values(f.cooked).some(n=>n>0)],['❤️','A special friendship',Object.keys(f.bonds).some(k=>bondValue(k)>=5)],['🌙','A new morning',state.day>1]];
}
function bookPane(){
 const groups=bookCatalog(),total=groups.reduce((n,g)=>n+g.items.length,0),found=groups.reduce((n,g)=>n+g.items.filter(i=>state.farm.discovered[i.id]).length,0);
 return '<section class="hub-task-summary"><span class="task-big">📖</span><div><h2>My Farm Book</h2><p>'+found+' of '+total+' discoveries · Tap any picture to hear its English word.</p>'+growthBar(found,total)+'</div></section>'+groups.map(g=>'<section class="book-group"><h3>'+g.title+'</h3><div class="book-grid">'+g.items.map(i=>'<button class="book-card" data-act="word:'+i.id+'" aria-label="Listen to '+esc(i.name)+'"><span class="book-art">'+(i.art||i.icon)+'</span><b>'+esc(i.name)+' 🔊</b><small>'+(state.farm.discovered[i.id]?'✓ Discovered · Day '+state.farm.discovered[i.id]:'Explore to discover')+'</small></button>').join('')+'</div></section>').join('')+'<section class="book-group"><h3>My Special Moments</h3><div class="milestone-grid">'+milestones().map(([icon,label,unlocked])=>'<div class="milestone '+(unlocked?'earned':'')+'"><span>'+icon+'</span><b>'+label+'</b><small>'+(unlocked?'✓ A lovely memory':'Something to look forward to')+'</small></div>').join('')+'</div></section>'
}
const recipes={
 salad:{name:'Garden Salad',icon:'🥗',ingredients:{lettuce:1,tomato:1},line:'Mix lettuce and tomato for a tasty garden salad.'},
 soup:{name:'Carrot Soup',icon:'🍲',ingredients:{carrot:1,milk:1},line:'Mix carrot and milk to make a creamy soup.'},
 omelette:{name:'Farm Omelette',icon:'🍳',ingredients:{eggs:1,milk:1},line:'Mix eggs and milk to make a farm omelette.'},
 smoothie:{name:'Berry Smoothie',icon:'🥤',ingredients:{strawberry:1,milk:1},line:'Mix strawberries and milk for a berry smoothie.'}
};
function recipePrice(recipe){return Object.entries(recipe.ingredients).reduce((sum,[id,n])=>sum+n*(cropKinds[id]?cropKinds[id].reward-1:id==='milk'?animalKinds.cow.reward-1:animalKinds.chicken.reward-1),2)}
function canCook(r){return Object.entries(r.ingredients).every(([key,n])=>inventoryCount(key)>=n)}
function findIngredient(id){const r=recipes[id];if(!r)return;const key=Object.keys(r.ingredients).find(k=>inventoryCount(k)<r.ingredients[k]);if(!key)return;if(cropKinds[key]){openPlot(key);return}const type=key==='milk'?'cow':'chicken',a=state.farm.animals.find(a=>a.type===type);if(a)openVisit('animals',a.id);else openManagement('animals')}
function cookRecipe(id){const r=recipes[id];if(!r||!canCook(r))return;for(const [key,n] of Object.entries(r.ingredients))state.farm.inventory[key]-=n;storeProduce(id);state.farm.cooked[id]=(state.farm.cooked[id]||0)+1;save();marketNotice='Yummy! You made '+r.name+'. It is in your basket.';render();chime();speak(marketNotice)}
function kitchenPane(){
 const catalog=produceCatalog();return '<section class="hub-task-summary kitchen-intro"><span class="task-big">🍳</span><div><h2>Little Farm Kitchen</h2><p>Choose a simple recipe. Use your harvest and sell the finished dish in the market.</p></div>'+control('hub:inventory','🧺 My basket','pill')+'</section>'+(marketNotice?'<div class="farm-notice" role="status">'+esc(marketNotice)+'</div>':'')+'<div class="recipe-grid">'+Object.entries(recipes).map(([id,r])=>'<article class="recipe-card"><div class="recipe-visual"><img src="assets/enclosures/recipe-'+id+'.webp" alt="'+esc(r.name)+'"></div><div class="recipe-inner"><h3>'+r.name+'</h3><p>'+r.line+'</p><div class="recipe-ingredients">'+Object.entries(r.ingredients).map(([key,n])=>'<span class="'+(inventoryCount(key)>=n?'have':'need')+'">'+catalog[key].icon+' '+catalog[key].name+' '+inventoryCount(key)+'/'+n+'</span>').join('')+'</div><small>🪙 '+recipePrice(r)+' coins at market</small><button data-act="'+(canCook(r)?'cook:':'ingredient:')+id+'" class="'+(canCook(r)?'pill next':'pill')+'">'+(canCook(r)?'Let’s cook!':'Find ingredients')+'</button></div></article>').join('')+'</div>'+control('hub:market','🏪 Sell at the market','pill next')
}
function extrasAction(action){
 if(action.startsWith('love:')){loveAnimal(Number(action.split(':')[1]));return true}
 if(action.startsWith('word:')){const i=bookCatalog().flatMap(g=>g.items).find(a=>a.id===action.split(':')[1]);if(i)speak(i.name+'. '+i.line,true);return true}
 if(action.startsWith('ingredient:')){findIngredient(action.split(':')[1]);return true}
 if(action.startsWith('cook:')){cookRecipe(action.split(':')[1]);return true}
 return false
}
