# SK Event Management (Demo)

This project is a front-end demo system for SK Event Management using HTML, CSS, JavaScript, Bootstrap, and browser `localStorage`.

## Demo Scope

- Public pages:
  - `index.html`
  - `event.html`
  - `FAQs.html`
- Admin pages:
  - `admin/overview.html`
  - `admin/user.html`
  - `admin/events.html`
  - `admin/registration.html`
- Authentication page:
  - `auth.html`

This build is for showcasing system flow and UI/UX only. It does not use a production backend.

## Admin Login (Demo Credentials)

- Email: `admin@skevent.local`
- Password: `Admin@123`

## How It Works

- Admin logs in via `auth.html`.
- Admin can manage events in `admin/events.html` (add, edit, delete, image upload).
- Public `event.html` reads event data from the same `localStorage` key, so admin changes reflect immediately.
- Public event registration submissions are saved in `localStorage`.
- Admin views registrations in `admin/registration.html`.
- Dashboard metrics/charts in `admin/overview.html` are based on stored demo data.

## LocalStorage Keys Used

- `sk_admin_user`
- `sk_current_user`
- `sk_users`
- `sk_demo_events`
- `sk_registered_events`
- `sk_event_registration_details`
- `sk_admin_offcanvas_open`
- `sk_login_fail_count`
- `sk_login_lock_until`

## Running Locally

1. Place project in your web root (example: `c:\xampp\htdocs\SK Event Management`).
2. Start Apache (XAMPP).
3. Open:
   - Public: `http://localhost/SK%20Event%20Management/index.html`
   - Admin Login: `http://localhost/SK%20Event%20Management/auth.html`

## Notes

- Data is browser-specific because it is stored in `localStorage`.
- Clearing browser site data will reset records.
- The "Reset Demo Data" action in admin pages clears all demo keys.
