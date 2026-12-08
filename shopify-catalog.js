// Adapt Shopify's authoritative catalogue to the existing FEMMORA UI.
export function adaptProducts(nodes) {
  return nodes.filter(p => /^[a-z0-9-]+$/.test(p.handle)).map(p => {
    if (p.variants.pageInfo.hasNextPage) throw new Error('Product has more variants than supported: ' + p.handle);
    const variants = p.variants.nodes.map(v => ({
      id: v.id, available: v.availableForSale, price: Number(v.price.amount), currency: v.price.currencyCode, compareAt: v.compareAtPrice?.currencyCode === v.price.currencyCode ? Number(v.compareAtPrice.amount) : null,
      label: v.selectedOptions.filter(o => !(o.name === 'Title' && o.value === 'Default Title')).map(o => o.value).join(' / ') || 'One size'
    }));
    if (!variants.length || variants.some(v => v.currency !== 'GHS' || !Number.isFinite(v.price) || v.price < 0)) throw new Error('Unexpected product price or currency.');
    if (new Set(variants.map(v=>v.label)).size !== variants.length) throw new Error('Ambiguous variant options.');
    const type = p.productType.trim().toLowerCase();
    const category = /dress/.test(type) ? 'Dresses' : /set|coord/.test(type) ? 'Sets' : /bottom|short|trouser|skirt|jean/.test(type) ? 'Bottoms' : /top|shirt|blouse|tank/.test(type) ? 'Tops' : 'Other';
    const image = p.featuredImage?.url;
    let remoteImage = null;
    if (image) { const url = new URL(image); if (url.protocol === 'https:' && (url.hostname === 'cdn.shopify.com' || url.hostname.endsWith('.shopifycdn.com'))) remoteImage = url.href; }
    const images = [...new Set([remoteImage, ...(p.images?.nodes || []).map(i=>{try {const u=new URL(i.url);return u.protocol==='https:' && (u.hostname==='cdn.shopify.com'||u.hostname.endsWith('.shopifycdn.com'))?u.href:null;}catch{return null;}})].filter(Boolean))];
    return {images,createdAt:p.createdAt, onSale:variants.some(v=>v.available && v.compareAt>v.price),id:p.handle,name:p.handle==='femmora-test-dot-halter-mini' ? p.title.replace(/^TEST ONLY\s*[—–-]\s*/i,'') : p.title,category,price:Math.min(...variants.map(v=>v.price)),color:p.variants.nodes[0].selectedOptions.find(o=>/^colou?r$/i.test(o.name))?.value || '',description:p.description,details:[],remoteImage,variants,shopify:true,available:p.availableForSale};
  });
}
export const optionsFor = product => product.variants?.filter(v=>v.available).map(v=>v.label) || [];
export const variantFor = (product,label) => product?.variants?.find(v=>v.label===label && v.available);
export function checkoutLines(cart, products) {
  return cart.map(item => {
    const v = variantFor(products.find(p=>p.id===item.id),item.size);
    if (!v) throw new Error('A selected item is no longer available.');
    return {merchandiseId:v.id,quantity:item.quantity};
  });
}
