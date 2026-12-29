const demos=[
 {demoSku:'care',name:'Everyday Care Kit',description:'Demo listing: a personal care essentials kit.',category:'Personal care',pricePaise:49900,stock:5,seoTags:['care','essentials'],filter:['Personal care']},
 {demoSku:'kitchen',name:'Reusable Kitchen Set',description:'Demo listing: everyday kitchen accessories.',category:'Home & kitchen',pricePaise:79900,stock:1,seoTags:['kitchen','reusable'],filter:['Home']},
 {demoSku:'daily',name:'Daily Essentials Bundle',description:'Demo listing: a bundle for everyday use.',category:'Everyday essentials',pricePaise:34900,stock:8,seoTags:['daily','essentials'],filter:['Lifestyle']}
];
const publishedFilter={published:true,pricePaise:{$gt:0},name:{$type:'string',$ne:''}};
async function seedDemoProducts(Product){
 // $setOnInsert never changes an existing listing, including depleted stock.
 await Product.bulkWrite(demos.map(p=>({updateOne:{filter:{demoSku:p.demoSku},update:{$setOnInsert:{...p,published:true}},upsert:true}})),{ordered:false});
}
async function initializeDemoCatalog(Product,{enabled=true}={}){
 if(!enabled)return 'disabled';
 // Do not interfere with real catalogs or intentionally unpublished demos.
 if(await Product.exists(publishedFilter))return 'published';
 if(await Product.exists({demoSku:{$in:demos.map(p=>p.demoSku)}}))return 'previously-seeded';
 await Product.init(); // Ensure the unique sparse demoSku index exists before upsert.
 await seedDemoProducts(Product);
 return 'seeded';
}
module.exports={seedDemoProducts,initializeDemoCatalog};
