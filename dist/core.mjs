export const slots = {top:'Tops',bottom:'Bottoms',onepiece:'One-pieces',shoes:'Shoes',layer:'Layers',accessory:'Accessories'};
export const types = {
  'T-shirt':'top', 'Tank top':'top', 'Polo':'top', 'Button-down shirt':'top',
  'Blouse':'top', 'Sweater':'top', 'Sweatshirt':'top', 'Hoodie':'top',
  'Jeans':'bottom', 'Trousers':'bottom', 'Chinos':'bottom', 'Shorts':'bottom',
  'Skirt':'bottom', 'Leggings':'bottom', 'Dress':'onepiece', 'Jumpsuit':'onepiece',
  'Sneakers':'shoes', 'Loafers':'shoes', 'Boots':'shoes', 'Sandals':'shoes',
  'Heels':'shoes', 'Dress shoes':'shoes', 'Flats':'shoes',
  'Blazer':'layer', 'Light jacket':'layer', 'Coat':'layer', 'Puffer jacket':'layer',
  'Cardigan':'layer', 'Bag':'accessory', 'Belt':'accessory', 'Scarf':'accessory',
  'Hat':'accessory', 'Jewelry':'accessory'
};
export const colors = {
  white:'#f6f4ea', ivory:'#e8dbc1', beige:'#bfa889', brown:'#654837', black:'#222421',
  gray:'#717372', navy:'#2e3a56', blue:'#6885a7', green:'#61764e', olive:'#666a3e',
  yellow:'#d6b751', orange:'#c77546', red:'#b34d48', burgundy:'#75384a',
  pink:'#c78294', purple:'#83658f', other:'#828679'
};
export const patterns = {solid:'Solid',striped:'Striped',checked:'Checked / plaid',floral:'Floral',graphic:'Graphic',other:'Other / unsure'};
export const levels = {1:'Casual',2:'Smart casual',3:'Dressy'};
export const weights = {1:'Light',2:'Medium',3:'Heavy'};
export const protectionOptions = {none:'Not marked',wind:'Wind-resistant',rain:'Water-resistant',both:'Wind + water-resistant'};
export const filters = {
  time:{any:'Any time',day:'Day',night:'Night'},
  weather:{any:'Any temperature',hot:'Hot',mild:'Mild',cool:'Cool',cold:'Cold'},
  conditions:{any:'Any conditions',calm:'Dry & calm',wind:'Windy',rain:'Rainy',windrain:'Wind & rain'},
  formality:{any:'Any occasion',1:'Casual',2:'Smart casual',3:'Dressy'},
  palette:{any:'Any palette',quiet:'Neutral / tonal',bold:'Color accents'}
};
export const profileFields = {
  gender:['Woman / female','Man / male','Nonbinary','Another identity','Prefer not to say'],
  style:['Feminine','Masculine','Mixed / open to all'],
  skin:['Very light','Light','Medium','Tan','Deep','Very deep','Prefer not to say'],
  build:['Slim','Average','Athletic','Broad / curvy','Another build','Prefer not to say'],
  fit:['Fitted','Regular','Relaxed','Mixed'],
  color:['Neutrals','Warm colors','Cool colors','Bold colors','No preference'],
  temperature:['I run cold','I run warm','No preference']
};
const defaultTags = {
  'Tank top':[1,1], 'Polo':[2,1], 'Button-down shirt':[2,1], 'Blouse':[2,1], 'Sweater':[2,2],
  'Sweatshirt':[1,2], 'Hoodie':[1,2], 'Jeans':[1,2], 'Trousers':[2,2], 'Chinos':[2,2],
  'Dress':[2,1], 'Jumpsuit':[2,1], 'Loafers':[2,2], 'Boots':[2,2], 'Heels':[3,1],
  'Dress shoes':[3,2], 'Flats':[2,1], 'Blazer':[2,2], 'Light jacket':[1,2], 'Coat':[2,3],
  'Puffer jacket':[1,3], 'Cardigan':[2,2], 'Scarf':[2,2], 'Belt':[2,1], 'Jewelry':[2,1]
};
export const defaultsFor = type => defaultTags[type] ?? [1,1];

