# Pre-Hedge

> Prediction-market-based insurance risk hedging — helping insurers cover difficult, non-standard, and event-based cases they would normally reject.

## What it is

Traditional insurers are strong at standardized risks (property, health, accidents) but routinely reject event-based cases — shipping delays, route disruptions, geopolitical conflicts, visa delays, concert cancellations, weather-related losses — because these lack historical data and are hard to price.

preHedge helps insurers manage these cases by using prediction-market contracts as a hedging tool. The platform analyzes a risk, searches relevant prediction-market contracts, calculates hedge cost and potential payout, and designs a hedge package.

The insurer remains the customer-facing party and makes the final underwriting decision. preHedge works in the background as a professional risk-hedging service provider.

**Long-term model:** B2B, serving insurance companies.

**Current phase:** ToC MVP platform to test demand from individual users and collect real-world risk-case data.

## Target market & customer groups

### Main customers: insurance companies

| Customer Group | Example Need |
| --- | --- |
| Marine and cargo insurers | Cover shipping route disruption, port closure, cargo delay, war-risk routes |
| Logistics and delivery insurers | Support high-risk delivery and time-sensitive shipment cases |
| Trade credit insurers | Manage sanctions, political instability, cross-border trade risks |
| Travel insurers | Cover flight disruption, visa delay, weather, trip cancellation |
| Event cancellation insurers | Cover concerts, exhibitions, sports events, outdoor activity risks |
| Insurtech companies | Launch event-based protection products without building internal prediction-market expertise |

### End customers

Shipping companies, logistics firms, import/export businesses, cross-border e-commerce sellers, commodity traders, event organizers, travel agencies, ticketing platforms, and SMEs involved in cross-border business.

### Initial market focus

Commercial shipping, logistics, and cross-border trade risk — where expected loss is clearer, insurance need is stronger, and risks are often event-based.

## Pain points addressed

**1. Insurers reject difficult but valuable cases.** Non-standard cases are hard to price and diversify. preHedge helps turn rejected cases into acceptable ones via prediction-market hedge packages.

**2. Traditional models are not flexible enough.** Event-based risks depend on fast-changing real-world factors (politics, weather, sanctions). Prediction markets provide market-based probability signals to support underwriting.

**3. Insurers lack prediction-market expertise.** Most insurers cannot search contracts, compare settlement rules, calculate hedge cost, analyze liquidity, or build multi-contract baskets. preHedge provides this as a professional service.

**4. Existing protection often does not cover full real loss.** Partial refunds (e.g. ticket refunds) still leave customers exposed to hotel, transport, and travel costs. Flexible event-based protection is needed.

## MVP flow

1. User submits a risk case and expected loss (e.g. concert cancellation, flight delay, shipping disruption).
2. Platform analyzes the key risk factors via AI.
3. Platform searches relevant prediction-market contracts.
4. Platform recommends possible contracts or contract baskets.
5. Platform shows estimated hedge cost, possible payout, and mismatch risk.

> **Disclaimer:** The MVP is not insurance, does not guarantee compensation, and does not execute trades. It is a testing and recommendation tool.

## Routes

| Route | Description |
| --- | --- |
| `/` | Landing / home |
| `/map` | 3-D globe view with route risk visualization |
| `/quote` | Quote-flow page — risk analysis, factor decomposition, hedge recommendation |
| `/split` | Hedge breakdown — contract basket detail |

## API endpoints

| Endpoint | Description |
| --- | --- |
| `POST /api/extract` | Multi-part upload, returns structured Shipment JSON via AI vision |
| `POST /api/decompose` | Takes a Shipment, returns priced risk factors |
| `GET /api/markets?slugs=…` | Polymarket market lookup proxy (multi-outcome via `slug:idx`) |

## Tech stack

| Layer | Tool |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) |
| Vision / Decomposition | Anthropic Claude |
| Markets data | Polymarket Gamma API |
| 3-D globe | react-globe.gl + Three.js |
| Styling | Tailwind CSS 4 |
| Hosting | Vercel |

## Local development

```bash
npm install
export ANTHROPIC_API_KEY=sk-ant-...   # your key, never commit it
npm run dev
```

### China proxy note

Polymarket's Gamma API is DNS-poisoned in mainland China. Route through a local proxy:

```bash
HTTPS_PROXY=http://127.0.0.1:7897 npm run dev
```

## Repo layout

```
app/
  api/
    extract/       # AI vision OCR -> Shipment JSON
    decompose/     # AI tool-runner -> factor decomposition
    markets/       # Polymarket proxy
  components/      # Globe, panels, UI components
  lib/             # Schemas, risk math, market search
  map/             # 3-D globe view
  quote/           # Quote-flow page
  split/           # Hedge breakdown page
```

## Business model

