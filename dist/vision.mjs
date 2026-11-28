import {types,colors} from './core.mjs';

const patternPrompts = {
  solid:'plain solid color with no print', striped:'repeating stripes', checked:'checks or plaid',
  floral:'a floral print', graphic:'printed graphics, lettering, or a large logo'
};
const labelGroups = [
  Object.fromEntries([...Object.keys(types),'No clothing'].map(type=>[type,type.toLowerCase()])),
  Object.fromEntries(Object.keys(colors).filter(color=>color!=='other').map(color=>[color,color])),
  patternPrompts
];
const resultKey = (group,label) => Object.keys(group).find(key=>group[key]===label);
let pipelinePromise;
let currentProgress;

async function classifier() {
  if (!pipelinePromise) {
    pipelinePromise = import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1')
      .then(({env,pipeline}) => {
        env.allowLocalModels = false;
        env.backends.onnx.wasm.numThreads = 1;
        return pipeline('zero-shot-image-classification','Xenova/clip-vit-base-patch32',{
          dtype:'q8', device:'wasm', progress_callback:event=>currentProgress?.(event)
        });
      })
      .catch(error => {
        pipelinePromise = undefined;
        throw error;
      });
  }
  return pipelinePromise;
}

export async function autoTag(image, progress) {
  currentProgress = progress;
  try {
    const classify = await classifier();
    progress({status:'classifying'});
    const templates = [
      'a fashion product photograph showing {}',
      'a fashion product photograph with {} as the main clothing color',
      'a product photograph of a garment with {}'
    ];
    const result = [];
    for (let i=0; i<labelGroups.length; i++) {
      result.push(await classify(image,Object.values(labelGroups[i]),{hypothesis_template:templates[i]}));
    }
    const bestType = resultKey(labelGroups[0],result[0][0]?.label);
    const best = (index, margin, minimum) => {
      const [first, second] = result[index];
      return first?.score >= minimum && first.score - second?.score > margin
        ? resultKey(labelGroups[index],first.label) : 'other';
    };
    return {
      type: Object.hasOwn(types,bestType) ? bestType : '',
      color: best(1,0.07,0.25),
      pattern: best(2,0.22,0.65),
      alternatives: result[0].map(match=>resultKey(labelGroups[0],match.label)).filter(type=>Object.hasOwn(types,type)).slice(0,3)
    };
  } finally {
    currentProgress = null;
  }
}

export async function preparePhoto(file) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type)) {
    throw new Error('Choose a JPG, PNG, or WebP photo.');
  }
  if (file.size > 16*1024*1024) throw new Error('Choose a photo smaller than 16 MB.');
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('This photo could not be opened. Try exporting it as a new JPG.');
  }
  const canvas = document.createElement('canvas');
  try {
    if (bitmap.width*bitmap.height > 32_000_000) throw new Error('Choose a photo under 32 megapixels.');
    const scale = Math.min(1,720/Math.max(bitmap.width,bitmap.height));
    canvas.width = Math.max(1,Math.round(bitmap.width*scale));
    canvas.height = Math.max(1,Math.round(bitmap.height*scale));
    const ctx = canvas.getContext('2d',{alpha:false});
    ctx.fillStyle = '#f3efe5';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    for (const quality of [0.8,0.65,0.48,0.3]) {
      const url = canvas.toDataURL('image/jpeg',quality);
      if (url.startsWith('data:image/jpeg;base64,') && url.length < 320_000) return url;
    }
    throw new Error('This photo could not be compressed. Try a smaller image.');
  } finally {
    bitmap.close();
  }
}
