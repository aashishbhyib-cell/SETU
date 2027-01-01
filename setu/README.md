# SETU: Phase 1

Status: code written, NOT installed, built or run yet.

## Setup (works from a phone browser with GitHub Codespaces)
1. Upload these files to a private GitHub repo and open a Codespace.
2. Create a Supabase project. In SQL Editor, run `supabase/migrations/0001_core.sql`.
3. Supabase Auth: enable the Phone provider. For development only, turn phone confirmation off.
4. `cp .env.example .env.local`, then fill the project URL and anon key. Never add the service_role key here.
5. `npm install && npm audit && npm run dev`, then open the forwarded port 3000.

## Test
- Create an account, log in, and see the Parent dashboard.
- Change a role (SQL Editor): `update users set role='super_admin' where id='<user id>';`
- Create two parents and two students, link one each (set verified_at). Each parent must see only their child.

## Before real users
- Turn phone confirmation ON and connect an SMS provider (needs Indian DLT registration). Until then anyone can register any number.

## Not built yet
Password recovery and OTP screens, logout, saved language preference, role dashboards, shadcn/ui,
seed data and demo accounts, mobile app, and Phases 2-11. Remaining tables arrive with their phase.
