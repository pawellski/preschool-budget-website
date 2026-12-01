# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Parents of children in the "Grupa Konwalie" preschool group. They open the site, mostly on their phones, to see where the money they paid into the shared group fund went and how much is left. A parent treasurer or the parent committee maintains the data. Parents only read; nothing on the site is edited by them.

## Product Purpose

Make the group fund's spending open and trusted. The site shows every expense, item by item and grouped by month and event, alongside the starting budget and the remaining budget for the 2025/2026 school year. Success means a parent can confirm the money is accounted for without having to ask the treasurer.

## Positioning

A private, password-protected record of one specific group's real spending, at line-item level (product, quantity, amount, per-event and per-month totals). It is not a generic budgeting tool. Its value is that the actual receipts-level detail is published to the parents who paid in.

## Operating Context

- Parents receive one shared password from the group and log in on `index.html`. The password is kept in `sessionStorage` and used to decrypt data in the browser.
- Each school year has its own page (`/budget/2025-26/`, `/budget/2026-27/`, …), reachable from a burger menu that also holds logout. Login opens the newest year; `app.html` forwards there for old bookmarks. A page lists the months of its school year (September to June) as collapsible tiles. Each month holds events with item tables and a monthly total. A summary at the top shows "Początkowy budżet" and "Dostępny budżet".
- The maintainer updates the data by editing JSON locally, encrypting it with `openssl enc -aes-256-cbc -salt -pbkdf2 -base64` (see README), and committing `.enc` files to `static/data/<year>/` (`tools/encrypt-year.sh <year>` encrypts a whole year after checking the password). Each year's `root_data.enc` lists its month files, the initial budget and the `updatedAt` date.
- Hosted as a static site on the custom domain `www.konwalie-finanse.pl`. Versioned in `version.json` (v1.0.0 released 2026-11-29).

## Capabilities and Constraints

- **Static, no build step:** plain HTML, CSS and vanilla JS on static hosting. No framework, bundler or backend.
- **Encrypted data only:** financial data stays in AES-256-CBC `.enc` files (PBKDF2-SHA256, 10,000 iterations) that are decrypted on the client. No plaintext financial data in the repo or in the page source.
- **Polish only:** all UI copy is in Polish and amounts are shown in złoty (`1 234,56 zł`, comma decimal). No other language is planned.
- **Item amounts are per-unit prices.** In each item, `price` ("Kwota") is the price per unit, or the average per unit when a deal applied (e.g. 9 cars for 48 zł → 5.33 zł). When `numberOfItems` is `"-"`, `price` is the amount for the whole line. An event's `totalPrice` ("Suma wydatków") is the amount actually paid. Quantity × price can differ from it by a few grosze, and that is accepted. Do not change the data format or recompute totals to hide the difference.
- Terminology in use: "Plan Finansowy", "Początkowy budżet", "Dostępny budżet", "Suma wydatków", "Razem", "Produkt / Liczba sztuk / Kwota".
- **Birthday guide (`/birthday/`, menu label "Urodziny"):** a parents' guide to organising a child's birthday in the group: arranging the date with the teacher 2–3 days ahead, decorations (teachers' job), allowed and not-allowed treats, small gifts with the group size and a parents' survey chart, and photo memories. The three forms (treats, gifts, photos) can be combined. No children's personal data. Content is owner-supplied, stored encrypted in `static/data/birthday/guide.enc` and edited via `guide.json`.
- **Multiple school years:** the site keeps all years. Each school year (2025/2026, 2026/2027, …) has its own page, listed newest first in `static/scripts/years.js` and switched via the burger menu; historical years stay available read-only. A year whose data is not yet published shows that state with a link to the previous year.

## Brand Commitments

- **Binding:** the name "Grupa Konwalie" must always appear; it is the group's identity.
- **Group mark:** a drawn line-art lily-of-the-valley sprig (`static/images/lily-mark.svg`, inlined in the site bar of each year page) identifies the group on the budget page and is the favicon.
- **Open to reconsideration:** the lilies-of-the-valley photo (`static/images/lilies-of-the-valley.png`) now appears only on the login page as a welcome image. It was removed from the budget page as decoration that pushed the data down.

## Evidence on Hand

- Real encrypted data for 2025-09 through 2026-06 plus `root_data.enc` in `static/data/2025-26/`. 2026/2027 has only empty plaintext templates so far (initial budget not yet known).
- No testimonials, receipts or images of purchases exist. Don't fabricate figures, items or parent quotes. Never use real amounts in examples unless they come from the decrypted data.

## Product Principles

1. **Every złoty traceable.** Show item-level detail and totals that add up. Never round away or hide a line.
2. **Answer "how much is left?" first.** The remaining budget is the question most parents come with.
3. **Phone-first reading.** Parents check quickly on a phone, so tables and totals must stay legible on small screens.
4. **Privacy by default.** The data stays encrypted at rest, and nothing financial leaks outside the password gate.
5. **Simple to maintain.** One volunteer updates the site with a JSON file and an openssl command. Keep it that way.
