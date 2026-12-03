# ToiPlanner

Қазақстанда той ұйымдастыруға арналған веб-қосымша (React End-Term жобасы).

## Іске қосу
```bash
npm install
npm run dev      # http://localhost:5173
npm test
npm run build && npm run preview   # PWA тек build нұсқасында жұмыс істейді
```
`.env` болмаса қосымша **демо режимінде** ашылады (деректер браузерде).
Кіру бетінде «Демо деректерді жүктеу» → client@demo.kz / family@demo.kz / owner@demo.kz.

## Firebase қосу (тапсыру үшін міндетті)
1. console.firebase.google.com → жаңа жоба → Authentication: Email/Password → Firestore Database (production mode).
2. Web app тіркеп, мәндерді `.env.local` файлына жазыңыз (үлгі: `.env.example`).
3. Ережелерді орналастыру: `npx firebase-tools deploy --only firestore:rules --project <id>`
   (немесе `firestore.rules` мәтінін консольдегі Rules бетіне қойып, Publish).
4. Мейрамхана қызметкері: сол адам тіркелген соң консольде `staff/{оның UID}` құжатын жасаңыз:
   `restaurantIds` (array) = `["r1"]`. UID «Мейрамхана панелі» бетінде көрінеді.

## Vercel-ге орналастыру
GitHub-қа жүктеп, Vercel-де Import → Framework: Vite → төрт `VITE_FIREBASE_*` айнымалысын қосып, Deploy.
Firebase Authentication → Settings → Authorized domains тізіміне Vercel доменін қосыңыз.

## Орта айнымалылары
`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`

## API
| Сұраныс | Сипаттама |
|---|---|
| `GET /api/restaurants` | `q, city, district, cuisine, eventType, minPrice, maxPrice, maxTotal, guests, rating, parking, stage, sound, accessible, tamada, sort (price_asc, price_desc, rating, capacity), page, size, ids` → `{items,total,page,pages,size}` |
| `GET /api/restaurant?id=r1` | Толық ақпарат; табылмаса 404 |

Каталог — 120 демо мейрамхана (`shared/catalog.js`, extended fake API, Vercel функциялары).

## Firestore деректер моделі
`users/{uid}` · `staff/{uid}` · `projects/{id}` (+ `private/finance`, `guests`, `tables`, `tasks`, `expenses`, `activity`) ·
`invites/{token}` · `slots/{restaurant_hall_date_session}` · `bookings/{id}` (+ `private/terms`, `extras`, `claims`, `reports/v{n}`, `comments`, `payments/{requestKey}`)

## Курс талаптары қайда
| Талап | Орны |
|---|---|
| Негізгі нысан (Items) | Мейрамханалар: `/restaurants`, `/restaurants/:id` |
| Екінші нысан, толық CRUD | Қонақтар (сондай-ақ тойлар, тапсырмалар, шығындар) |
| Бизнес операция | Зал брондау → растау → соңғы есеп → төлем (`services/bookings.js`) |
| Nested routes, lazy, 404, protected | `App.jsx`, `components/Layout.jsx` |
| Custom hooks | `useDebounce`, `useAsync`, `useAction`, `useCollection`, `useBooking`, `useDashboard`, `useOnline` |
| Global state | Auth, Favorites, I18n, Toast context |
| Қабаттар | `domain/` (таза логика), `services/`, `hooks/`, `components/`, `pages/` |
| PWA | `vite.config.js`: manifest, service worker, `/api` үшін NetworkFirst; `/offline` |

## Іске асырылған
Каталог (іздеу, сүзгі, сұрыптау, беттеу, URL), салыстыру, таңдаулылар, брондау және қос бронға тыйым,
отбасы шақыруы мен рұқсаттар, қонақтар/үстелдер/CSV, бюджет, тапсырмалар, қосымша тапсырыс, залал талабы,
есеп нұсқалары, демо төлем және қайтарым, басып шығару арқылы PDF, қазақша/орысша интерфейс.

## Әлі жоқ / шектеулер
- Той мамандары, чаттар, хабарламалар, құжат/фото жүктеу, цифрлық шақыру, пікірлер мен даулар, әкімші, мейрамхана ақпаратын өңдеу, менеджер тағайындау.
- Телефонмен кіру, профиль суреті жоқ.
- Брон күні бойынша каталог сүзгісі жоқ (бостық мейрамхана бетінде көрінеді).
- Брон бағасы клиентте есептеледі, мейрамхана растар алдында тексереді. Есеп қалдығы жабылар кезде клиент кодында тексеріледі (серверлік Cloud Function жоқ).
- Мерзімі өткен брон оқылған кезде есептеледі; фондық жұмыс жоқ.
- Есеп жолдарының атаулары қазақша сақталады.
- `firestore.rules` эмуляторда тексерілмеген: Firebase қосылған соң негізгі сценарийлерді қолмен өтіңіз.
- Төлем интеграциясы және фискалдық чек жоқ.
