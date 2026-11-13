# Learning Guide: Women Safety (React + Node + Express)

Intha guide-la project-la use panna ovvoru concept-um 4 parts-la irukku:
**Concept** (enna), **Why** (project-la edhukku), **Where** (ethu file-la paakkalaam), **Practice** (neeye try panna oru task).

Rule: oru concept puriyala na next-ku poga vendaam. File-a open pannu, code-a paathu, practice-a try pannu.

---

## Part 1: Frontend (React)

### 1. Component & JSX
- **Concept:** Component = oru reusable UI part (oru function). JSX = JavaScript-kulla HTML maadhiri ezhudhuradhu. `class` badhila `className` use pannuvom, because `class` JavaScript-la reserved word.
- **Why:** Home, Contacts, SOS ovvoru page-um oru component. Reuse pannalaam, maintain easy.
- **Where:** `src/pages/Home.jsx`, `src/pages/Helplines.jsx` (simple-aana components).
- **Practice:** `Helplines.jsx`-la ungaloda oru local number (e.g. oru relative) hard-code panni list-la add pannu. Browser-la theriyudha paaru.

### 2. Props & children
- **Concept:** Props = parent component, child-ku anuppura data. `children` = oru component-kulla vara content.
- **Why:** Login pannala na page-a kaata koodadhu. `ProtectedRoute` apdi page-a "wrap" pannum.
- **Where:** `src/ProtectedRoute.jsx` (`{ children }`), `src/LocationMap.jsx` (`lat`, `lng` props).
- **Practice:** `LocationMap`-ku `zoom` nu oru prop add pannu (`d` value-a athula irundhu calculate pannu).

### 3. useState
- **Concept:** Data maarum bodhu screen-um update aaganum na `useState` use pannuvom. `const [count, setCount] = useState(0)`: `count` current value, `setCount` maatha function.
- **Why:** Form fields, contacts list, SOS countdown ellam maarum data.
- **Where:** `src/pages/Contacts.jsx` (`name`, `phone`, `contacts`, `error`), `src/pages/SOS.jsx` (`count`).
- **Practice:** `Contacts.jsx`-la contacts count-a kaatura `<p>Total: ...</p>` add pannu.

### 4. useEffect
- **Concept:** Page load aana apram nadakkanum-nu vendiya velai (server-la irundhu data edukkuradhu). `useEffect(() => {...}, [])`: `[]` na "first time mattum".
- **Why:** Contacts page open aana udane server-la irundhu contacts load aaganum.
- **Where:** `src/pages/Contacts.jsx` (`api.get("/contacts")`), `src/pages/SOS.jsx` (location refresh).
- **Practice:** `[]`-a remove pannitu browser console-la `console.log` potu enna nadakkudhu paaru (infinite loop varum, athukku karanam yosi, apram revert pannu).

### 5. React Router
- **Concept:** Oru single page app-la multiple "pages" create pannuradhu. `Routes`, `Route`, `NavLink`, `Navigate`.
- **Why:** `/sos`, `/contacts`, `/login` ellam separate URL.
- **Where:** `src/App.jsx`, `src/main.jsx` (`BrowserRouter`), `src/ProtectedRoute.jsx` (`Navigate`).
- **Practice:** Oru puthu page `/about` create panni nav-la link add pannu.

### 6. Async / Await & fetch
- **Concept:** Server-ku request anuppa neram aagum. `await` response varra varaikum wait pannum. `try/catch` errors-a handle pannum.
- **Why:** Login, contacts, SOS ellam server calls.
- **Where:** `src/api.js` (ellaa requests-um inga irundhu pogum), `src/pages/Login.jsx` (`submit`).
- **Practice:** `api.js`-la `console.log(method, url)` add pannu. Edhellam call aagudhu nu paaru.

### 7. Context API
- **Concept:** Ellaa components-kum theva-pada data (logged-in user)-va props-a pass pannama share pannuradhu.
- **Why:** Navbar-um, ProtectedRoute-um, Login-um ellaathukum "user yaaru" nu theriyanum.
- **Where:** `src/AuthContext.jsx` (`AuthProvider`, `useAuth`).
- **Practice:** `App.jsx`-la user name-oda email-um kaattu (`user.email`).

