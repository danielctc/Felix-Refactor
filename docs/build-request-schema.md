# Build Edge Function Request Schema

The `build` edge function validates incoming requests with a Zod schema located in
`supabase/functions/build/index.ts`. The `report_type` field is defined as an
optional enum that only accepts four specific values:

- `vendor`
- `technology`
- `practice`
- `comparison`

If the client sends any other value—such as `"cost and security"`—the schema
validation fails and the handler responds with a `400` status, returning an
`"Invalid request payload"` error that includes the offending value in the
`details` array.

When integrating with this endpoint, make sure the request payload either omits
`report_type` or uses one of the allowed enum values to avoid runtime
validation errors.
