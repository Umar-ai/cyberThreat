# ThreatLens: AI Cyber Security Threat Scanner (MERN)

Scan **URLs, messages, files and websites** for threats. Each scan gives a risk score (0-100), a verdict and the reasons.

## Run it
Needs Node.js 20.19 or newer (install the current LTS from nodejs.org).

1. Open `server/.env` and set `MONGO_URI` to your Atlas connection string.
2. In the project folder:
   ```
   npm run setup
   npm run dev
   ```
3. Open http://localhost:5173 and create an account.

`server/.env` is a hidden file on some systems. If it is missing, copy `server/.env.example` to `server/.env`.

Single-server mode (for demo or hosting): `npm run build` then `npm start`, open http://localhost:5000.

## Getting the Atlas URL
1. Sign up at mongodb.com/atlas and create a free cluster.
2. **Database Access**: add a database user and password.
3. **Network Access**: add your current IP address (or 0.0.0.0/0 for a short demo only).
4. **Connect > Drivers**: copy the string and replace `<password>` with your password.

Special characters in the password must be URL-encoded (`@` becomes `%40`, `#` becomes `%23`).
Collections are created automatically.

## Architecture
```
React (Vite)  ->  Express REST API  ->  MongoDB Atlas (users, scans)
                        |
                        +-- Scanners: url, message, file, website
                        +-- ML: Logistic Regression, Naive Bayes (written from scratch)
```

## How the AI works
| Scanner | Method |
|---|---|
| URL | Logistic regression on 14 features, combined with rules (60/40) |
| Message | Multinomial Naive Bayes on words and word pairs, combined with rules (65/35); links inside are scanned too |
| File | Static rules: extension, magic bytes, suspicious strings, entropy, SHA-256 |
| Website | Rules on HTTPS, certificate and security headers |

Safety overrides apply on top: a high-severity finding raises the score, and known official domains are capped low.
The models are trained when the server starts. No external AI API or key is needed.

**Scores:** 0-34 safe, 35-69 suspicious, 70-100 dangerous.

## Datasets and accuracy (read before your viva)
The CSV files in `server/data` are small sample data made for this project: 600 generated URLs and 72 hand-written messages.
The URL model's 100% test score happens because the URLs follow generated patterns. It is **not** real-world accuracy.
The message test set has only 15 samples, so its score is rough.

To improve: replace `urls.csv` or `messages.csv` with a public phishing or SMS spam dataset using the same
`label,text` columns (1 = threat, 0 = safe), then restart. Very large URL files will slow start-up.

## Security features
bcrypt password hashing, JWT login, rate limiting, Helmet headers, input validation,
per-user data isolation, SSRF protection in the website scanner, files never saved or executed.

## API
| Method | Route | Purpose |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | Sign up, log in |
| GET | /api/auth/me | Current user |
| POST | /api/scans/url, /message, /website, /file | Run a scan |
| GET | /api/scans, /api/scans/:id, /stats, /model | History, report, dashboard, metrics |
| DELETE | /api/scans/:id | Delete a scan |

## Tests
`npm test` checks the scanners.

## Likely viva questions
- **Why Naive Bayes for text?** Fast, works with little data, and its word weights can be explained.
- **Why logistic regression for URLs?** It gives a probability from numeric features and is easy to interpret.
- **Precision vs recall?** Precision: how many flagged items were real threats. Recall: how many real threats were caught.
- **What is SSRF?** Tricking a server into requesting internal addresses. We resolve the address, reject private ranges and connect only to the checked IP.
- **Why MongoDB?** Scan reports have flexible fields (metadata differs by scan type).

## Limitations and future work
English only; not a replacement for antivirus; no reputation feeds (VirusTotal, Google Safe Browsing); no admin panel.
