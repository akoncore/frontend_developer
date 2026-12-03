import { queryRestaurants } from '../shared/catalog.js';
// GET /api/restaurants?q&city&district&cuisine&eventType&minPrice&maxPrice&guests&rating&maxTotal&parking&stage&sound&accessible&tamada&sort&page&size&ids
export default function handler(req, res) {
  const params = Object.fromEntries(new URL(req.url, 'http://x').searchParams);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.statusCode = 200;
  res.end(JSON.stringify(queryRestaurants(params)));
}
