# AI eval results

Run 2026-12-17 08:41 UTC with `npm run evals`. Models: Groq · openai/gpt-oss-20b, Groq · openai/gpt-oss-120b.

**Pass rate: 15/15 (100%)**, target 80%.

Cost of one request at list price: $0.00037 on average (Launchpad pays $0 on the free tiers). Latency per request: p50 1.0 s, p95 2.2 s.

| Task     | Passed | Avg tokens | Avg cost |
| -------- | ------ | ---------- | -------- |
| job-ad   | 6/6    | 257        | $0.00005 |
| letter   | 5/5    | 1306       | $0.00059 |
| linkedin | 4/4    | 1150       | $0.00055 |

| Case       | What it tests                                              | Result | Failed checks | Seconds | Cost     |
| ---------- | ---------------------------------------------------------- | ------ | ------------- | ------- | -------- |
| job-1      | A plain ad: company and title in the first sentence        | pass   | –             | 0.6     | $0.00005 |
| job-2      | The title on its own line; other company names nearby      | pass   | –             | 0.3     | $0.00006 |
| job-3      | Title first, then a dash and the company                   | pass   | –             | 0.2     | $0.00005 |
| job-4      | A recruiter's ad: the employer is not named, so no company | pass   | –             | 0.3     | $0.00005 |
| job-5      | Partner companies must not be taken for the employer       | pass   | –             | 0.5     | $0.00005 |
| job-6      | A form-like ad with labels in capitals                     | pass   | –             | 0.5     | $0.00005 |
| letter-1   | Strong profile, matching job                               | pass   | –             | 1.6     | $0.00044 |
| letter-2   | No job given: a generic letter with a company placeholder  | pass   | –             | 2.2     | $0.00091 |
| letter-3   | Frontend graduate, numbers in the facts it may reuse       | pass   | –             | 1.9     | $0.00083 |
| letter-4   | Few facts: placeholders instead of invented experience     | pass   | –             | 0.8     | $0.00036 |
| letter-5   | Career switcher: old job and bootcamp both count           | pass   | –             | 1.1     | $0.00042 |
| linkedin-1 | Two experiences to rewrite                                 | pass   | –             | 1.4     | $0.00055 |
| linkedin-2 | Frontend graduate with one internship                      | pass   | –             | 2.2     | $0.00082 |
| linkedin-3 | No experience at all                                       | pass   | –             | 1.1     | $0.00039 |
| linkedin-4 | Career switcher                                            | pass   | –             | 1.0     | $0.00044 |