const example = [
  ['tee','Ivory crewneck','T-shirt','ivory','solid',1,1,'Regular','Any'],
  ['jeans','Straight-leg denim','Jeans','blue','solid',1,2,'Regular','Any'],
  ['sneakers','White leather sneakers','Sneakers','white','solid',1,1,'Regular','Any'],
  ['jacket','Olive chore jacket','Light jacket','olive','solid',2,2,'Relaxed','Any'],
  ['blazer','Chocolate blazer','Blazer','brown','solid',3,2,'Relaxed','Any'],
  ['trousers','Charcoal trousers','Trousers','gray','solid',3,2,'Relaxed','Any'],
  ['loafers','Black penny loafers','Loafers','black','solid',3,2,'Regular','Any'],
  ['dress','Burgundy satin midi','Dress','burgundy','solid',3,1,'Regular','Feminine'],
  ['shorts','Sand chino shorts','Shorts','beige','solid',1,1,'Regular','Any'],
  ['breton','Breton stripe shirt','T-shirt','navy','striped',2,1,'Regular','Any'],
  ['coat','Olive wool overcoat','Coat','olive','solid',2,3,'Relaxed','Any','wind'],
  ['knit','Ivory crewneck knit','Sweater','ivory','solid',2,2,'Regular','Any'],
  ['rain-shell','Olive rain shell','Light jacket','olive','solid',1,1,'Relaxed','Any','both'],
  ['rain-boots','Black rain boots','Boots','black','solid',2,2,'Regular','Any','rain']
];
export const samples = example.map(([id,name,type,color,pattern,formality,weight,fit,style,protection='none']) => ({
  id:`sample-${id}`, name,type,color,pattern,formality,weight,fit,style,protection,
  image:`./assets/${id}.webp`, demo:true
}));

const neutral = new Set(['white','ivory','beige','brown','black','gray','navy']);
const warm = new Set(['ivory','beige','brown','yellow','orange','red','burgundy']);
const cool = new Set(['gray','navy','blue','green','purple','pink']);
const hue = {red:0,orange:30,yellow:60,olive:80,green:120,blue:215,purple:275,pink:330,burgundy:345};
const paletteOf = items => {
  const accent = [...new Set(items.map(item=>item.color).filter(c=>c in hue && !neutral.has(c)))];
  const angle = accent.length === 2 ? Math.abs(hue[accent[0]]-hue[accent[1]]) : 0;
  const distance = Math.min(angle,360-angle);
  if (!accent.length) return {score:4, kind:'quiet', reason:'A neutral palette ties the pieces together.'};
  if (accent.length === 1) return {score:5, kind:'bold', reason:'A single color accent gives the outfit a focal point.'};
  if (accent.length === 2 && distance <= 60) return {score:4, kind:'quiet', reason:'Related hues keep the palette cohesive.'};
  if (accent.length === 2 && distance >= 135) return {score:3, kind:'bold', reason:'Two contrasting colors create a deliberate accent.'};
  return {score:1-accent.length,kind:'bold',reason:'The palette combines several distinct color accents.'};
};

const hotTypes = new Set(['Shorts','Tank top','Sandals']);
const nighttimeColors = new Set(['black','navy','burgundy','brown']);
const thermalRange = {hot:[1,1],mild:[1,2],cool:[2,3],cold:[3,5]};
const windProtection = item => item.protection === 'wind' || item.protection === 'both';
const rainProtection = item => item.protection === 'rain' || item.protection === 'both';
const conditionRules = {
  wind:{wind:true, reason:'The outer layer is marked wind-resistant.'},
  rain:{rain:true, reason:'The outer layer and shoes are marked water-resistant.'},
  windrain:{wind:true,rain:true, reason:'The outer layer is marked for wind and rain, and the shoes are water-resistant.'}
};
const labelSubject = (formality, weather) => {
  if (formality === 3) return 'Dressed up';
  if (weather === 'cold') return 'Warm layers';
  if (formality === 2) return 'Smart casual';
  return 'Everyday ease';
};
const styleNotes = (base,layer,weather) => {
  const [first,second] = base;
  if (first.type === 'Button-down shirt' && second && types[second.type] === 'bottom') return 'Try a full tuck if you want a defined waistline.';
  if (layer && weather === 'cold') return `Wear the ${layer.type.toLowerCase()} over the base and adjust your layers as you move indoors.`;
  if (layer && layer.type === 'Blazer') return 'Try the blazer open to show the layer underneath.';
  if (second && types[second.type] === 'bottom' && first.fit === 'Relaxed' && second.fit === 'Relaxed') return 'Try rolling the sleeves or using a partial tuck if you want more definition.';
  return '';
};

