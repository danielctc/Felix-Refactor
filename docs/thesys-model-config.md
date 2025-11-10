# Thesys C1 Model Configuration

## Current Configuration

**Model Identifier**: `c1/openai/gpt-5/v-20250930`  
**Location**: `supabase/functions/c1/index.ts` (line 8)  
**API Endpoint**: `https://api.thesys.dev/v1/chat/completions`

## How to Update the Model

1. **Check for New Models**
   - Visit [Thesys Documentation](https://docs.thesys.dev) to see available models
   - Look for announcements about model updates or deprecations

2. **Update the Model Identifier**
   - Open `supabase/functions/c1/index.ts`
   - Locate the `THESYS_MODEL` constant (should be near the top of the file)
   - Update the string value to the new model identifier
   - Add a comment with the date and reason for the change

3. **Test the Change**
   - Deploy the edge function (automatic on push)
   - Navigate to `/dashboards` in the app
   - Create a test dashboard to verify the new model works
   - Check edge function logs for any model-related errors

4. **Monitor for Issues**
   - The overnight CI workflow includes a model validation check
   - Watch for error logs that mention "Invalid model identifier"
   - Check Thesys API responses for 404 or "model not found" errors

## Model Validation

The overnight workflow (`.github/workflows/overnight.yml`) includes a validation step that:
- Extracts the current model identifier from the code
- Logs it for visibility in CI output
- Fails if the model identifier cannot be found

## Error Handling

The C1 edge function includes specific error handling for model issues:
- Catches responses that mention "model" or "not found"
- Logs detailed error messages with the current model identifier
- Returns helpful error messages to help diagnose model configuration problems

## Related Files

- `supabase/functions/c1/index.ts` - Main edge function with model configuration
- `supabase/functions/c1/payload.ts` - Builds the request payload for Thesys API
- `.github/workflows/overnight.yml` - CI workflow with model validation check
