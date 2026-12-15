# Eklavya Public School – Bal Mela 2026
Complete Stall Feedback & Admin Management System (Junagadh, Gujarat)

## 1. Architecture
- `public-review/`: Visitor QR review portal (`review.html?stall=STALL-001` .. `STALL-074`) strictly implementing the 6-section Bal Mela 2026 Review Form (Full Name, Mobile Number, 1–10 Experience Dropdown, Liked Most 2–3 lines, 8 Stall Nomination Parameters A–H, Suggestions).
- `admin-dashboard/`: Secured Firebase Auth admin console for configuring 74 stalls, generating/downloading PNG/ZIP/A4 QR sheets, viewing real-time Chart.js analytics, and exporting multi-sheet SheetJS `.xlsx` reports.
- `backend/`: Node.js + Express REST API using Firebase Admin SDK with token verification, CORS protection, and rate limiting.

## 2. Setup & Deployment
1. Create a Firebase project and enable **Authentication (Email/Password)** and **Cloud Firestore**.
2. Deploy `firebase/firestore.rules` and `firebase/firestore.indexes.json`.
3. Create an admin user in Firebase Authentication and set custom claim `{ "admin": true }` (or add their UID to the `admins/{uid}` collection).
4. Deploy `backend/` to Render with `.env` variables configured, then run `npm run seed` to initialize `STALL-001` through `STALL-074`.
5. Deploy `public-review/` and `admin-dashboard/` as two separate Firebase Hosting targets (`review` and `admin`).
