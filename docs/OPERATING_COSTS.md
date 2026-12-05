# Operating costs and revenue estimates

> **These are estimates, not promises.** Provider prices marked *Verified* were read on the providers' pricing pages on 2026-12-04 and must be rechecked before any purchase. Everything else is an *Estimate* based on the assumptions below. Projected revenue is not guaranteed income. Phase One spends nothing: local development, free tiers and Stripe test mode only.

## Assumptions

- 25% of active families pay. Of paying families, 50% Premium monthly ($9.99), 30% Family ($14.99), 20% Annual ($79.99): about **$10.83 average revenue per paying family per month**.
- Stripe: *Verified* 2.9% + 30¢ per card payment plus 0.7% Billing, about $0.64 per paying family per month.
- Media: each active family streams about 0.5 GB of story images and narration a month, served as cached files. Supabase *Verified*: 250 GB cached egress included on Pro, then $0.03 per GB.
- Email: about 10 emails per family per month (approvals, weekly report, receipts).
- Narration is generated once per book and cached, so voice cost does not grow with members.
- AI is used only by staff for drafting, never with children's data.
- Support and marketing are placeholder budgets for the owner to set.

## Monthly operating cost by number of active families (USD)

| Line item | 100 | 500 | 1,000 | 5,000 | 10,000 | 50,000 | 100,000 | Basis |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Hosting (Vercel) | 20 | 20 | 20 | 50 | 100 | 400 | 800 | Verified $20 Pro base; usage above it Estimate |
| Database and auth (Supabase) | 25 | 25 | 25 | 40 | 75 | 150 | 300 | Verified $25 Pro and compute add-ons; size Estimate |
| Media delivery (bandwidth) | 0 | 0 | 8 | 68 | 143 | 743 | 1,493 | Verified $0.03/GB; usage Estimate |
| Storage | 0 | 0 | 0 | 5 | 10 | 20 | 30 | Verified 100 GB included, then $0.0213/GB |
| Email (Resend) | 0 | 20 | 20 | 35 | 35 | 350 | 650 | Verified plan prices; 100,000 tier Estimate |
| AI (staff drafting only) | 20 | 20 | 20 | 50 | 50 | 100 | 150 | Estimate |
| Voice generation (ElevenLabs) | 22 | 22 | 22 | 99 | 99 | 299 | 299 | Verified plan prices; plan choice Estimate |
| Payment processing (Stripe) | 16 | 80 | 159 | 794 | 1,588 | 7,938 | 15,876 | Verified rates × assumed mix |
| Security: monitoring, bot protection, consent checks | 10 | 20 | 30 | 100 | 150 | 500 | 1,000 | Estimate |
| Customer support | 0 | 250 | 500 | 2,000 | 4,000 | 15,000 | 30,000 | Estimate (owner, then contractors) |
| Marketing | 500 | 1,000 | 2,000 | 6,000 | 10,000 | 35,000 | 60,000 | Estimate, owner's budget decision |
| **Total monthly cost** | **613** | **1,457** | **2,804** | **9,241** | **16,250** | **60,500** | **110,598** | |
| Projected subscription revenue | 270 | 1,350 | 2,700 | 13,500 | 27,000 | 135,000 | 270,000 | Estimate, 25% paying |
| **Projected monthly result** | **-343** | **-107** | **-104** | **+4,259** | **+10,750** | **+74,500** | **+159,402** | Estimate |

Technology (hosting, database, media, storage, email, AI, voice) stays under about $400 a month at 1,000 families. Marketing, support and payment fees drive the totals.

## Break-even (estimates)

- **Without marketing**, the platform covers its own running costs at about 11 paying families.
- **With the marketing budgets above**, break-even is near **1,000 active families** (about 260 paying).

## Content, review, security and legal (one-time or per release, estimates)

| Item | Estimated range | Note |
| --- | --- | --- |
| Charm Crew and Ms. Grace character sheets | $1,500 to $6,000 | Once, reused everywhere |
| Illustration for one 40-page book | $3,000 to $12,000 | Same art for print, storybook and quizzes |
| Narration and voice direction per book | $50 to $500 | Synthetic voice low end, human narrator high end |
| Light animation per book (Lottie) | $500 to $3,000 | Limited animation, as the brief asks |
| Educational review per program | $500 to $2,500 | Independent educator review of lessons and challenges |
| Children's privacy legal review | $2,000 to $10,000 | Policies, consent method, COPPA review |
| Security review before launch | $1,000 to $8,000 | Independent review or penetration test |
| Physical book proofs and ISBNs | $50 to $300 | KDP offers a free ISBN; proofs cost printing plus shipping |

## Other revenue (assumptions, not included above)

- **Physical books (Amazon KDP):** royalty is 60% of list price minus printing cost for paperbacks. At an assumed $12.99 list price and an assumed $4 to $6 color printing cost, that is roughly $2 to $4 per book. To be replaced with real KDP quotes.
- **Institutional licensing:** not priced yet. A placeholder of $150 to $300 per classroom per year can be modeled once schools show demand.
- **Annual family plans, gift and lifetime plans:** held until after launch.

## Academy World (3D Adventure Mode)

Estimates from the approved Academy World plan (2026-12-04). Assumes each active student downloads about 60 MB of 3D files a month. *Verified* 2026-12-04: Netlify bandwidth 20 credits per GB (Free 300 credits, Personal $9 for 1,000, Pro $20 for 3,000, extra $10 per 1,500); Cloudflare R2 $0 download fees, 10 GB storage and 10 million reads a month free.

| Active students | 100 | 500 | 1,000 | 5,000 | 10,000 | 50,000 | 100,000 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 3D files from Netlify (USD a month) | 0 | 9 | 20 | 40 | 80 | 400 | 800 |
| 3D files from Cloudflare R2 (USD a month) | 0 | 0 | 0 | 0 | 0 | 2 | 7 |

The private preview runs on Netlify's free plan; the hosting row above was estimated for Vercel and should be re-estimated for Netlify before launch. One-time 3D art and review costs are in the Academy World plan.

## Sources

Supabase, Vercel, Stripe, Stripe Billing, Resend and ElevenLabs pricing pages, read 2026-12-04 (links in the proposal document).
