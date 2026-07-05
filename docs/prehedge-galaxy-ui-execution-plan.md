# PreHedge Purple-Blue Galaxy UI Execution Plan

## 1. Goal

Convert the existing PreHedge UI from the current light / navy / gold interface into a purple-blue galaxy interface while keeping the core product behavior unchanged.

The redesign should feel like:

- Deep-space financial command center
- Purple-blue premium SaaS interface
- Glass panels with cyan / violet neon accents
- Professional insurance, risk, and prediction-market tooling

This is a visual reskin, not a product logic rewrite.

## 2. Non-Goals

This update must not change:

- API behavior
- Case data schema
- Risk calculation logic
- Upload, extraction, quote, or hedge split flow
- Page routes
- Core navigation behavior
- Existing mock data structure

Existing routes remain:

- `/`
- `/map?case=...`
- `/quote?case=...`
- `/split?case=...`

## 3. Design Direction

### Palette

Replace navy / gold / amber dominance with galaxy tokens:

```css
--bg: #050716;
--bg-2: #090d24;
--panel: rgba(10, 16, 42, 0.78);
--panel-2: rgba(18, 27, 64, 0.72);
--line: rgba(116, 145, 255, 0.24);
--line-bright: rgba(179, 124, 255, 0.48);

--primary: #7c5cff;
--primary-bright: #b46cff;
--accent: #39d9ff;
--accent-2: #ff5fd7;

--text: #f4f7ff;
--text-dim: #aeb8d8;
--text-faint: #6f7da8;

--green: #53f6b0;
--red: #ff5f7a;
--warning: #ffcc66;
```

### Visual Style

- Page background uses deep navy / black galaxy gradients with a subtle star field.
- Panels use translucent glass surfaces with thin purple-blue borders.
- Primary CTAs use violet-to-cyan gradients.
- Secondary CTAs use transparent glass buttons with blue borders.
- Routes and live data use cyan.
- Market probability and active states use violet.
- High-risk states use pink / red.
- Success states remain mint green.

## 4. Code Areas To Change

### Primary Theme Layer

Main file:

- `app/globals.css`

Tasks:

- Replace current CSS variables.
- Keep old utility class names where possible to minimize component churn.
- Re-map `.text-navy`, `.text-gold`, `.text-amber`, `.btn-navy`, and `.btn-amber` to galaxy equivalents.
- Add shared galaxy surface classes only when they reduce repeated styling.

Priority: token remapping first, component edits second.

## 5. Component-Level Updates

### Navigation

Files:

- `app/components/TopBar.tsx`
- Page-level headers in `/`, `/map`, `/quote`, and `/split`

Tasks:

- Update active nav underline to cyan / violet glow.
- Convert header actions to glass or gradient buttons.
- Keep language switcher and links unchanged.

### Intake Page

Files:

- `app/page.tsx`
- `app/components/UploadBox.tsx`

Tasks:

- Apply galaxy background and glass panels.
- Replace gold / amber highlights with violet / cyan.
- Preserve upload, connector toggles, sample cases, and AI pipeline behavior.

### Map Page

Files:

- `app/map/page.tsx`
- `app/components/Globe.tsx`
- `app/components/ChokepointPanel.tsx`
- `app/components/ShipmentPanel.tsx`

Tasks:

- Make map and globe feel like an orbital risk interface.
- Use cyan glow for routes.
- Use pink / red for high risk, violet for medium risk, cyan / green for low risk.
- Keep market expansion, risk values, and navigation to quote unchanged.

### Quote Page

Files:

- `app/quote/page.tsx`
- `app/components/BetBasisBanner.tsx`
- `app/components/CoverageViz.tsx`
- `app/components/PlainLanguage.tsx`
- `app/components/InsureButton.tsx`

Tasks:

- Use violet / cyan emphasis for premium and payout cards.
- Convert `Insure Now` into the main gradient CTA.
- Update trigger chart colors away from amber.
- Preserve quote lock timer, payout tiers, coverage explanation, and one-click flow.

### Split Page

Files:

- `app/split/page.tsx`
- `app/components/HedgeWaterfall.tsx`
- `app/components/MarketLeg.tsx`
- `app/components/ScenarioPanel.tsx`

Tasks:

- Convert execution cards to glass panels.
- Update money flow colors:
  - Prediction markets: violet
  - Freight / commodities: cyan
  - Reinsurance: pink
  - Retained capital / data fees: blue
- Keep filled status green.
- Keep pending / placing status readable with warning or violet.
- Preserve split calculation, scenario simulation, and order table.

## 6. Implementation Phases

### Phase 1: Theme Token Swap

- Update `app/globals.css`.
- Re-map existing navy / gold / amber classes to galaxy equivalents.
- Add body galaxy background.
- Verify all pages render without touching component logic.

Expected result: most of the visual direction changes with minimal code edits.

### Phase 2: Component Polish

- Fix components where old amber / gold semantics still read incorrectly.
- Update hardcoded SVG and chart colors.
- Replace old orange / gold chart strokes with violet / cyan / pink.
- Adjust panel opacity, borders, and shadows for dark UI readability.

Expected result: UI feels intentionally galaxy-themed, not merely recolored.

### Phase 3: Page QA

Test pages:

- `/`
- `/map?case=saudi-crude-yantai`
- `/quote?case=saudi-crude-yantai`
- `/split?case=saudi-crude-yantai`

Check:

- Text contrast is readable.
- Buttons remain clickable.
- Links route correctly.
- Upload flow still works.
- Quote-to-split handoff still works.
- Tables stay legible.
- Charts remain visible on dark backgrounds.

### Phase 4: Visual QA Against Demo Images

Use the generated galaxy references:

- `demo-images/prehedge-demo-01-intake-galaxy.png`
- `demo-images/prehedge-demo-02-map-galaxy.png`
- `demo-images/prehedge-demo-03-quote-galaxy.png`
- `demo-images/prehedge-demo-04-split-galaxy.png`

Compare:

- Overall color mood
- Panel density
- CTA treatment
- Risk colors
- Market / chart visibility
- Professional finance feel

Do not chase pixel-perfect matching. The website should keep its existing layout and functionality.

## 7. Acceptance Criteria

The redesign is done when:

- All core flows still work.
- No TypeScript or build errors remain.
- Existing routes still load.
- The UI clearly reads as purple-blue galaxy, not black-gold.
- Gold / amber is no longer a dominant brand color.
- Primary actions use violet / cyan treatment.
- Data-heavy panels remain scannable.
- Mobile and desktop layouts do not break.
- Generated demo images and live website feel like the same product family.

## 8. Suggested Verification Commands

```bash
pnpm tsc --noEmit
pnpm next build
pnpm next dev -p 3000
```

Manual browser checks:

```text
http://localhost:3000/
http://localhost:3000/map?case=saudi-crude-yantai
http://localhost:3000/quote?case=saudi-crude-yantai
http://localhost:3000/split?case=saudi-crude-yantai
```

## 9. Risk Notes

- Dark galaxy UI can reduce readability in dense finance tables if contrast is too low.
- Avoid excessive glow on table rows and small labels.
- Keep charts high contrast and simple.
- Prefer CSS variable remapping over scattered class edits.
- Keep color semantics consistent:
  - Green means success.
  - Red / pink means danger.
  - Cyan / violet means active, market, or primary action.

