# Event Image Credits

`apps/web/public/images/events/*.webp` are locally vendored, resized (1200×675, WebP, quality 78)
copies of photos published on Unsplash. They are bundled with the app; no runtime hotlinks or
external image requests are used. Unsplash photos are used under the
[Unsplash License](https://unsplash.com/license) (free to use; attribution not required but
recorded here). All event titles, dates, and descriptions shown alongside these photos are
fictional sample data.

| Local file | Unsplash photo ID | Source URL |
|---|---|---|
| `community-tech-meetup.webp` | `photo-1540575467063-178a50c2df87` | `https://images.unsplash.com/photo-1540575467063-178a50c2df87` |
| `campus-web-dev-workshop.webp` | `photo-1522202176988-66273c2fd55f` | `https://images.unsplash.com/photo-1522202176988-66273c2fd55f` |
| `open-source-contribution-day.webp` | `photo-1552664730-d307ca884978` | `https://images.unsplash.com/photo-1552664730-d307ca884978` |
| `design-systems-roundtable.webp` | `photo-1556761175-b413da4baf72` | `https://images.unsplash.com/photo-1556761175-b413da4baf72` |

Request pattern used at download time (2026-12-25):
`https://images.unsplash.com/<photo-id>?auto=format&fit=crop&w=1200&h=675&q=78&fm=webp`.

Usage in the app:

- Home hero: `community-tech-meetup.webp`.
- Events page cards (by event id): `evt-seed-001` → community-tech-meetup,
  `evt-seed-002` → campus-web-dev-workshop, `evt-seed-003` → open-source-contribution-day,
  `evt-seed-004` → design-systems-roundtable; unknown event ids fall back to the meetup photo.
- All photos are decorative (`alt=""`) because the adjacent card text already states the event.
