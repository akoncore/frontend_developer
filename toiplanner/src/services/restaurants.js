/** @typedef {{id:string,name:string,city:string,district:string,pricePerGuest:number,capacity:number,rating:number,cuisine:string}} Restaurant */
async function request(url, signal) {
  let res;
  try {
    res = await fetch(url, { signal });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new Error('network');
  }
  if (res.status === 404) throw new Error('not_found');
  if (!res.ok) throw new Error('server');
  return res.json();
}
export const fetchRestaurants = (query, signal) => request(`/api/restaurants?${query}`, signal);
export const fetchRestaurant = (id, signal) =>
  request(`/api/restaurant?id=${encodeURIComponent(id)}`, signal);
