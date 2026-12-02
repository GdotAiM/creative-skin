# Creative Skin: posting new work

**Owner page:** https://gdotaim.github.io/creative-skin/admin/ (not listed on Google, not linked from the site)

1. Open the page on your phone, enter your email, tap **Email me a sign-in link**.
2. Open the email on the same phone and tap the link. You land on **Post new work**.
3. Tap **Choose a photo** (gallery or camera), pick a style, add an optional caption and placement, tap **Post**.
4. The photo is shrunk on your phone (max 1600 px) so it uploads fast, and appears on the website within about a minute.
5. Under **Your work** you can move pieces up/down, hide/show them, or delete them.

## Who can post
Only emails in the `public.admins` table (via their Supabase auth user). Anyone else who signs in sees "Not authorised" and cannot write anything (enforced by row-level security, not just the page).

Current admins: the owner and Hilda (maintainer).

### Adding another admin
In the Supabase dashboard → Authentication → Users → **Add user** → *Create new user* (tick *Auto Confirm User*, leave password blank/any), then in the SQL editor:

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'new.person@example.com';
```

### Removing an admin
```sql
delete from public.admins where user_id = (select id from auth.users where email = 'old.person@example.com');
```

## One-time dashboard setting (needed for the sign-in link)
Supabase dashboard → Authentication → **URL Configuration**:
- Site URL: `https://gdotaim.github.io/creative-skin/admin/`
- Redirect URLs: add `https://gdotaim.github.io/creative-skin/admin/**`

Optional hardening: Authentication → Sign In / Providers → turn **off** "Allow new users to sign up" (the page already asks Supabase not to create new users, and new users have no write access anyway).

## Security notes
- Only the publishable key is in this repo (`supabase-config.js`). Never add the service_role / secret key.
- The Supabase library is vendored (`admin/vendor/`, v2.120.0) so the admin page has no third-party script dependency.