**Charge 1 — Upfront service & execution charge:** Paid when the insurer uses our service. Covers risk analysis, hedge design, contract matching, monitoring setup, prediction-market execution capital, and service margin.

> Upfront Charge = Hedge Execution Capital + Service Margin

**Charge 2 — Event success fee:** Only applies if the bad event happens and the hedge pays out.

| Case Type | Success Fee |
| --- | --- |
| Small consumer-related cases | 5–7% of hedge payout |
| Medium cargo or logistics cases | 6–8% of hedge payout |
| Standard commercial cases | 7–10% of hedge payout |
| Highly complex customized cases | Up to 12% |

### Worked example: Copper shipment delay

A cargo insurer considers covering 2,500 MT of copper cathodes from Valparaiso, Chile to Guangzhou Huangpu Port, PRC. The hedge targets serious shipment delay or route disruption, not the full cargo value.

| Item | Amount |
| --- | --- |
| Est. customer loss if seriously delayed | HKD 500,000 |
| Insurance coverage offered | HKD 400,000 |
| Customer pays premium to insurer | HKD 90,000 |
| Capital to buy prediction-market contracts | HKD 50,000 |
| Upfront service margin | HKD 10,000 |
| **Total upfront charge to insurer** | **HKD 60,000** |
| Insurer's remaining gross margin | HKD 30,000 |

If prediction-market YES contract prices the event at ~11.6%, HKD 50,000 buys ~431,034 units of potential payout.

**If bad event happens:** Hedge pays HKD 431,034 gross. Success fee at 7% = HKD 30,172. Net to insurer = HKD 400,862. Company earns HKD 10,000 upfront + HKD 30,172 success fee.

**If bad event does not happen:** YES contracts expire worthless. Insurer keeps HKD 30,000 gross margin. Company earns HKD 10,000 upfront margin.

## Revenue forecast

| Year | Focus | Est. Revenue |
| --- | --- | --- |
| 1 | ToC MVP testing + early B2B prep | HKD 600,000 |
| 2 | Early insurance pilots | HKD 2,500,000 |
| 3 | B2B commercial expansion | HKD 8,500,000 |

## Cost & benefit analysis

### First-month pilot cost

| Item | Cost |
| --- | --- |
| Basic MVP prototype and matching tool setup | HKD 45,000 |
| AI and data testing setup | HKD 25,000 |
| Prediction-market data/API testing | HKD 20,000 |
| Preliminary legal and compliance review | HKD 35,000 |
| Cloud hosting and cybersecurity setup | HKD 15,000 |
| Risk and insurance research | HKD 25,000 |
| **Total** | **HKD 165,000** |

### Annual costs

| Item | Year 1 | Year 2 | Year 3 |
| --- | --- | --- | --- |
| MVP platform development | HKD 250,000 | HKD 350,000 | HKD 500,000 |
| AI and data infrastructure | HKD 120,000 | HKD 220,000 | HKD 350,000 |
| Prediction-market data/API access | HKD 120,000 | HKD 250,000 | HKD 400,000 |
| Legal and compliance | HKD 180,000 | HKD 300,000 | HKD 500,000 |
| Cybersecurity and cloud hosting | HKD 120,000 | HKD 250,000 | HKD 400,000 |
| Risk and insurance research | HKD 200,000 | HKD 300,000 | HKD 450,000 |
| **Total** | **HKD 990,000** | **HKD 1,670,000** | **HKD 2,600,000** |

### Profit / loss

| Year | Revenue | Cost | Net Result |
| --- | --- | --- | --- |
| 1 | HKD 600,000 | HKD 990,000 | -HKD 390,000 |
| 2 | HKD 2,500,000 | HKD 1,670,000 | HKD 830,000 |
| 3 | HKD 8,500,000 | HKD 2,600,000 | HKD 5,900,000 |

## Anticipated challenges & solutions

| Challenge | Solution |
| --- | --- |
| Regulatory uncertainty across jurisdictions | Legal review, KYC/AML planning, jurisdiction restrictions; do not present MVP as insurance |
| Consumer protection risk in MVP | Clear disclaimers: not insurance, no guarantee, no trade execution |
| Contract mismatch risk (real loss happens but contract does not pay) | Show match score, settlement source, expiry date, and basis risk warning before recommendation |
| Liquidity risk (thin markets) | Liquidity screening, slippage estimates, max executable size, multi-contract baskets |
| Hedge execution risk in B2B (large orders move prices) | VWAP pricing, slippage buffers, staged execution, multiple liquidity sources |
| Insurance partner adoption risk | Use MVP data, simulated cases, and pilot projects to prove demand |
| Licensing risk (direct risk taking) | Keep insurers as risk carriers; provide only hedge design and execution support |
| Reputation risk (prediction markets associated with betting) | Position as event-based risk hedging, underwriting support, and alternative risk transfer |
