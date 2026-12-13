# Contributing

Thanks for helping keep the rules accurate. The most valuable contributions are corrections to what a rule says, and updates when SWDA publishes something new.

## Ground rules

- **Cite the source.** Every rule needs a `ref` (for example "Appendix A, para 10") pointing at a public SWDA document.
- **Paraphrase.** Write rule messages in your own words. Do not paste text from SWDA documents, and do not commit the documents themselves.
- **Public information only.** Do not add anything from an internal or confidential document, a real organisation's course list, or a real person's testimonial.
- **Be honest about the source.** Use `source: 'terms'` only for rules that come from the Terms or Appendix A, `'code'` for the Marketing Code of Practice, and `'practice'` for conservative heuristics that are not express SWDA rules.
- **Prefer review over block** unless the wording clearly breaches a stated prohibition.

## Changing or adding a rule

1. Edit `docs/rules.js`. Each rule is a plain object; the header comment explains the fields.
2. Add at least one `examples.hit` (text that must fire the rule) and one `examples.miss` (similar text that must not).
3. Run `npm test`. Fix any false positives your pattern causes on existing examples.
4. Run `npm run docs` to regenerate `RULES.md`, and commit it.
5. Add a line to `CHANGELOG.md`. If the change follows a new SWDA publication, update `meta.bases` in `rules.js` with the document name and date.

## Writing patterns

- Use word boundaries (`\b`) and case-insensitive flags.
- Avoid nested quantifiers. A test checks that large and pathological inputs run quickly.
- Use `exceptions` for harmless phrases that share words with a risky one (for example "feel free").
- Keep patterns specific. A noisy rule teaches people to ignore the tool.

## Reporting a problem

Open an issue with the phrase that was wrongly flagged or missed, the channel you used, and the SWDA paragraph you believe applies. Please do not paste confidential marketing material.
