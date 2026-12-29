const test=require('node:test'),assert=require('node:assert/strict');
const {initializeDemoCatalog,seedDemoProducts}=require('../services/demoCatalog');
test('empty portfolio catalog gets three labeled demo listings without replacing products',async()=>{
 let writes=[],initialized=false;
 const Product={exists:async()=>null,init:async()=>{initialized=true;},bulkWrite:async ops=>{assert.ok(initialized);writes=ops;}};
 assert.equal(await initializeDemoCatalog(Product),'seeded');
 assert.equal(writes.length,3);
 for(const op of writes){assert.equal(op.updateOne.upsert,true);assert.ok(op.updateOne.update.$setOnInsert.published);assert.ok(op.updateOne.update.$setOnInsert.description.startsWith('Demo listing:'));assert.equal(op.updateOne.update.$set,undefined);}
 assert.equal(writes.find(x=>x.updateOne.filter.demoSku==='kitchen').updateOne.update.$setOnInsert.stock,1);
});
test('startup skips an existing catalog, unpublished demo and explicit opt-out',async()=>{
 for(const [expected,answers,enabled] of [['published',[true],true],['previously-seeded',[null,true],true],['disabled',[],false]]){
  const Product={exists:async()=>answers.shift(),init:async()=>assert.fail('must not initialize'),bulkWrite:async()=>assert.fail('must not write')};
  assert.equal(await initializeDemoCatalog(Product,{enabled}),expected);
 }
});
test('manual reseeding uses insert only and never resets existing demo stock',async()=>{
 await seedDemoProducts({bulkWrite:async ops=>{assert.equal(ops.length,3);assert.ok(ops.every(op=>Object.keys(op.updateOne.update).join('')==='$setOnInsert'));}});
});
