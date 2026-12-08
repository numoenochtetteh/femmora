// Browser-safe Shopify Storefront API client. Never put an Admin or private token here.
export function createStorefrontClient({ domain, publicToken, version = '2026-10', fetcher = globalThis.fetch } = {}) {
  if (!/^[a-z0-9-]+\.myshopify\.com$/i.test(domain || '') || !publicToken || /^shpat_|^shpss_/i.test(publicToken)) throw new Error('Valid public Storefront configuration required.');
  async function request(query, variables = {}) {
    const response = await fetcher('https://' + domain + '/api/' + version + '/graphql.json', {
      method: 'POST', headers: {'Content-Type':'application/json','X-Shopify-Storefront-Access-Token':publicToken}, body: JSON.stringify({query, variables})
    });
    if (!response.ok) throw new Error('Shopify request failed (' + response.status + ').');
    const result = await response.json();
    if (result.errors?.length || !result.data) throw new Error('Shopify could not complete the request.');
    return result.data;
  }
  async function products() {
    const result = [];
    let after = null;
    do {
      const {products: page} = await request(`query Catalogue($after:String){products(first:50,after:$after){pageInfo{hasNextPage endCursor} nodes{id handle title description productType createdAt availableForSale images(first:8){nodes{url altText}} featuredImage{url altText} variants(first:100){pageInfo{hasNextPage} nodes{id title availableForSale selectedOptions{name value} compareAtPrice{amount currencyCode} price{amount currencyCode}}}}}}`, {after});
      result.push(...page.nodes);
      if (page.pageInfo.hasNextPage && (!page.pageInfo.endCursor || page.pageInfo.endCursor === after)) throw new Error('Invalid catalogue pagination.');
      after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
    } while (after);
    return result;
  }
  async function createCheckout(lines) {
    if (!lines.length || lines.some(line => !/^gid:\/\/shopify\/ProductVariant\/\d+$/.test(line.merchandiseId) || !Number.isInteger(line.quantity) || line.quantity < 1)) throw new Error('Invalid cart lines.');
    const {cartCreate} = await request(`mutation Checkout($input:CartInput!){cartCreate(input:$input){cart{id checkoutUrl totalQuantity} userErrors{message} warnings{message}}}`, {input:{lines}});
    if (cartCreate.userErrors?.length || cartCreate.warnings?.length || !cartCreate.cart?.checkoutUrl || cartCreate.cart.totalQuantity !== lines.reduce((sum,line)=>sum+line.quantity,0)) throw new Error('Your bag could not be confirmed. Review quantities and availability.');
    const url = new URL(cartCreate.cart.checkoutUrl);
    if (url.protocol !== 'https:') throw new Error('Invalid checkout URL.');
    return {url:url.href,id:cartCreate.cart.id};
  }
  async function checkout(lines) { return (await createCheckout(lines)).url; }
  async function cartExists(id) {
    if (typeof id !== 'string' || !id.startsWith('gid://shopify/Cart/')) throw new Error('Invalid cart ID.');
    const data = await request('query PendingCart($id:ID!){cart(id:$id){id}}', {id});
    if (!Object.prototype.hasOwnProperty.call(data,'cart')) throw new Error('Missing cart response.');
    return data.cart !== null;
  }
  return { request, products, checkout, createCheckout, cartExists };
}

 // Never infer completion from a network error or an old, potentially expired cart.
export async function reconcileCheckout(pending, current, cartExists, now = Date.now()) {
  if (!pending || !Array.isArray(pending.items) || typeof pending.id !== 'string' || !Number.isFinite(pending.at)) return {state:'invalid',items:current};
  const age = now-pending.at;
  if (age < 0 || age > 86400000) return {state:'expired',items:current};
  try { if (await cartExists(pending.id) !== false) return {state:'open',items:current}; }
  catch { return {state:'unknown',items:current}; }
  // Only subtract the quantities included in this checkout.
  const purchased = new Map(pending.items.map(x=>[JSON.stringify([x.id,x.size]),x.quantity]));
  return {state:'closed',items:current.map(x=>({...x,quantity:Math.max(0,x.quantity-(purchased.get(JSON.stringify([x.id,x.size]))||0))})).filter(x=>x.quantity>0)};
}
