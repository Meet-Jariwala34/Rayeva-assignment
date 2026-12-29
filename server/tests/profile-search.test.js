const test=require('node:test'),assert=require('node:assert/strict');
const {normalizeName,getProfile,updateProfile}=require('../controllers/profile.controller');
const {searchConditions}=require('../controllers/shop.controller');
const User=require('../models/user.model');
test('search splits bounded terms and treats regex metacharacters literally',()=>{
 const conditions=searchConditions(' kitchen [set] ');
 assert.equal(conditions.length,2);
 assert.ok(conditions[0].$or[0].name.test('Reusable Kitchen Set'));
 assert.ok(conditions[1].$or[0].name.test('[set]'));
 assert.equal(conditions[1].$or[0].name.test('set'),false);
 assert.deepEqual(searchConditions('   '),[]);
 assert.deepEqual(searchConditions({$ne:null}),[]);
 assert.equal(searchConditions('a b c d e f g h').length,6);
});
test('profile can only read and change authenticated owner name, never password or identity',async()=>{
 const previous={findById:User.findById,findByIdAndUpdate:User.findByIdAndUpdate};let lookup,change,field,output;
 const fixture={_id:'owner',name:'Existing',email:'owner@example.test',password:'never-send',lastConversation:['secret']};
 const res={status(code){this.code=code;return this;},json(v){output=v;return this;}};
 User.findById=id=>{lookup=id;return {select:fields=>{field=fields;return {lean:async()=>fixture};}}};
 User.findByIdAndUpdate=(id,patch)=>{change={id,patch};return {select:fields=>{field=fields;return {lean:async()=>({...fixture,name:patch.$set.name})};}}};
 try{await getProfile({auth:{id:'owner'},query:{id:'attacker'}},res,e=>{throw e;});assert.equal(lookup,'owner');assert.equal(field,'_id name email');assert.deepEqual(output.user,{id:'owner',name:'Existing',email:'owner@example.test'});
 await updateProfile({auth:{id:'owner'},body:{name:' New name ',id:'attacker',email:'attacker@example.test',password:'bad'}},res,e=>{throw e;});assert.deepEqual(change,{id:'owner',patch:{$set:{name:'New name'}}});assert.equal(output.user.name,'New name');assert.equal(output.user.password,undefined);assert.equal(normalizeName(' '),null);assert.equal(normalizeName('a'.repeat(101)),null);}
 finally{User.findById=previous.findById;User.findByIdAndUpdate=previous.findByIdAndUpdate;}
});
