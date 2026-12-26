# Launch checklist

Nothing launches until every item is checked and the owner approves. Items marked (approval) need the owner's decision.

## Decisions (approval)

- [ ] Consent method for launch (decision 8) and legal review engaged (decision 9)
- [ ] Launch market (decision 10), prices and free tier (decision 11)
- [ ] Domain and marketing budget (decision 12)
- [ ] Paid services: hosting, database, email, monitoring
- [ ] Public deployment
- [ ] Live billing (`ALLOW_LIVE_BILLING=yes`)
- [ ] Any logo derivative (favicon, app icon, light version)

## Content

- [ ] Book One, *The First Class*, approved and published as a digital storybook
- [ ] First 20 achievements and the Manners and Respect badges approved and published
- [ ] Character art and narration voices approved
- [ ] Every remaining sample clearly labeled or removed
- [ ] Unreleased programs show "coming later" only (Money Masters is set to available in the local seed for review)
- [ ] Confidence Academy sample lessons, picture games and challenge wording approved or removed (marked available in the local seed for review)
- [ ] The six My Games mini games' wording approved, with Safety Explorer reviewed by a child-safety professional
- [ ] Emotional Intelligence sample lessons, picture games and challenge wording approved or removed (marked available in the local seed for review)
- [ ] Digital Citizenship sample lessons, picture games and challenge wording approved or removed, with the online-safety advice reviewed by someone qualified
- [ ] Everyday Independence sample lessons, picture games and challenge wording approved or removed (marked available in the local seed for review)
- [ ] Leadership Academy sample lessons, picture games and challenge wording approved or removed (marked available in the local seed for review)
- [ ] Young Entrepreneurs sample lessons, picture games and challenge wording approved or removed (marked available in the local seed for review)
- [ ] Healthy Habits sample lessons, picture games and challenge wording approved or removed (marked available in the local seed for review)
- [ ] Friendships and Relationships sample lessons, picture games and challenge wording approved or removed (marked available in the local seed for review), with the body-safety lesson reviewed by a qualified child-safety professional
- [ ] Safety and Awareness sample lessons, picture games and challenge wording approved or removed (marked available in the local seed for review), with the stranger-safety, secrets and emergency advice reviewed by a qualified child-safety professional
- [ ] Resilience and Mindset sample lessons, picture games and challenge wording approved or removed (marked available in the local seed for review)
- [ ] Community and Compassion sample lessons, picture games and challenge wording approved or removed (marked available in the local seed for review)
- [ ] Money Masters sample lessons, quizzes, simulator and challenge wording approved or removed
- [ ] No testimonials, reviews, counts or outcome claims anywhere

## Privacy and legal

- [ ] Privacy policy, children's privacy notice and terms reviewed by counsel; "draft" labels removed only after review
- [ ] Consent flow implements the approved method; notice version bumped
- [ ] Data retention schedule and vendor processing inventory written
- [ ] Data export and deletion tested on production

## Security

- [x] Restricted child session token in place (closes the known child-mode gap)
- [x] Rate limiting and bot protection on sign-up, sign-in, contact and child-mode exit
- [ ] Decide on a managed bot challenge (for example Turnstile) once real traffic shows the need
- [ ] Email confirmation on; production SMTP configured
- [ ] All staff enrolled in two-step sign-in
- [ ] Independent security review completed, findings fixed
- [ ] Secrets only in the hosting dashboard (Netlify) and GitHub secrets; keys rotated from any used in testing
- [ ] Backups confirmed and a restore drill done
- [ ] Monitoring and alerting for errors and webhook failures
- [ ] Incident response plan written

## Payments

- [ ] Stripe products and prices created and linked
- [ ] Webhook endpoint registered and tested end to end in test mode
- [ ] Customer portal configured (cancel, update card)
- [ ] Receipts and failed-payment emails tested

## Quality

- [ ] All test suites green in CI
- [ ] Accessibility audit on iPad, phone and desktop
- [ ] Performance targets met on a low-end tablet
- [ ] Family usability testing completed and fixes made
- [ ] `noindex` removed from `src/app/layout.tsx` at go-live
