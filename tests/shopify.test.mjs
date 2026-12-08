import test from 'node:test';
import assert from 'node:assert/strict';
import { createStorefrontClient, reconcileCheckout } from '../shopify.js';
import { adaptProducts, optionsFor, checkoutLines } from '../shopify-catalog.js';
const node = {handle:'dress',title:'Dress',description:'Sample',productType:'Dresses',availableForSale:true,featuredImage:null,variants:{pageInfo:{hasNextPage:false},nodes:[{id:'gid://shopify/ProductVariant/1',availableForSale:true,selectedOptions:[{name:'Size',value:'S'}],price:{amount:'280.00',currencyCode:'GHS'}},{id:'gid://shopify/ProductVariant/2',availableForSale:false,selectedOptions:[{name:'Size',value:'M'}],price:{amount:'290.00',currencyCode:'GHS'}}]}};
test('maps available variants and checkout merchandise',()=>{const products=adaptProducts([node]);assert.equal(products[0].price,280);assert.deepEqual(optionsFor(products[0]),['S']);assert.deepEqual(checkoutLines([{id:'dress',size:'S',quantity:2}],products),[{merchandiseId:'gid://shopify/ProductVariant/1',quantity:2}]);assert.throws(()=>checkoutLines([{id:'dress',size:'M',quantity:1}],products));});
test('rejects mismatched currency and truncated variant list',()=>{const other=structuredClone(node);other.variants.nodes[0].price.currencyCode='USD';assert.throws(()=>adaptProducts([other]));other.variants.pageInfo.hasNextPage=true;assert.throws(()=>adaptProducts([other]));});
test('paginates catalogue and rejects checkout errors',async()=>{let calls=0;const client=createStorefrontClient({domain:'example.myshopify.com',publicToken:'sample',fetcher:async(url,options)=>{const {query,variables}=JSON.parse(options.body);if(query.includes('Catalogue')){calls++;return {ok:true,json:async()=>({data:{products:{nodes:[node],pageInfo:{hasNextPage:calls===1,endCursor:'one'}}}})};}return {ok:true,json:async()=>({data:{cartCreate:{userErrors:[{message:'Unavailable'}],warnings:[],cart:null}}})};}});assert.equal((await client.products()).length,2);await assert.rejects(client.checkout([{merchandiseId:'gid://shopify/ProductVariant/1',quantity:1}]));});
test('returns checkout URL for confirmed cart',async()=>{const client=createStorefrontClient({domain:'example.myshopify.com',publicToken:'sample',fetcher:async()=>({ok:true,json:async()=>({data:{cartCreate:{userErrors:[],warnings:[],cart:{checkoutUrl:'https://example.myshopify.com/checkouts/test',totalQuantity:1}}}})})});assert.equal(await client.checkout([{merchandiseId:'gid://shopify/ProductVariant/1',quantity:1}]),'https://example.myshopify.com/checkouts/test');});

const pending={id:'gid://shopify/Cart/demo?key=secret',at:1000,items:[{id:'dress',size:'S',quantity:2}]};
const current=[{id:'dress',size:'S',quantity:3},{id:'dress',size:'M',quantity:1}];
test('closed recent Shopify cart removes only purchased quantities',async()=>{
 const r=await reconcileCheckout(pending,current,async()=>false,2000);
 assert.deepEqual(r,{state:'closed',items:[{id:'dress',size:'S',quantity:1},{id:'dress',size:'M',quantity:1}]});
});
test('unpaid open checkout and unavailable API preserve bag',async()=>{
 assert.deepEqual(await reconcileCheckout(pending,current,async()=>true,2000),{state:'open',items:current});
 assert.deepEqual(await reconcileCheckout(pending,current,async()=>{throw Error('offline')},2000),{state:'unknown',items:current});
});
test('old potentially expired checkout preserves cart',async()=>{
 assert.deepEqual(await reconcileCheckout(pending,current,async()=>false,86402000),{state:'expired',items:current});
});
test('Shopify cart status distinguishes null cart from malformed response',async()=>{
 let data={cart:null};
 const client=createStorefrontClient({domain:'example.myshopify.com',publicToken:'sample',fetcher:async()=>({ok:true,json:async()=>({data})})});
 assert.equal(await client.cartExists(pending.id),false);
 data={cart:{id:pending.id}}; assert.equal(await client.cartExists(pending.id),true);
 data={}; await assert.rejects(client.cartExists(pending.id));
});
test('checkout returns cart id and checkout URL for reconciliation',async()=>{
 const client=createStorefrontClient({domain:'example.myshopify.com',publicToken:'sample',fetcher:async()=>({ok:true,json:async()=>({data:{cartCreate:{userErrors:[],warnings:[],cart:{id:pending.id,checkoutUrl:'https://example.myshopify.com/checkouts/test',totalQuantity:1}}}})})});
 assert.deepEqual(await client.createCheckout([{merchandiseId:'gid://shopify/ProductVariant/1',quantity:1}]),{id:pending.id,url:'https://example.myshopify.com/checkouts/test'});
});
