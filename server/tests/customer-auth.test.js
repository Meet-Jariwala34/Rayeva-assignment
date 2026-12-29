const test=require('node:test'),assert=require('node:assert/strict');
const bcrypt=require('bcrypt'),jwt=require('jsonwebtoken'),User=require('../models/user.model');
const {SignUpUser,LoginUser}=require('../controllers/login.controllers');
test('customer signup normalizes email, hashes password, creates a session and rejects duplicates',async()=>{
 const saved={exists:User.exists,create:User.create,findOne:User.findOne,key:process.env.JWT_KEY};
 let account=null;process.env.JWT_KEY='local-auth-fixture-not-production';
 User.exists=async({email})=>Boolean(account&&email.test(account.email));
 User.create=async data=>(account={...data,_id:'0123456789abcdef01234567'});
 User.findOne=async({email})=>account&&email.test(account.email)?account:null;
 const invoke=async(fn,body)=>{let status=200,json;await fn({body},{status(n){status=n;return this;},json(v){json=v;return this;}});return {status,json};};
 try{
  const pass='SamplePass123!';
  assert.equal((await invoke(SignUpUser,{name:'Test',email:'test@example.test',password:'short'})).status,400);
  const signup=await invoke(SignUpUser,{name:' Test ',email:'TEST@Example.Test ',password:pass});
  assert.equal(signup.status,201);assert.equal(account.email,'test@example.test');assert.equal(account.name,'Test');assert.notEqual(account.password,pass);assert.equal(await bcrypt.compare(pass,account.password),true);
  assert.equal(jwt.verify(signup.json.token,process.env.JWT_KEY).role,'user');assert.equal(signup.json.user.password,undefined);
  assert.equal((await invoke(SignUpUser,{name:'Test',email:'TEST@example.test',password:pass})).status,409);
  assert.equal((await invoke(LoginUser,{email:'TEST@example.test',password:pass})).status,200);
  assert.equal((await invoke(LoginUser,{email:'test@example.test',password:'wrong'})).status,401);
  assert.equal((await invoke(LoginUser,{email:'unknown@example.test',password:pass})).json.message,'Invalid email or password.');
 }finally{User.exists=saved.exists;User.create=saved.create;User.findOne=saved.findOne;if(saved.key===undefined)delete process.env.JWT_KEY;else process.env.JWT_KEY=saved.key;}
});
