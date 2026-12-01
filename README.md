# NBA Stats Tracker V2 — deployment starter

This is a standalone static dashboard with Vercel serverless functions, not Next.js. It preserves the original 28 screenshot thresholds and V1 local research features. Cloud storage contains schedule and final box score snapshots only; personal saved selections/manual entries remain in browser storage. Screenshot roster labels are not authoritative. ESPN is an unofficial source; no current roster, injury or historical accuracy claims are made.

## Setup
1. Create a separate Supabase project. Run `schema.sql` in its SQL editor.
2. Create a new GitHub repository and upload this directory (including the hidden `.gitignore`). Import the repository into a new Vercel project. Use Other as framework preset, no build command, output directory `public`.
3. In Vercel project settings, set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `CRON_SECRET` in the server environment. Generate a long random cron secret. Never put these values in browser code or commit them. Redeploy.
4. Check `/api/data` returns an empty rows array initially. Run the authenticated sync endpoint with a secure terminal using the cron secret in an Authorization bearer header. Do not publish this secret. Optional `?date=YYYY-MM-DD` permits one historical NBA Eastern date per call. Inspect warnings and validate against official NBA box scores before trusting the results.
5. Open the site and click Refresh cloud results. Export V1 browser backup and restore it in V2 if needed. Cloud records supersede manual records for the same date and stat. Personal selections are not cloud-synced.

The cron is set for 07:00 UTC (3 PM Manila) daily, refreshing current and previous NBA Eastern dates. Timing is subject to plan and platform limits. Late games or failed requests may need a retry; no real-time guarantee. The data endpoint is public read-only and returns at most 1,000 NBA dates; the sync endpoint requires the secret. Enable deployment protection if you want private viewing, and verify that cron can reach the endpoint.

## Testing and limitations
Run `npm test` (Node 20+). Three offline tests cover baseline counts, stat parsing/box-score import, and empty scoreboard handling. Live provider, database permissions, browser behavior and production deployment still need integration tests. Historical windows only reflect available recorded games, and DNPs are excluded; missing stats are not treated as misses. Injury data and stable provider player IDs are future work. The research builder is inherited from V1; historical rates are not predicted probabilities, and no sportsbook odds or actual ticket execution are provided.
