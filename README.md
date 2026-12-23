# Zestseva

Seva, rituals & panchangam for satrams, temples, mutts, purohits and bhoktas — web app, Android app and website.
By **Mr Zestaro & Co** · https://zestaro.foo.ng/Zestseva/

- **Spaces** — profiles for satrams, temples, mutts, kalyana mandapams and purohit groups, each with its own calendar system and location.
- **Panchangam** — tithi, nakshatra, yoga, karana (with end times), sunrise/sunset, Rahu kalam, Yamagandam, Gulika, Abhijit, rasi, ritu, samvatsaram and festivals, computed in the browser (Meeus + Lahiri ayanamsa). Calendars: Amanta (Telugu/Kannada/Marathi), Purnimanta, Gujarati, Tamil, Malayalam, Bengali.
- **Muhurthams** — marriage, gruhapravesham and general good days (simplified classical rules; confirm with your purohit).
- **Events & invitations** — invite bhoktas/purohits; they get notified and accept or decline, seeing venue, time, people, conductor and their amount.
- **Shraddha tithis, bookings, customers, expenses, reports, TV display.**
- **Roles** — super admin, admin (creates spaces), user; per space: space admin, manager, priest, member with approvals.
- **Password reset** — free, no SMS: mobile number + personal recovery code. Super admin can also set a temporary password.
- Telugu & English.

Backend: Cloudflare Worker + D1 (free tier) in `api/`. Web app in `docs/app/`, website in `docs/`, Android WebView app in `android/`.

MIT licence © 2026 Abhiram Upadrashta.
