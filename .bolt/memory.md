# Project memory

## Product intent & audience

- **LexForge** — AI-powered cross-jurisdictional regulatory conflict resolver (legal-tech, hackathon-caliber, production-quality).
- Audience: global enterprises launching products across multiple jurisdictions; compliance/legal-engineering teams.
- Core value props: evidence-first analysis with zero fabricated legal citations; seven collaborating AI agents; explainable conflict detection; auto-generated technical compliance solutions; live regulatory amendment simulation.
- Explicit positioning: NOT a legal chatbot; outputs are compliance-engineering drafts, not legal counsel; must never weaken or omit mandatory statutory rights.
- Demo scenario pre-loaded: cloud customer analytics platform across EU, California, Brazil, Singapore, China (collects customer data, international transfers, audit records, access/deletion requests).

## Brand personality & voice

- Professional, precise, credible enterprise tone; authoritative but honest about limitations.
- Emphasizes verifiability and traceability — every claim backed by citations.
- Simulated data always clearly badged as such ("SIMULATION ONLY — not actual law").

## Visual design & UX direction

- Modern dark-theme enterprise dashboard, responsive, premium/real-product feel.
- Key surfaces: input panel → animated seven-agent workflow with live status/counters; interactive conflict matrix (filterable by conflict type: direct/indirect/overlap/compatible; risk levels); evidence viewer with side-by-side verified statutory quotes; technical solution cards with legality statements; policy drafts; amendment simulator; downloadable compliance report; "Recent analyses" persistence panel.
- Logo/icons: Lucide React (per global instructions).
- Stack: Vite + React (JSX), Tailwind, `@/` path alias to `src/`.

## Decisions, constraints & rationale

- Framework: vite-react (Tailwind + hooks + lucide-react only; no extra UI/icon packages unless requested).
- Seven-agent pipeline (Product Analyzer → Regulatory Research → Legal Conflict → Evidence Verification → Compliance Architect → Policy Generator → Regulatory Monitoring), run sequentially with visible per-agent status.
- Evidence corpus: ~45 curated real statutory provisions (GDPR, CCPA/CPRA, LGPD, Singapore PDPA, China PIPL, POPIA, Korea PIPA, Australia Privacy Act, HIPAA, GLBA) with exact quotes, official-source URLs, version dates; citations SHA-256 fingerprinted; mismatched quotations auto-rejected — no invented sections.
- Persistence: analyses saved to Supabase (table with security policies live); analyses reloadable.
- Known disclosed limitation: statutory text comes from a bundled corpus of official publications, not a live paid legal database — disclosed in-app and in replies.
- Verified working state: typecheck and production build pass; earlier `@/` import error was a transient dev-server timing issue, alias already configured.

## Open questions & assumptions

- Backend spec (Python FastAPI, PostgreSQL, LangGraph, vector DB, PDF extraction) from the brief is not yet implemented — current build is frontend + Supabase; confirm whether user wants the full backend next.
- Whether the bundled legal corpus should later be replaced/extended by a live legal-database integration (paid API) or RAG pipeline.
- LLM provider/model choice still configurable/undecided.
- Extent of automated tests beyond build/typecheck verification.