const mongoose = require('mongoose');

//Schemas
const productSchema = new mongoose.Schema({
    name: { type: String, trim: true, maxlength: 100 }, // additive for existing products
    pricePaise: {type:Number,min:1,max:100000000,validate:Number.isSafeInteger},
    stock: {type:Number,min:0,max:1000000,validate:Number.isSafeInteger},
    demoSku: {type:String,enum:["care","kitchen","daily"],unique:true,sparse:true},
    published: {type:Boolean,default:false},
    imageData: {type:Buffer,select:false},
    imageUrl: {type:String,default:"",maxlength:500},
    //The description that is given by the employee to the company
    description : {
        type : String,
        required : true
    },
    //Ai suggested category and subcategory for the product
    category : String,
    subCategory : String,
    //5-10 Ai suggested tags  for the product to be used in the website for better search and seo
    seoTags : [String],
    filter : [String],  //few Ai suggested filters for the product to be used in the website for better search and seo
    aiMetaData : {
        promptUsed : String,
        aiResponse : Object,
        processedAt : {
            type : Date,
            default : Date.now
        }
    }
});

//Model
productSchema.index({published:1,_id:-1});
productSchema.index({published:1,category:1,_id:-1});
productSchema.index({published:1,subCategory:1});
productSchema.index({published:1,stock:1});
productSchema.index({published:1,seoTags:1});
productSchema.index({published:1,filter:1});
const Product = mongoose.model('Product', productSchema);

module.exports = Product;