### 8. Browser Geolocation API
- **Concept:** `navigator.geolocation.getCurrentPosition` browser-oda built-in feature. User permission kuduthaa dhaan work aagum, HTTPS or localhost-la mattum.
- **Why:** SOS-ku location edukka.
- **Where:** `src/pages/SOS.jsx` (`getLocation`).
- **Practice:** Location permission-a block panni SOS press pannu. Enna message varudhu? Yen apdi varudhu nu code-la kandupidi.

---

## Part 2: Backend (Node + Express)

### 9. Node.js & Express
- **Concept:** Node = browser-ku veliya JavaScript run panna. Express = Node-la web server easy-a create panna library.
- **Why:** Data (users, contacts) server-la safe-a save aaganum.
- **Where:** `server/index.js`.
- **Practice:** `app.get("/api/ping", (req, res) => res.json({ ok: true }))` add pannu. Browser-la `localhost:4000/api/ping` open pannu.

### 10. REST API & HTTP methods
- **Concept:** `GET` = data edukka, `POST` = puthusa create, `DELETE` = azhikka. Status codes: `200` OK, `201` created, `400` thappu request, `401` login illa, `404` kidaikala.
- **Why:** Frontend-um backend-um pesura common language.
- **Where:** `server/index.js` (`/api/contacts`, `/api/reports`).
- **Practice:** Contacts-ku `PUT` route (name maatha) yezhudhu.

### 11. Middleware
- **Concept:** Request route-ku pogura munnadi nadu-la nikkura function. `next()` kudutha thaan route-ku pogum.
- **Why:** Ovvoru route-layum login check ezhudha vendaam.
- **Where:** `server/auth.js` (`requireAuth`), `express.json()`.
- **Practice:** `requireAuth`-la `console.log(req.method, req.path)` add pannu.

### 12. Password hashing (bcrypt)
- **Concept:** Password-a appadiye save panna koodadhu. `bcrypt` adha oru hash-a maathi save pannum, thirumba password-a edukka mudiyadhu.
- **Why:** Database leak aanalum users-oda passwords safe.
- **Where:** `server/index.js` (`bcrypt.hash`, `bcrypt.compare`).
- **Practice:** `server/data/db.json` open panni password field-a paaru. Plain text-a irukka?

### 13. JWT authentication
- **Concept:** Login aana apram server oru signed token kudukkum. Frontend adha ovvoru request-layum anuppum (`Authorization: Bearer ...`). Server token-a verify panni user yaarunu therinjukkum.
- **Why:** Ovvoru user-um avanga data-va mattum paakkanum.
- **Where:** `server/auth.js` (`signToken`, `requireAuth`), `src/api.js` (header-la token).
- **Practice:** Browser DevTools, Application tab, Local Storage-la `ws_token` paaru. Adha jwt.io-la paste panni, ulla enna irukku nu paaru.

### 14. Vite proxy
- **Concept:** Development-la frontend (5173), backend (4000) vera ports. Proxy `/api` requests-a backend-ku forward pannum.
- **Where:** `vite.config.js`.
- **Practice:** Proxy-a remove pannitu login try pannu. Enna error varudhu?

### 15. watchPosition & useRef (live location)
- **Concept:** `getCurrentPosition` oru thadava location tharum. `watchPosition` location maarum bodhellam thirumba thirumba call aagum. `useRef` oru value-a save pannum, aana maarina screen re-render aagadhu (timer ids, watch ids-ku useful).
- **Why:** Contacts-ku live-a nagarura marker kaatta.
- **Where:** `src/useLiveShare.js` (custom hook), `src/geo.js`.
- **Practice:** `useLiveShare.js`-la 4000 (4 seconds) value-a 10000 aaki, map update slow aaguthaa paaru.