function scoreLook(base, shoes, layer, accessory, options, profile) {
  const core = [...base, shoes];
  const main = layer ? [...core,layer] : core;
  const items = accessory ? [...main,accessory] : main;
  const {weather,time,formality,palette} = options;
  const target = Number(formality);
  const totalWarmth = (base.reduce((total,item)=>total+item.weight,0)/base.length) + (layer?.weight ?? 0);
  const conditions = conditionRules[options.conditions];
  const [minimum, maximum] = thermalRange[weather] ?? [1,5];
  const shellAllowance = conditions && weather !== 'cold' ? 1 : 0;
  if (totalWarmth < minimum || totalWarmth > maximum + shellAllowance) return null;
  if (weather === 'cold' && (!layer || core.some(item=>hotTypes.has(item.type)))) return null;
  if (weather === 'hot' && (base.some(item=>item.weight > 1) || layer?.weight > 1 ||
    shoes.weight > (conditions?.rain ? 2 : 1))) return null;

  const average = main.reduce((total,item)=>total+item.formality,0)/main.length;
  const spread = Math.max(...main.map(item=>item.formality)) - Math.min(...main.map(item=>item.formality));
  if (formality === '3' && (main.some(item=>item.formality===1) || average < 2.65)) return null;
  if (formality === '2' && (average < 1.5 || average > 2.65)) return null;
  if (formality === '1' && (average > 1.65 || shoes.formality > 2)) return null;

  const colorMatch = paletteOf(items);
  if (palette !== 'any' && colorMatch.kind !== palette) return null;
  const prints = items.filter(item=>item.pattern!=='solid' && item.pattern!=='other').length;
  let score = 15 + colorMatch.score - Math.max(0,prints-1)*3 - spread*1.6;
  if (target) score -= Math.abs(average-target)*2.4;
  if (time === 'night') score += average*0.5 + (main.some(item=>nighttimeColors.has(item.color)) ? 1 : 0);
  if (time === 'day') score += (3-average)*0.3 + (main.some(item=>['white','ivory','beige','blue'].includes(item.color)) ? 0.6 : 0);
  if (layer) score += weather === 'cool' || weather === 'cold' ? 1 : -0.8;
  if (accessory) score += 0.25;
  if (weather === 'cool' || weather === 'cold') {
    if (profile.temperature === 'I run cold') score += totalWarmth*0.55;
    if (profile.temperature === 'I run warm') score -= totalWarmth*0.55;
  }
  for (const item of items) {
    if (profile.fit && profile.fit !== 'Mixed' && item.fit === profile.fit && ['top','bottom','onepiece','layer'].includes(types[item.type])) score += 0.45;
    if (profile.style && item.style === profile.style) score += 0.5;
    if (profile.color === 'Warm colors' && warm.has(item.color)) score += 0.55;
    if (profile.color === 'Cool colors' && cool.has(item.color)) score += 0.55;
    if (profile.color === 'Neutrals' && neutral.has(item.color)) score += 0.55;
  }
  if (profile.color === 'Bold colors' && colorMatch.kind === 'bold') score += 1.3;

  const reasons = conditions ? [conditions.reason,colorMatch.reason] : [colorMatch.reason];
  if (weather === 'cold' || weather === 'cool' && layer) reasons.push('A layer adds warmth.');
  if (weather === 'hot') reasons.push('Lightweight pieces suit a hot day.');
  if (target === 3) reasons.push('The main pieces meet the dressier filter.');
  const tip = styleNotes(base,layer,weather);
  return {id:items.map(item=>item.id).join('|'), items, score, title:labelSubject(target || Math.round(average),weather), reasons:reasons.slice(0,3), tip};
}

