# Membership mock-up: notes

This is the mock-up for the membership page revamp (master list item 11). It was signed off and published to `main` on 30 November 2026 as [paddyiveson/TEI#48](https://github.com/paddyiveson/TEI/pull/48), which replaced `membership.html`. This branch is reference only and is never merged.

- **Live page:** https://www.theeverydayinvestor.uk/membership.html
- **Mock preview:** https://tei-website-git-mock-membership-tei26.vercel.app/mock/membership/
- **Hero lab:** https://tei-website-git-mock-membership-tei26.vercel.app/mock/membership/hero/

## What went live

| Mock-up (this branch) | Live page (`main`) |
|---|---|
| `mock/membership/index.html` | `membership.html` |
| `mock.css`, `hero-k.css` | `assets/membership.css` |
| `mock.js`, `hero-k.js` | `assets/membership.js` |
| `img/` | `assets/img/membership/` |
| `rec/` | `assets/video/membership/` |

**Taken out for the live page:** the review bar, the section notes, the Year coaching visual, the member view and the hidden testimonial.

**Added after the mock-up, on the live page only:** WhatsApp as a second option in the fit check result, and "Not ready to book? Message us on WhatsApp" under the tier comparison.

## Sections, in order

1. **Hero:** "A plan that revolves around you." The subheading reads "Built with your coach and updated as your life changes."
   - **Desktop:** twelve cards, each one clear detail of membership, orbit the heading on a ring tilted 12° (rising to the left), one turn every 40 seconds. Hover slows the ring to a crawl, lifts the card and shows a caption. Clicking a card goes to its section.
   - **Phones:** "Your plan" (a notepad mark) sits at the centre, with Coaching, Research, Guides & Tools, Wealth OS and Community travelling round it on a circular track. A touch slows it. "See the tiers and prices" sits below.
   - **Both:** the headline arrives line by line first, then the motion starts.
2. **Coaching:** "A coach for the whole year, not just the plan." Shows the outputs: session notes, a next step and messages. On phones they form a cycling stack.
3. **Research:** "Read the market the way we do." Shows a short, blurred walkthrough of the ONDS earnings review and the kinds of research: company deep dives, earnings reviews, earnings season roundups, research notes and market history.
4. **Wealth OS:** the screens play through by themselves, like the homepage, and stop for good at the first touch.
5. **Tools:**
   - The Portfolio Lab is an interactive stepper, inside a phone frame on phones.
   - The Wealth Forecast walkthrough has chapters.
   - Tax Scenario is shown as "Coming soon".
6. **Community:** the members' group as a phone, looping. Messages are invented and never give tips.
7. **Tiers:** "Choose the level of support you need."
   - One comparison table whose columns light up.
   - An outline "Get started" button (to /book) that turns champagne.
   - No £ in the table rows.
   - On phones, a tier switch.
8. **Fit:** "Is membership right for you?" A three-question yes or no check that stores nothing, plus "It is not the right fit if" and the promise lines.
9. **Terms:** "Simple terms, no surprises." A timeline with questions beside it. On phones the questions sit behind "Common questions".
10. **Close:** "What are you waiting for?" This is a deliberate exception to the no-urgency rule, chosen by the owner.

## Rules held throughout

- **House style:**
  - no em dashes, no contractions, straight quotes, UK spelling;
  - no "you should", no urgency (except the close, by choice).
- **What never appears:** no £15 arrangement, no 0.75%, no founder name anywhere, including in images.
- **Figures:** no company figures readable on the page. The research video is blurred, and Wealth OS and the tools use the demo client with example figures and invented names.
- **Research framing:** research is education, never a recommendation. The not-advice line is in the footer.
- **Layout:** every section fits one screen at every size, including phones, and there are no eyebrows.

## Decisions to revisit

- **One session:** the FAQ says to get in touch and the support and cost are agreed case by case. One-off and ad hoc coaching offers still need deciding.
- **Tax Scenario:** stays "Coming soon" until the tool is live.
- **Testimonial:** left out until there is one to use.
- **Clean URLs:** addresses without `.html` (for example `/membership`) return "Page not found" across the whole site. Clean URLs could be switched on in the Vercel config.

## Motion list

- **Hero:** headline sequence, then the ring (desktop) or the circular orbit (phones).
- **Coaching:** the outputs arrive in turn; on phones the stack cycles every 3.4 seconds.
- **Research:** the video plays while on screen. With reduced motion it shows a Play button instead.
- **Wealth OS:** autoplay, with each tab lasting 7 seconds and a slow scroll; stops at the first touch.
- **Tools:** Lab stepper; Forecast chapters seek the video.
- **Community:** the chat types and loops while on screen.
- **Tiers:** strip scene; the column lights on hover, focus or tap.

With reduced motion, everything shows its end state. With JavaScript off, the page is static and complete.

## Assets and scripts (on this branch)

- `capture-wos.js`: Wealth OS screens from the Quiet mock-up, with names and goals swapped for invented ones.
- `capture-tools.js`: Portfolio Lab stages from the demo client. Phone stages are captured in three parts (top, body, bar).
- `record-chat.js` and `record-research.js`: the community chat and the blurred research walkthrough.
- `img/ring-*.jpg`: the hero's cropped detail cards.
- `img/hero-guide-phone.jpg`: the Tax Wrapper Guide, which shows public allowances only.
- `hero/`: the hero lab, with options A, C, D, H and K (K is the one that shipped).
- `shots/`: review images from each round.

## For future changes

Edit `membership.html` and `assets/membership.*` on a `page/*` branch from `main`, and hand over with a pull request.

On Vercel, only `main`, `mock/*` and `page/*` branches build, using the project's ignored-build-step rule:

```
case "$VERCEL_GIT_COMMIT_REF" in main|mock/*|page/*) exit 1;; *) exit 0;; esac
```
