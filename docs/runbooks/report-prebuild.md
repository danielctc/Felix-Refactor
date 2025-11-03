# Report cache prebuild runbook

Use the `scripts/prebuild-reports.mjs` utility to warm the Supabase report cache so high-value dashboards load instantly for every tenant.

## 1. Configure the slug inventory
1. Copy `config/prebuild-reports.example.json` to `config/prebuild-reports.json` in the deployment environment.
2. Populate the file with the exact slugs you want to refresh, one per line. The script reads this array in order and skips duplicates automatically.
3. Optional: set the `PREBUILD_USER_ID` environment variable to attribute analytics events to a system user (for example, `system-prebuild@yourcompany`).

## 2. Provide Supabase credentials
Export the Supabase URL and a service-role key (or another key with access to the `report`, `report_context_bundle`, `dashboard`, and `analytics_event` tables):

```bash
export SUPABASE_URL="https://<project>.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"
export PREBUILD_USER_ID="00000000-0000-0000-0000-000000000000"
```

## 3. Run the script
Execute the prebuild command from the repository root:

```bash
node ./scripts/prebuild-reports.mjs
```

Use `--config` to point at a custom slug file:

```bash
node ./scripts/prebuild-reports.mjs --config ./config/custom-slugs.json
```

The script performs the following steps for each slug:

1. Fetches the stored report row and reads the persisted brief payload.
2. Loads any referenced context bundles to recreate the `context` array.
3. Invokes the `build` edge function with the reconstructed payload, reusing comparison weights and sentiment options from the brief.
4. Records a `report.prebuild` analytics event (when `PREBUILD_USER_ID` is provided) noting cache hits, misses, and build duration.

## 4. Operational tips
- Schedule the script as a cron job or GitHub Action before business hours to guarantee fresh dashboards for daily stand-ups.
- Pair the slug list with the descriptive slug generation rules in the builder so operators know exactly which slugs are cached.
- Watch the analytics table for `report.prebuild` entries to confirm the warmed cache is serving traffic; the `meta.cached` flag indicates whether the run reused an existing payload or generated a new one.

## 5. Troubleshooting
- **Missing subject**: ensure the saved report retains its subject; regenerate it via the builder if the stored row is stale.
- **Context bundle errors**: verify the referenced bundle IDs exist in Supabase. Deleted bundles should be removed from the slug inventory or re-created in the context library.
- **Authentication failures**: the script requires a key with function-invoke permissions. Prefer the service-role key in automated environments.
