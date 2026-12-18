# Car Rental — verified renters, simple prepay

A full-stack car rental website. Renters confirm their email, verify their driver's licence with a live selfie and face match, pick dates on a calendar, sign the contract online and pay a small prepay (10–20%). Only then do they see the exact pickup place and the owner's phone. Admins approve licences, manage cars and follow bookings.

![Home page](docs/screenshots/home.jpg)

| Browse and search | Car page with booking calendar | Sign up |
|---|---|---|
| ![Car list with search filters](docs/screenshots/cars.jpg) | ![Car details, price and booking](docs/screenshots/car.jpg) | ![Sign-up form](docs/screenshots/signup.jpg) |

## Features

- **Accounts:** sign up, log in, log out, profile. Passwords hashed with bcrypt, sessions as signed JWT cookies (jose).
- **Email check:** a one-time code sent by email (Nodemailer + Gmail); in demo mode the code shows on screen.
- **Licence check:** ID photo plus a live selfie, matched with face-api.js (TensorFlow.js), then approved by an admin.
- **Search:** by car name, brand or type, city and price range.
- **Booking:** calendar dates with already-booked days blocked, weekly discount, contract signing, online prepay.
- **Privacy by step:** pickup address and owner phone appear only after the prepay.
- **Admin panel:** approve licences, add and edit cars, see all bookings.

## Tech stack

| Part | Tools |
|---|---|
| Framework | Next.js 16 (App Router, route handlers), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Database | Prisma ORM, SQLite (easy to switch to Postgres) |
| Auth | bcryptjs, jose (JWT) |
| Face match | @vladmandic/face-api, TensorFlow.js |
| Email | Nodemailer |

## Project layout

- `src/app/` — pages (cars, bookings, login, register, verify, profile, admin)
- `src/app/api/` — API routes: auth, cars, bookings (sign, pay, cancel), licence verification
- `src/lib/` — auth, booking rules, contract text, email, verification
- `src/components/` — shared UI (nav, search bar, car card)
- `prisma/schema.prisma` — data model: User, Verification, Car, Booking
- `public/models/` — face detection and recognition models

## Run it locally

1. Install: `pnpm install` (run `pnpm approve-builds --all` if asked)
2. Copy `.env.example` to `.env` and set `AUTH_SECRET` to a long random string
3. Create the database: `pnpm exec prisma db push`
4. Start: `pnpm dev` and open http://localhost:3000

Optional: set `GMAIL_USER` and `GMAIL_PASS` (a Gmail app password) to send real email codes.

## Status

A working demo. Payments are simulated; the next steps for production are a real card payment provider, a hosted ID-verification service and a Postgres database.

## About

Built by Giorgi Kharatishvili with AI-assisted programming (Claude Code). See also [PockFit](https://github.com/Xarataa/pockfit), a live fitness coaching app.
