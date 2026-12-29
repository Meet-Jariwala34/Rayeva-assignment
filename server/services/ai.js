const { GoogleGenAI } = require('@google/genai');
const MAX_DESCRIPTION = 180;
const text = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const list = (v, max) => Array.isArray(v) ? [...new Set(v.map(x => text(x, 64)).filter(Boolean))].slice(0, max) : [];
function productInput(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  if (!name || name.length > 100 || !description || description.length > MAX_DESCRIPTION || /[\r\n]/.test(description)) return null;
  return { name, description };
}
function normalizeProduct(value) {
  const category = text(value?.category, 80), subcategory = text(value?.subcategory, 80);
  const seo_tags = list(value?.seo_tags, 10), filters = list(value?.filters, 8);
  if (!category || !subcategory || seo_tags.length < 1) throw new Error('Invalid product suggestions');
  return { category, subcategory, seo_tags, filters };
}
const schema = {
  type: 'object', required: ['category','subcategory','seo_tags','filters'],
  properties: { category: {type:'string'}, subcategory: {type:'string'}, seo_tags:{type:'array',items:{type:'string'}}, filters:{type:'array',items:{type:'string'}} }
};
const chatSchema = {
  type:'object', required:['response','mood','orderLookup'],
  properties:{response:{type:'string'},mood:{type:'integer',enum:[-1,0,1]},orderLookup:{type:'boolean'}}
};
async function generateJson(contents, responseJsonSchema) {
  if (!process.env.GEMINI_API_KEY) throw new Error('AI not configured');
  const ai = new GoogleGenAI({apiKey:process.env.GEMINI_API_KEY});
  const result = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || 'gemini-3-flash-preview', contents,
    config: {responseMimeType:'application/json',responseJsonSchema, temperature:0.3, abortSignal:AbortSignal.timeout(25000)}
  });
  return JSON.parse(result.text);
}
function sanitizeHistory(history) {
  return (Array.isArray(history) ? history : []).filter(x => ['user','bot','admin'].includes(x?.role) && typeof x.content === 'string').slice(-20).map(x => ({role:x.role,content:text(x.content,2000)}));
}
function orderIdFrom(history) {
  for (const msg of [...history].reverse()) {
    if (msg.role !== 'user') continue;
    const match = msg.content.match(/\bRAY-[A-Z0-9]{1,24}\b/i);
    if (match) return match[0].toUpperCase();
  }
  return null;
}
module.exports={productInput,normalizeProduct,schema,chatSchema,generateJson,sanitizeHistory,orderIdFrom};
