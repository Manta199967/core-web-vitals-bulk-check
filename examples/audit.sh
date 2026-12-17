#!/usr/bin/env sh
# Audit one or more URLs (mobile) with a single HTTP call.
# Usage: APIFY_TOKEN=your_token sh examples/audit.sh https://example.com https://example.com/pricing
# Prints a JSON array with one object per URL: scores, Core Web Vitals, top issues.
urls=$(printf '"%s",' "$@"); urls="[${urls%,}]"
curl -s -X POST "https://api.apify.com/v2/acts/manta_labs~pagespeed-audit/run-sync-get-dataset-items" \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"urls\": $urls, \"strategy\": \"mobile\"}"