### 16. Custom hook
- **Concept:** `use...` nu peru vaikkura function, athula useState/useEffect use pannalaam. Same logic-a pala pages-la reuse panna.
- **Where:** `useLiveShare` Contacts, SOS, Journey moonu pages-layum use aagudhu.
- **Practice:** `useLocalStorage.js` pathi padichitu, athe maadhiri `useOnline` hook (internet iruka illaya) ezhudhu.

### 17. Polling (public tracking page)
- **Concept:** Page thaniya ovvoru 5 second-kum server-a keatkum (`setInterval` + fetch). Simple-a "live" feel kodukkum. Periya apps WebSocket use pannum.
- **Where:** `src/pages/Track.jsx`.
- **Practice:** Interval-a 5000-la irundhu 2000 aaki Network tab-la requests paaru. Cleanup (`clearInterval`) yen thevai?

### 18. Background job on the server (Safe Journey)
- **Concept:** Server-la `setInterval` ovvoru 30 second-um "due time thandiducha?" nu check pannum. User-oda phone off-a irundhaalum alert pogum.
- **Why:** Frontend code-ku phone off-na run aagadhu, server-ku aagum.
- **Where:** `server/index.js` (`checkMissedJourneys`). Status-a "missed"-nu mudhalla maathittu apram SMS anuppurathu, so rendu thadava alert pogaadhu.
- **Practice:** `.env`-la `JOURNEY_CHECK_MS=1000` vechu, 1 minute journey start panni terminal-la log paaru.

### 19. Unguessable links & privacy
- **Concept:** Tracking link-la random token (`crypto.randomBytes`) irukku, so yaaralayum guess panna mudiyadhu. Public API name and location mattum tharum, phone/email tharadhu. Link 8 manineram-la expire aagum, user stop pannalaam.
- **Where:** `server/index.js` (`GET /api/track/:token`).
- **Practice:** Yen `POST /api/track/:token/location`-ku login thevai, aana `GET`-ku thevai illa? Yosichu vilakkam ezhudhu.

### 20. MongoDB (database)
- **Concept:** MongoDB oru database. Data **collections**-la (table maadhiri) **documents**-a (JSON maadhiri) save aagum. Ex: `users` collection-la oru document: `{ id: 1, name: "Asha", email: "...", passwordHash: "..." }`.
- **Why:** Idhu MERN project (MongoDB, Express, React, Node), so data MongoDB-la thaan save aagum. Hosting restart aanaalum data safe-a irukkum.
- **Where:** `server/db.js` (`createMongoEngine`). Atlas-la **Browse Collections**-la unga data-va paakkalaam.
- **Practice:** Atlas-la `users` collection-a open pannu. Unga password plain text-a irukka, hash-a irukka? Yen hash?

### 21. Queries (find, insert, update, remove)
- **Concept:** MongoDB-la `find({ userId: 5 })` = "userId 5-a irukkura ellaa documents kudu". `$set` oru field-a maathum. `$push` oru list-la item serkum.
- **Where:** `server/index.js`: `db.find("contacts", { userId })`, `db.update("tracks", { id }, { $push: ... })`.
- **Practice:** `GET /api/contacts` route-la `sort: { id: -1 }` aaki, contacts reverse order-la varudhaa paaru.

### 22. async / await in the backend
- **Concept:** Database kitta pesa neram aagum, so ellaa db functions-um `await` vachu wait pannanum. `await` marandhaa data varaadhu, "Promise" nu varum.
- **Practice:** `server/index.js`-la `await db.find(...)`-la `await`-a edukkittu `console.log` pannu. Enna varudhu?

---

## Viva-ku ready-a irukka: self check
1. Login panna apram enna nadakkum? (frontend → API → bcrypt compare → JWT → localStorage)
2. `useEffect`-la `[]` yen?
3. Password-a yen hash pannuvom?
4. JWT-ya yaaru verify pannum, frontend-a backend-a?
5. SOS press pannina apram step-by-step enna nadakkum?
6. Phone off-a irundhaalum Safe Journey alert eppadi pogudhu?
7. Tracking link-a yaaravadhu guess panna mudiyuma? Yen?
8. MongoDB-la data eppadi save aagudhu? `db.json` vida adhu yen nalladhu?
