# Check Core Web Vitals for many URLs at once

PageSpeed Insights checks one URL at a time, and the free API needs a Google Cloud key and quota handling. To watch a whole site (or your clients' sites), you end up pasting URLs by hand or writing a script around the API.

This repo shows how to audit a list of URLs with one API call, export the results as CSV, and get a CI job that fails when a page gets slower, using the hosted [PageSpeed Insights Bulk Audit](https://apify.com/manta_labs/pagespeed-audit) tool on Apify:

- Lighthouse scores for performance, accessibility, best practices and SEO, on mobile, desktop or both.
- Real-user Core Web Vitals from the Chrome UX Report (LCP, INP, CLS) with a passed/failed verdict, falling back to the whole site when a page has too little traffic.
- The top issues to fix, with estimated savings.
- Each run remembers the previous scores, so drops show up as `performanceScoreChange` and `regression`.
- No Google API key needed (you can add your own to lift the free-plan limit).

## Example

Input: [urls.txt](urls.txt) with two URLs, mobile. Output of [examples/audit.mjs](examples/audit.mjs) from a real run:

```text
https://www.wikipedia.org/ (mobile): performance 100, Core Web Vitals passed, top issue: Use efficient cache lifetimes
https://web.dev/ (mobile): performance 65 (-11 since last run), Core Web Vitals failed, top issue: Render-blocking requests

Saved report.csv (2 rows)
```

`report.csv`:

```csv
url,strategy,status,performanceScore,accessibilityScore,bestPracticesScore,seoScore,coreWebVitals,fieldLcpMs,fieldInpMs,fieldCls,labLcpMs,labTbtMs,performanceScoreChange,regression,topIssue
https://www.wikipedia.org/,mobile,ok,100,93,100,92,passed,1251,97,0,1363,0,,false,Use efficient cache lifetimes
https://web.dev/,mobile,ok,65,90,96,92,failed,2966,216,0.01,2552,1285,-11,true,Render-blocking requests
```

web.dev fails Core Web Vitals on real users' phones: LCP is 2.97 s (good is up to 2.5 s) and INP is 216 ms (good is up to 200 ms). Its lab performance score also dropped 11 points since the previous run.

## Run it

You need an Apify account (the free plan includes monthly credit) and your API token from [Console → Settings → API & Integrations](https://console.apify.com/settings/integrations).

### Node.js

```sh
npm install
APIFY_TOKEN=your_token node examples/audit.mjs urls.txt
APIFY_TOKEN=your_token node examples/audit.mjs https://example.com https://example.com/pricing
```

[examples/audit.mjs](examples/audit.mjs) prints a summary and saves `report.csv`. Set `STRATEGY=desktop` or `STRATEGY=both`, and `FAIL_ON_DROP=1` to exit with code 1 when a score dropped.

### curl

```sh
APIFY_TOKEN=your_token sh examples/audit.sh https://example.com https://example.com/pricing
```

[examples/audit.sh](examples/audit.sh) returns one JSON object per URL with every score, metric and issue.

### Weekly check in GitHub Actions

Copy [examples/github-action.yml](examples/github-action.yml) to `.github/workflows/pagespeed.yml` in your site's repo, add `examples/audit.mjs` and a `urls.txt`, and save your Apify token as the repository secret `APIFY_TOKEN`. Every Monday it audits the pages, keeps `report.csv` as an artifact, and fails when a page's performance score dropped by 5 points or more since the last run.

## Options

| Input | What it does |
|---|---|
| `strategy` | `mobile`, `desktop` or `both` (both counts as two audits) |
| `categories` | any of `performance`, `accessibility`, `best-practices`, `seo` |
| `includeFieldData` | real-user Core Web Vitals from the Chrome UX Report (on by default) |
| `compareWithPrevious` | compare with the last run's scores (on by default) |
| `regressionThreshold` | how many points a score must drop to count as a regression (default 5) |
| `apiKey` | your own Google PageSpeed API key, to go past 25 audits per run on the free plan |

## Cost

$0.004 per page audited (one URL on one device), so 250 URLs on mobile cost $1. Pages Google cannot load are listed with the reason and not charged. Current prices are on the [tool page](https://apify.com/manta_labs/pagespeed-audit).

## License

MIT for the code in this repo.
