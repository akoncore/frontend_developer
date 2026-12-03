import { findRestaurant } from '../shared/catalog.js';
// GET /api/restaurant?id=r1
export default function handler(req, res) {
  const item = findRestaurant(new URL(req.url, 'http://x').searchParams.get('id'));
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.statusCode = item ? 200 : 404;
  res.end(JSON.stringify(item || { error: 'not_found' }));
}
