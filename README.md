# RTP Marketing Compliance Checker

A free, unofficial tool that reads your training-course advertising and points out wording that may break the marketing rules for **Registered Training Providers (RTPs) in Singapore**, including providers of WSQ courses.

![The checker showing a fictional example draft with flagged phrases marked](docs/screenshot.png)

> **Important notice**
> This tool is based on SWDA guidance published in **July and August 2026** (the Terms for Training Providers, Appendix A, of 1 July 2026, and the Marketing Code of Practice of 3 August 2026). That guidance may have changed since.
> It is **not legal advice**, it is **not approved by SWDA**, and it **cannot prove an advertisement is compliant**. You use it at your own risk and stay responsible for everything you publish. The author is not responsible for any loss, penalty or compliance problem that results from using it.
> Read the full [DISCLAIMER](DISCLAIMER.md).

## In plain words

You paste in a draft: a social media caption, an ad, an email, a web page or a sales script. The tool highlights words and phrases that SWDA's marketing rules warn against, such as calling a course "free", promising a job, offering a voucher for referrals, or saying "limited seats". It then lists details that your type of advertisement should include, such as fees, duration and a link to the course page. It ends with a checklist of things only a person can confirm, such as logos and the approved course title.

Think of it as a spell-checker for compliance wording. It catches common slips early, so your reviewer spends time on the hard calls. It does not replace that reviewer.

Your text stays on your computer. Nothing is uploaded.

## Who it is for

**Benefits most**

- Small and mid-sized training providers that have no dedicated compliance team.
- Course administrators, marketing staff and trainers who write or post ads themselves.
- Freelancers and agencies writing for training providers (providers must still make sure any third-party marketing is permitted).
- New marketing hires learning the rules.

**Benefits less**

- Large providers with legal and compliance teams. They may still like it as a quick first screen.
- Anyone looking for official approval. There is no such thing in this tool.

## What it does

- **Flags wording that breaks a stated rule** (shown as *blocking*): "free" or "paid by the government", "SkillsFuture Approved", guarantees, "best" or "#1" claims, job promises, hints that there is no exam, rewards or vouchers for sign-ups or referrals, requests for SingPass passwords.
- **Flags wording that needs a person to decide** (shown as *review*): "funded", "accredited" or "SFC-eligible" claims, discounts, income promises, testimonials, ratings, statistics with no source, pressure language, "open to everyone" wording, targeting seniors, influencer or third-party promotion.
- **Checks for missing details** that suit the format: a course-page link for short posts; registered name, UEN, fees, duration, mode of training and course reference for web pages and emails; provider identification for scripts and messages.
- **Gives you a report** you can copy into your approval record.

"Funded", "accredited" and "SFC-eligible" stay flagged until you tick that you verified that status for the exact course. Ticking turns the flag into a note. It does not hide it.

Every rule, with the paragraph it comes from, is in [RULES.md](RULES.md).

## Drawbacks you should know about

- **It reads words, not meaning.** It can miss non-compliant wording it has no pattern for, and can flag harmless wording that happens to match.
- **English only.** Text in Chinese, Malay, Tamil or any other language is not checked.
- **It cannot check facts.** It does not know a course's real funding or accreditation status, its fees, its reference number, whether a testimonial is genuine, or what is in your images, videos and logos.
- **The rules can go out of date.** SWDA can change its Terms, Circulars and Code at any time. This tool does not update itself.
- **The rule text is a paraphrase.** The author's wording may be wrong or incomplete. The official documents decide.
- **Some flags are cautious judgement calls,** not express SWDA rules. Each rule is labelled with where it comes from.
- **A clean result is not a clearance.** Never publish because the tool said "no flags".

## Rule basis

| Document | Published |
|---|---|
| SWDA Terms for Training Providers, Appendix A (Marketing Guidelines) | 1 July 2026 |
| SWDA Marketing Code of Practice (Annex A to Information Memorandum QMD/2026/3) | 3 August 2026 |

Each rule is labelled **SWDA Terms** (binding contract), **Code of Practice** (SWDA's stated expectations), or **Tool heuristic** (this project's cautious judgement). The official documents are not copied here. Read them on the [Training Partners Gateway](https://www.tpgateway.gov.sg).

## Run it on your own computer

Replace `<username>` and `<repository>` with the names in this repository's address.

### Option 1: use the web link (easiest)

Open **https://\<username\>.github.io/\<repository\>/** in any modern browser. There is nothing to install.

### Option 2: download and open it (works offline)

1. On the repository page, select the green **Code** button, then **Download ZIP**.
2. Unzip the file.
3. Open the `docs` folder and double-click **index.html**. It opens in your browser.

### Option 3: for developers

Requires Git and Node.js 18 or newer.

```bash
git clone https://github.com/<username>/<repository>.git
cd <repository>
npm run serve          # then open http://localhost:8080
npm test               # run the automated tests
```

## Use the engine in your own code

```js
const { check, segments, toMarkdown } = require('./docs/checker.js');

const result = check('Take this course for free!', {
  channel: 'short',                       // 'short' | 'long' | 'message'
  confirmed: { funded: false, accredited: false, listed: false },
  strict: false,                          // treat urgency wording as blocking
  provider: { name: '', uen: '' },        // optional, enables exact checks
  customFlags: [],                        // your own phrases to flag
  requiredText: []                        // text that must appear
});

result.verdict;   // 'blocked' | 'review' | 'no-flags'
result.findings;  // [{ ruleId, severity, match, start, end, message, ref, ... }]
```

## Project layout

```
docs/            the app (served by GitHub Pages)
  rules.js         all rules and manual checks, as data
  checker.js       the engine (no dependencies)
  app.js           the page logic
  index.html, style.css
tests/           automated tests: every rule has examples that must and must not fire
scripts/         rules-doc.js builds RULES.md; serve.js is a tiny local server
RULES.md         generated rules reference (do not edit by hand)
DISCLAIMER.md    the full notice
```

## Contributing

Corrections and updates are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). After changing `docs/rules.js`, run `npm run docs` and `npm test`.

## License

MIT. See [LICENSE](LICENSE) and [DISCLAIMER](DISCLAIMER.md). The SWDA documents referred to remain the property of their publisher.