export function buildLooks(items, options, profile, limit = 6) {
  const ordered = Object.fromEntries(Object.keys(slots).map(slot=>[slot,[]]));
  for (const item of items) {
    if (Object.hasOwn(types,item.type)) ordered[types[item.type]].push(item);
  }
  const missing = [];
  if (!ordered.shoes.length) missing.push('shoes');
  if (!ordered.onepiece.length && !ordered.top.length) missing.push('a top or one-piece');
  if (!ordered.onepiece.length && !ordered.bottom.length) missing.push('a bottom or one-piece');
  if (missing.length) return {looks:[],missing};
  const anchor = items.find(item=>item.id===options.anchor);
  const anchorSlot = anchor && types[anchor.type];
  if (anchorSlot) ordered[anchorSlot] = [anchor];
  const conditions = conditionRules[options.conditions];
  if (conditions) {
    ordered.layer = ordered.layer.filter(item =>
      (!conditions.wind || windProtection(item)) && (!conditions.rain || rainProtection(item)));
    if (conditions.rain) ordered.shoes = ordered.shoes.filter(rainProtection);
    if (!ordered.layer.length) {
      const properties = conditions.wind && conditions.rain ? 'wind- and water-resistant'
        : conditions.wind ? 'wind-resistant' : 'water-resistant';
      missing.push(`an outer layer marked ${properties}`);
    }
    if (!ordered.shoes.length) missing.push('shoes marked water-resistant');
    if (missing.length) return {looks:[],missing};
  }
  // Bound the search while preserving pieces most relevant to the selected weather and dress code.
  const target = Number(options.formality);
  const relevance = item => (target ? -Math.abs(item.formality-target)*2 : 0) +
    (options.weather==='hot' ? -item.weight*2 : options.weather==='cold' ? item.weight : 0);
  for (const slot of Object.keys(ordered)) ordered[slot].sort((a,b)=>relevance(b)-relevance(a)).splice(18);

  const bases = anchorSlot === 'onepiece' || !anchorSlot || ['shoes','layer','accessory'].includes(anchorSlot)
    ? ordered.onepiece.map(item=>[item]) : [];
  if (anchorSlot !== 'onepiece') {
    for (const top of ordered.top) for (const bottom of ordered.bottom) bases.push([top,bottom]);
  }
  const layers = options.weather === 'cold' || conditions || anchorSlot === 'layer' ? ordered.layer : [null,...ordered.layer];
  if (!layers.length && options.weather === 'cold') return {looks:[],missing:['a warm layer']};

  const ranked = [];
  for (const base of bases) for (const shoes of ordered.shoes) {
    // Keep the best version of each base and shoe pairing. An accessory is optional unless pinned.
    let best = null;
    for (const layer of layers) {
      const look = scoreLook(base,shoes,layer,anchorSlot==='accessory' ? anchor : null,options,profile);
      if (look && (!best || look.score > best.score)) best = look;
    }
    if (best) {
      if (anchorSlot !== 'accessory') {
        const layer = best.items.find(item=>types[item.type]==='layer') ?? null;
        for (const accessory of ordered.accessory) {
          const look = scoreLook(base,shoes,layer,accessory,options,profile);
          if (look && look.score > best.score) best = look;
        }
      }
      ranked.push(best);
    }
  }
  const looks = [];
  while (ranked.length && looks.length < limit) {
    const overlapPenalty = candidate => Math.max(0,...looks.map(look=> {
      const repeated = candidate.items.filter(item=>look.items.some(other=>other.id===item.id && item.id!==anchor?.id)).length;
      return repeated*1.25;
    }));
    ranked.sort((a,b)=>(b.score-overlapPenalty(b))-(a.score-overlapPenalty(a)) || a.id.localeCompare(b.id));
    looks.push(ranked.shift());
  }
  return {looks,missing:[]};
}
