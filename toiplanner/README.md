# ToiPlanner

Қазақстанда той ұйымдастыруға арналған веб-қосымша (React End-Term жобасы).

## Іске қосу

```bash
npm install
npm run dev      # http://localhost:5173
npm test
npm run format:check  # Код форматын тексеру
npm run format        # Кодты бірыңғай форматқа келтіру
npm run build && npm run preview   # PWA тек build нұсқасында жұмыс істейді
```

`.env` болмаса қосымша **демо режимінде** ашылады (деректер браузерде).
Кіру бетінде «Демо деректерді жүктеу» → client@demo.kz / family@demo.kz / owner@demo.kz.

## Кодты қайдан оқу керек

- `src/main.jsx` → қолданбаны іске қосу және контекст провайдерлері.
- `src/App.jsx` → маршруттар мен қорғалған беттер.
- `src/pages/` → беттер; `pages/project/` → той жобасының ішкі беттері.
- `src/components/` → ортақ интерфейс, `components/booking/` → брондау блоктары.
- `src/hooks/` → деректерді жүктеу және әрекеттер күйі.
- `src/context/` → авторизация, тіл, таңдаулылар және хабарламалар.
- `src/domain/` → есептеу, валидация және рұқсаттар логикасы.
- `src/services/` → деректермен жұмыс; `services/db/` → сақтау адаптерлері.
- `src/styles/app.css` → интерфейс стильдері.
- `api/`, `shared/` → каталог API-і және ортақ демо деректері.
- `tests/` → авторизация және бизнес логика тесттері.

Әдеттегі деректер ағыны: бет → hook → service → сақтау адаптері.
Формат ережелері `.prettierrc.json` ішінде сақталған.

## Firebase қосу (тапсыру үшін міндетті)

`toiplanner-c48be` жобасында `(default)` Firestore базасы Сингапурда
(`asia-southeast1`, Standard) бапталған. Қауіпсіздік ережелері орналастырылған.
Төмендегі қадамдар басқа Firebase жобасына көшіргенде қажет.

1. console.firebase.google.com → жаңа жоба → Authentication: Email/Password және Google → Firestore Database (production mode).
2. Web app тіркеп, мәндерді `.env.local` файлына жазыңыз (үлгі: `.env.example`).
3. Ережелерді орналастыру: `npx -y firebase-tools@latest deploy --only firestore:rules --project <id>`
   (немесе `firestore.rules` мәтінін консольдегі Rules бетіне қойып, Publish).
4. Мейрамхана қызметкері: сол адам тіркелген соң консольде `staff/{оның UID}` құжатын жасаңыз:
   `restaurantIds` (array) = `["r1"]`. UID «Мейрамхана панелі» бетінде көрінеді.

## Vercel-ге орналастыру

GitHub-қа жүктеп, Vercel-де Import → Framework: Vite → төрт `VITE_FIREBASE_*` айнымалысын қосып, Deploy.
Firebase Authentication → Settings → Authorized domains тізіміне Vercel доменін қосыңыз.

## Орта айнымалылары

`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`

## API

| Сұраныс                     | Сипаттама                                                                                                                                                                                                                           |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/restaurants`      | `q, city, district, cuisine, eventType, minPrice, maxPrice, maxTotal, guests, rating, parking, stage, sound, accessible, tamada, sort (price_asc, price_desc, rating, capacity), page, size, ids` → `{items,total,page,pages,size}` |
| `GET /api/restaurant?id=r1` | Толық ақпарат; табылмаса 404                                                                                                                                                                                                        |

Каталог — 120 демо мейрамхана (`shared/catalog.js`, extended fake API, Vercel функциялары).

## Firestore деректер моделі

`users/{uid}` · `staff/{uid}` · `projects/{id}` (+ `private/finance`, `guests`, `tables`, `tasks`, `expenses`, `activity`) ·
`invites/{token}` · `slots/{restaurant_hall_date_session}` · `bookings/{id}` (+ `private/terms`, `extras`, `claims`, `reports/v{n}`, `comments`, `payments/{requestKey}`)

## Курс талаптары қайда

| Талап                               | Орны                                                                                               |
| ----------------------------------- | -------------------------------------------------------------------------------------------------- |
| Негізгі нысан (Items)               | Мейрамханалар: `/restaurants`, `/restaurants/:id`                                                  |
| Екінші нысан, толық CRUD            | Қонақтар (сондай-ақ тойлар, тапсырмалар, шығындар)                                                 |
| Бизнес операция                     | Зал брондау → растау → соңғы есеп → төлем (`services/bookings.js`)                                 |
| Nested routes, lazy, 404, protected | `App.jsx`, `components/Layout.jsx`                                                                 |
| Custom hooks                        | `useDebounce`, `useAsync`, `useAction`, `useCollection`, `useBooking`, `useDashboard`, `useOnline` |
| Global state                        | Auth, Favorites, I18n, Toast context                                                               |
| Қабаттар                            | `domain/` (таза логика), `services/`, `hooks/`, `components/`, `pages/`                            |
| PWA                                 | `vite.config.js`: manifest, service worker, `/api` үшін NetworkFirst; `/offline`                   |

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

## Google Sign-In setup

Use Node.js 24.12 or newer (required by the locked dependencies).

The Firebase project is `toiplanner-c48be`. The web app is registered as
`1:745287331051:web:f604f85ef70c595dbb62ae`. Copy `.env.example` to `.env.local`
and fill in the web app configuration from Firebase Project settings. The local
working copy has already been configured; `.env.local` is ignored by Git.

Google and email/password providers are configured in `firebase.json`. To apply
future provider changes, run:

```bash
npx -y firebase-tools@latest deploy --only auth --project toiplanner-c48be
```

Google Sign-In appears on both login and registration pages when Firebase is
configured. It opens a Google account chooser, creates the Firebase user on first
sign-in, and returns the user to the originally requested page. Firebase restores
the session on refresh. The existing logout button signs the user out. Google
Sign-In is hidden in demo mode. Closing the popup leaves the user on the form;
blocked popups and network errors show a retryable message.

For a deployed app, set all four `VITE_FIREBASE_*` values from `.env.local` in
the hosting environment and rebuild. In Firebase Authentication > Settings >
Authorized domains, add the deployed hostname (without protocol or port).
`localhost` is configured for development. Browser Google Sign-In cannot work
from a hostname that has not been authorized. Keep the Firebase default
`authDomain`; it serves the OAuth popup handler.

Manual verification: start `npm run dev`, sign in with Google, refresh a protected
page, then sign out. Repeat from registration and from a protected-page link.
Check that closing the popup allows another attempt and that email/password
sign-in still works. `npm test` covers Google SDK integration, error propagation,
session updates, logout, and demo behavior; it does not perform real Google OAuth.

Firestore is provisioned separately from Authentication. The current project's
default database is in Singapore (`asia-southeast1`) with the checked-in rules
deployed. When switching Firebase projects, complete the Firestore setup above
before using saved projects and bookings.
