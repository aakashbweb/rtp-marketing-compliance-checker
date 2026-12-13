/*
 * Rule data for the RTP Marketing Compliance Checker.
 *
 * Everything the checker flags lives here, so rules can be reviewed, corrected
 * and extended without touching the engine. Rule text is PARAPHRASED from public
 * SWDA documents (see `meta.bases`); it is not a copy of them, and it is not legal advice.
 *
 * Rule shape:
 *   id            unique kebab-case id
 *   title         short label shown in the UI
 *   severity      'block'  = wording that breaches a stated prohibition
 *                 'review' = risky or conditional wording; a person must decide
 *                 'note'   = informational
 *   source        'terms'    -> Terms for Training Providers (incl. Appendix A), binding contract
 *                 'code'     -> SWDA Marketing Code of Practice, SWDA's stated expectations
 *                 'practice' -> this tool's conservative heuristic, not an express SWDA rule
 *   ref           where to read the original
 *   message       what is wrong / what to do (paraphrased)
 *   patterns      RegExp[] to search for
 *   exceptions    RegExp[] tested against the text around a match; a hit skips that match
 *   unlessConfirmed  'funded' | 'accredited' | 'listed': downgraded to a note when the user
 *                 ticks that status as verified for the specific course
 *   strictBlock   true -> promoted to 'block' when "strict mode" is on
 *   sourceLinkDowngrade  true -> downgraded to a note when the text contains a URL
 *   examples      { hit: string[], miss: string[] } used by the automated tests
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RTP_RULES = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const meta = {
    version: '0.1.0',
    bases: [
      { name: 'SWDA Terms for Training Providers, Appendix A (Marketing Guidelines)', published: '2026-07-01' },
      { name: 'SWDA Marketing Code of Practice (Annex A to Information Memorandum QMD/2026/3)', published: '2026-08-03' }
    ],
    verifyAt: 'https://www.tpgateway.gov.sg',
    disclaimer:
      'Unofficial, community tool. Not legal advice and not affiliated with or endorsed by SWDA. ' +
      'Based on SWDA guidance published in July and August 2026, which may since have changed. ' +
      'Keyword matching cannot prove an advertisement is compliant. You use this tool at your own risk ' +
      'and remain responsible for your own advertisements. The author accepts no liability for any loss, ' +
      'penalty or compliance consequence. Always check the current Terms, Circulars and Code on the ' +
      'Training Partners Gateway before publishing.'
  };

  const rules = [
    // ---------------------------------------------------------------- BLOCK
    {
      id: 'no-free',
      title: '"Free" or no-cost wording',
      severity: 'block',
      source: 'terms',
      ref: 'Appendix A, para 10',
      message:
        'A course must not be presented as free, government-paid or SWDA-paid, or in words with a similar effect. ' +
        'Describe fees and funding factually and link to the official course page.',
      patterns: [
        /(?<![\w-])free(?!\w)/gi,
        /#\w*free(?!dom)\w*/gi,
        /\b(?:no|zero)[\s-]+(?:cost|charge|fees?)\b/gi,
        /\bat\s+no\s+(?:cost|charge)\b/gi,
        /\bcomplimentary\b/gi,
        /\bwithout\s+(?:paying|any\s+cost|any\s+fees?)\b/gi,
        /\b(?:100\s*%|fully|totally|completely)\s+(?:funded|sponsored|subsidi[sz]ed|paid|covered)\b/gi,
        /\bno\s+out[\s-]of[\s-]pocket\b/gi,
        /(?<!\w)S?\$\s?0(?:\.00)?(?!\d)(?!\.\d)/gi,
        /\b(?:paid|covered|sponsored|funded|subsidi[sz]ed)\s+(?:for\s+)?by\s+(?:the\s+)?(?:government|SWDA|SSG)\b/gi,
        /\bgovernment[\s-](?:paid|funded|sponsored|pays)\b/gi,
        /\b(?:government|SWDA)\s+(?:will\s+)?(?:pays?|covers?|sponsors?)\b/gi
      ],
      exceptions: [
        /feel\s+free/i,
        /free\s+(?:from|of)\b/i,
        /free\s+(?:time|to\s+(?:contact|ask|reach|call|message|enquire|inquire))\b/i
      ],
      examples: {
        hit: ['Take this course for free!', 'It is a #FreeCourse', 'Fully funded by the government', 'Pay $0 today', 'at no cost to you'],
        miss: ['Feel free to contact us', 'A stress-free classroom', 'Free from distractions', 'Fees are shown on the course page']
      }
    },
    {
      id: 'skillsfuture-approved',
      title: '"SkillsFuture Approved"',
      severity: 'block',
      source: 'terms',
      ref: 'Appendix A, para 2',
      message:
        'The phrase "SkillsFuture Approved" must not be used. "SFC-eligible" may be used only for Listed Courses.',
      patterns: [
        /skillsfuture[\s-]+approved/gi,
        /approved\s+by\s+(?:skillsfuture|SSG)\b/gi,
        /\bSSG[\s-]approved\b/gi
      ],
      examples: {
        hit: ['A SkillsFuture Approved course', 'SkillsFuture-approved training', 'Approved by SkillsFuture'],
        miss: ['SkillsFuture Credit may be used for Listed Courses', 'Approved course title shown on the page']
      }
    },
    {
      id: 'guarantee',
      title: 'Guarantees',
      severity: 'block',
      source: 'terms',
      ref: 'Appendix A, paras 17 and 19',
      message:
        'Guarantees of success, passing or results are exaggerated or misleading claims. State the course content and the assessment requirements instead.',
      patterns: [
        /\bguarantee[sd]?\b/gi,
        /\bassured?\s+(?:success|pass|results?|certification|outcomes?)\b/gi,
        /\b(?:100\s*%|hundred\s+percent)\s+(?:pass(?:\s+rate)?|success|certified|certification|results?)\b/gi,
        /\bpass(?:ing)?\s+(?:is\s+)?(?:guaranteed|assured|certain)\b/gi,
        /\brisk[\s-]free\b/gi
      ],
      exceptions: [
        /(?:no|not|cannot|can'?t|don'?t|doesn'?t|does\s+not|do\s+not|never)\s+(?:be\s+)?guarantee/i,
        /without\s+guarantee/i
      ],
      examples: {
        hit: ['Guaranteed pass!', 'We guarantee your success', '100% pass rate', 'Risk-free enrolment'],
        miss: ['We cannot guarantee any outcome', 'There is no guarantee of results', 'Learn the basics of patrol duties']
      }
    },
    {
      id: 'superlative-claims',
      title: 'Rankings and superlatives',
      severity: 'block',
      source: 'terms',
      ref: 'Appendix A, para 17; Code of Practice, para 3(d)',
      message:
        'Rankings and superlatives (for example "best provider", "#1", "most popular") are not allowed. Focus on factual course content and learning outcomes.',
      patterns: [
        /\b(?:no\.?\s*1|number\s+(?:one|1))\b/gi,
        /(?<!\w)#\s?1\b/g,
        /\bnumber[\s-]one\b/gi,
        /\b(?:the\s+)?best\s+(?:\w+\s+){0,2}(?:course|training|provider|school|institute|academy|centre|center|trainers?|in\s+(?:singapore|class|town))\b/gi,
        /\bmost\s+(?:popular|demanded|sought[\s-]after|trusted|recommended|affordable|in[\s-]demand|successful|effective|comprehensive)\b/gi,
        /\b(?:highest|top)[\s-]+(?:rated|ranked|pass(?:ing)?\s+rate)\b/gi,
        /\b(?:unrivall?ed|unbeatable|unmatched|foolproof|fail[\s-]?proof)\b/gi
      ],
      examples: {
        hit: ['The best training provider in Singapore', 'Our #1 course', 'Most popular course', 'Top-rated centre', 'Unbeatable results'],
        miss: ['Follow best practices on site', 'This course covers access control', 'Join our next intake']
      }
    },
    {
      id: 'employment-claim',
      title: 'Job or employment promises',
      severity: 'block',
      source: 'terms',
      ref: 'Appendix A, para 18',
      message:
        'An advertisement must not say or imply that the provider can secure employment for trainees. Describe skills gained, not jobs promised.',
      patterns: [
        /\bjob\s+(?:guaranteed|placement|assurance)\b/gi,
        /\b(?:guaranteed|assured)\s+(?:job|employment|placement|interview)s?\b/gi,
        /\bguarantee[sd]?\s+(?:a\s+|you\s+(?:a\s+)?)?(?:jobs?|employment|interviews?|placement)\b/gi,
        /\b(?:we|will)\s+(?:will\s+)?(?:secure|arrange|find|get|place|land)\s+you\b[^.!?\n]{0,25}\b(?:job|employment|position|interview|hired|employed)s?\b/gi,
        /\bplacement\s+(?:service|assistance|support|guarantee)s?\b/gi
      ],
      examples: {
        hit: ['Job placement guaranteed', 'We will get you hired', 'We will find you a job after the course', 'Placement assistance included'],
        miss: ['Learn skills used in security roles', 'Build knowledge of food hygiene']
      }
    },
    {
      id: 'no-assessment',
      title: 'Implying no assessment',
      severity: 'block',
      source: 'terms',
      ref: 'Appendix A, para 14',
      message:
        'Never say or imply that a course can be completed without passing an assessment or exam, even if that happens to be true. Leave assessment out of claims rather than downplaying it.',
      patterns: [
        /\bno\s+(?:exams?|examinations?|tests?|assessments?)\b/gi,
        /\bwithout\s+(?:any\s+|an?\s+|taking\s+)?(?:exams?|tests?|assessments?)\b/gi,
        /\b(?:exam|test|assessment)[\s-]?free\b/gi,
        /\bno\s+need\s+to\s+(?:take|sit|pass|do|undergo)\b[^.!?\n]{0,20}(?:exam|test|assessment)/gi,
        /\b(?:just|simply|only)\s+(?:show\s+up|turn\s+up|attend)\b/gi,
        /\b(?:automatic(?:ally)?|auto)[\s-]*(?:pass(?:ed)?|certified|certificate)\b/gi,
        /\battendance\s+(?:only|is\s+(?:all|enough))\b/gi,
        /\beasy\s+(?:pass|exam|test|certificate|certification)\b/gi
      ],
      examples: {
        hit: ['No exam required', 'Get certified without any test', 'Just attend and receive your certificate', 'An easy pass'],
        miss: ['The course includes an assessment', 'Learn about testing procedures']
      }
    },
    {
      id: 'rewards-for-signup',
      title: 'Rewards, vouchers, referrals, lucky draws',
      severity: 'block',
      source: 'terms',
      ref: 'Appendix A, para 11; Terms, cl 17.15; Code of Practice, para 3(a)',
      message:
        'Without prior written SWDA permission, do not offer or reference rewards, vouchers, gifts, lucky draws or anything of monetary value for sign-ups or referrals. ' +
        'The Code also lists transport allowances and monetary completion awards. Discounts are handled separately under cl 17.15.',
      patterns: [
        /\breferral\s+(?:bonus|reward|award|fee|incentive|gift|voucher|program(?:me)?|scheme|commission|credit)s?\b/gi,
        /\brefer[\s-]a[\s-]friend\b/gi,
        /\brefer\s+(?:a\s+)?(?:friends?|colleagues?|family|someone)\b/gi,
        /\bvouchers?\b/gi,
        /\blucky\s+draws?\b/gi,
        /\b(?:raffle|giveaways?|sweepstakes?|prizes?|freebies?|goodie\s+bags?)\b/gi,
        /\bgift\s*(?:cards?|vouchers?|sets?|hampers?|packs?)\b/gi,
        /\bcash\s*(?:back|rebate|reward|prize|incentive)s?\b/gi,
        /\bcashback\b/gi,
        /\b(?:transport|travel|meal)\s+(?:allowance|subsid\w+|reimbursement)s?\b/gi,
        /\bcompletion\s+(?:bonus|award|reward|allowance|incentive|payment|prize)s?\b/gi,
        /\b(?:sign[\s-]?up|enrol(?:l)?ment|registration)\s+(?:bonus|reward|gift|incentive)s?\b/gi,
        /\bget\s+paid\s+(?:to|for)\s+(?:attend|study|learn|train|complet)\w*/gi
      ],
      examples: {
        hit: ['Refer a friend and get a voucher', 'Join our lucky draw', 'Earn a completion bonus', 'Transport allowance for every learner', 'Referral rewards for HR teams'],
        miss: ['Ask your employer about training', 'Read the course page for details']
      }
    },
    {
      id: 'rewards-for-reviews',
      title: 'Rewards linked to reviews or feedback',
      severity: 'block',
      source: 'code',
      ref: 'Code of Practice, para 3(a)',
      message:
        'Do not give rewards or anything of monetary value in return for positive reviews or ratings, including TRAQOM feedback.',
      patterns: [
        /\b(?:review|rating|feedback|TRAQOM)\b[^.!?\n]{0,30}\b(?:reward|incentive|gift|voucher|bonus|prize|discount)\w*/gi,
        /\b(?:reward|incentive|gift|voucher|bonus|prize|discount)\w*\b[^.!?\n]{0,30}\b(?:review|rating|feedback)\b/gi
      ],
      examples: {
        hit: ['Leave a review and get a voucher', 'A gift for your positive rating'],
        miss: ['Please share honest feedback', 'Read our reviews page']
      }
    },
    {
      id: 'singpass-credentials',
      title: 'Asking for SingPass credentials',
      severity: 'block',
      source: 'terms',
      ref: 'Appendix A, para 13',
      message:
        'Never ask trainees or prospects for SingPass passwords or user IDs, in any channel.',
      patterns: [
        /\bsing\s?pass\b[^.!?\n]{0,50}\b(?:password|pass\s?word|credentials?|user\s?-?id|user\s?-?name)\b/gi,
        /\b(?:password|credentials?|user\s?-?id|user\s?-?name)\b[^.!?\n]{0,50}\bsing\s?pass\b/gi,
        /\b(?:send|share|give|provide|submit)\b[^.!?\n]{0,30}\byour\s+sing\s?pass\b/gi
      ],
      examples: {
        hit: ['Send us your SingPass password', 'Share your SingPass user ID to enrol'],
        miss: ['Scan the QR code to record attendance', 'Use your own device to sign in']
      }
    },

    // --------------------------------------------------------------- REVIEW
    {
      id: 'funded-claim',
      title: '"Funded" or subsidy wording',
      severity: 'review',
      source: 'terms',
      ref: 'Appendix A, para 3(a)',
      message:
        'A course may be described as funded (or in similar words, including subsidised) only if it is an SWDA-Funded Course. Verify the status for this exact course, then tick the confirmation box.',
      unlessConfirmed: 'funded',
      patterns: [
        /\bfunded\b/gi,
        /\bfunding\s+(?:is\s+|are\s+)?(?:available|provided|offered|granted|support\w*)\b/gi,
        /\bsubsid(?:y|ies|ised|ized|ise|ize)\b/gi
      ],
      examples: {
        hit: ['This is a funded course', 'Subsidised fees available', 'Funding is available'],
        miss: ['Learn about food safety', 'Fees, funding and course dates are on the course page']
      }
    },
    {
      id: 'accredited-claim',
      title: '"Accredited" wording',
      severity: 'review',
      source: 'terms',
      ref: 'Appendix A, para 3(b)',
      message:
        'A course may be described as accredited (or in similar words) only if it holds Accredited Course Status. Verify it for this exact course, then tick the confirmation box.',
      unlessConfirmed: 'accredited',
      patterns: [/\baccredit(?:ed|ation|ing)\b/gi],
      examples: {
        hit: ['An accredited course', 'Accreditation granted'],
        miss: ['A recognised industry topic']
      }
    },
    {
      id: 'sfc-eligible',
      title: '"SFC-eligible" wording',
      severity: 'review',
      source: 'terms',
      ref: 'Appendix A, para 2',
      message:
        '"SFC-eligible" may describe Listed Courses only. Check that the course is on the Course Directory (MySkillsFuture), then tick the confirmation box.',
      unlessConfirmed: 'listed',
      patterns: [
        /\bSFC[\s-]*(?:eligible|claimable|usable)\b/gi,
        /\bSkillsFuture\s+Credit[\s-]*(?:eligible|claimable)\b/gi,
        /\bSkillsFuture[\s-]+(?:eligible|claimable)\b/gi,
        /\b(?:claimable|payable|usable)\s+(?:with|using|via|under)\s+(?:your\s+)?(?:SkillsFuture(?:\s+Credit)?|SFC)\b/gi,
        /\bcan\s+(?:use|apply|claim)\s+(?:your\s+)?(?:SkillsFuture(?:\s+Credit)?|SFC)\b/gi
      ],
      examples: {
        hit: ['SFC-eligible course', 'SkillsFuture Credit eligible', 'Claimable with SkillsFuture Credit', 'You can use your SFC'],
        miss: ['Details on MySkillsFuture']
      }
    },
    {
      id: 'sfc-exclusivity',
      title: 'Suggesting SkillsFuture Credit works only for certain providers',
      severity: 'review',
      source: 'terms',
      ref: 'Appendix A, para 9',
      message:
        'Do not give the impression that SkillsFuture Credit can be used only for specific providers or courses.',
      patterns: [
        /\b(?:SkillsFuture\s+Credit|SFC)\b[^.!?\n]{0,40}\bonly\b/gi,
        /\bonly\b[^.!?\n]{0,40}\b(?:SkillsFuture\s+Credit|SFC)\b/gi,
        /\bexclusive(?:ly)?\b[^.!?\n]{0,30}\b(?:SkillsFuture|SFC)\b/gi
      ],
      examples: {
        hit: ['SFC can only be used with us', 'Only our courses accept SkillsFuture Credit'],
        miss: ['Course dates are on the page']
      }
    },
    {
      id: 'sfc-pressure',
      title: 'Pushing people to use up SkillsFuture Credit',
      severity: 'review',
      source: 'code',
      ref: 'Terms, cl 6D.3; Code of Practice, para 3(b)',
      message:
        'Do not influence a trainee\'s choice to use SkillsFuture Credit, and avoid "use it before it expires" style prompts. Neutral, compliant promotion of a Listed Course is not itself influence.',
      patterns: [
        /\b(?:use|utili[sz]e)\s+up\b[^.!?\n]{0,30}(?:SkillsFuture|SFC|credits?)/gi,
        /\b(?:SkillsFuture(?:\s+Credit)?|SFC|credits?)\b[^.!?\n]{0,30}\b(?:expir\w+|go(?:es)?\s+to\s+waste|unused|lapse\w*)\b/gi,
        /\bhave\s+you\s+(?:used|utili[sz]ed)\s+your\s+(?:SkillsFuture|SFC)/gi,
        /\bdon'?t\s+(?:let|waste)\b[^.!?\n]{0,30}(?:SkillsFuture|SFC|credits?)/gi
      ],
      examples: {
        hit: ['Use up your SkillsFuture Credit now', 'Your SFC will expire soon', 'Have you used your SkillsFuture Credit?'],
        miss: ['Check your eligibility on MySkillsFuture']
      }
    },
    {
      id: 'scheme-reference',
      title: 'SWDA incentive or scheme named as a hook',
      severity: 'review',
      source: 'terms',
      ref: 'Appendix A, para 12',
      message:
        'Unless permitted, do not refer to incentives or subsidy schemes provided by SWDA to attract trainees. Scheme names change, so keep this list updated.',
      patterns: [
        /\bSkillsFuture\s+Enterprise\s+Credit\b/gi,
        /\bSFEC\b/g,
        /\bWorkfare\s+Training\s+Support\b/gi,
        /\bWTS\b/g,
        /\bMid[\s-]Career\s+Enhanced\s+Subsid\w+/gi,
        /\bETSS\b/g,
        /\bEnhanced\s+Training\s+Support\b/gi,
        /\bAbsentee\s+Payroll\b/gi,
        /\bSkillsFuture\s+Level[\s-]Up\b/gi,
        /\bincentives?\b/gi
      ],
      examples: {
        hit: ['Claim the Workfare Training Support', 'Use SFEC for your team', 'Great incentives available'],
        miss: ['Course details on MySkillsFuture']
      }
    },
    {
      id: 'regulator-approval',
      title: 'Approval or endorsement wording',
      severity: 'review',
      source: 'practice',
      ref: 'Appendix A, paras 3 and 19',
      message:
        'Wording that suggests the regulator or government approved or endorsed the course can mislead. Only state statuses you can evidence for the exact course.',
      patterns: [
        /\b(?:SWDA|government|MOE|MOM)[\s-]+(?:approved|endorsed|recognised|recognized|certified)\b/gi,
        /\b(?:approved|endorsed|recognised|recognized)\s+by\s+(?:SWDA|the\s+government)\b/gi
      ],
      examples: {
        hit: ['A government-approved course', 'Endorsed by SWDA'],
        miss: ['Course title as listed on MySkillsFuture']
      }
    },
    {
      id: 'discount-mention',
      title: 'Discounts and price promotions',
      severity: 'review',
      source: 'terms',
      ref: 'Terms, cl 17.15; Appendix A, paras 5 and 11',
      message:
        'Discounts are allowed only within cl 17.15 (not based on funding eligibility, recorded correctly in the Training Partners Gateway and shown on invoices). If you advertise a discount, show it in the ad. Do not tie it to referrals or sign-up rewards without SWDA permission.',
      patterns: [
        /\bdiscount(?:s|ed)?\b/gi,
        /\b\d{1,3}\s*%\s*(?:off|discount|rebate)\b/gi,
        /\b(?:early[\s-]?bird|bulk\s+(?:rate|pricing|booking)|group\s+(?:rate|discount)|member(?:ship)?\s+(?:rate|price)|promo(?:tion(?:al)?)?\s*(?:price|rate|code|offer)|special\s+(?:price|rate|offer|deal)|rebate|coupon|bundle\s+(?:price|deal|offer)|on\s+sale)\b/gi
      ],
      examples: {
        hit: ['Early bird discount', '20% off this month', 'Use promo code SAVE', 'Special offer for groups'],
        miss: ['Fees are listed on the course page']
      }
    },
    {
      id: 'income-claim',
      title: 'Income or wealth promises',
      severity: 'review',
      source: 'code',
      ref: 'Code of Practice, para 3(d); Appendix A, para 17',
      message:
        'Claims about earnings, wealth or promotions are exaggerated unless substantiated. The Code gives "profitable side business" and "become a millionaire" as examples of what not to say.',
      patterns: [
        /\b(?:millionaire|rich|wealth\w*|six[\s-]figure|financial\s+(?:freedom|independence)|passive\s+income|side\s+(?:business|hustle|income|gig)|profitable|lucrative|high[\s-]paying|well[\s-]paid|earn\s+more|earning\s+potential|higher\s+(?:salary|pay|income|wages?)|salary\s+(?:increase|rise|hike|jump)|pay\s+(?:rise|raise|hike)|get\s+promoted|double\s+your\s+(?:income|salary)|boost\s+your\s+(?:income|salary|earnings))\b/gi
      ],
      examples: {
        hit: ['Start a profitable side business', 'Become a millionaire', 'Enjoy a salary increase', 'High-paying roles await'],
        miss: ['Build skills for your current role']
      }
    },
    {
      id: 'superlative-soft',
      title: 'Possibly exaggerated language',
      severity: 'review',
      source: 'practice',
      ref: 'Appendix A, para 17; Code of Practice, para 3(d)',
      message:
        'Strong adjectives can read as exaggerated claims. Prefer plain, factual descriptions of what the course covers.',
      patterns: [
        /\b(?:leading|premier|world[\s-]class|ultimate|best|finest|perfect|revolutionary|game[\s-]chang\w+|amazing|incredible|life[\s-]chang\w+)\b/gi
      ],
      exceptions: [
        /best\s+practices?/i,
        /to\s+the\s+best\s+of/i,
        /(?:do|doing|try|trying)\s+(?:your|my|their)\s+best/i,
        /leading\s+(?:to|up\s+to)\b/i
      ],
      examples: {
        hit: ['A world-class experience', 'The ultimate course', 'Life-changing skills'],
        miss: ['Follow best practices', 'A course leading to a certificate']
      }
    },
    {
      id: 'employment-soft',
      title: 'Job-opportunity wording',
      severity: 'review',
      source: 'practice',
      ref: 'Appendix A, para 18',
      message:
        'General job-opportunity wording can come close to implying you can secure employment. Keep it to what the course teaches, and substantiate any market claim with a source.',
      patterns: [
        /\b(?:job|employment|career)\s+(?:opportunit(?:y|ies)|openings?|prospects?|assistance|matching|referrals?)\b/gi,
        /\bget\s+hired\b/gi,
        /\bimmediate(?:ly)?\s+employ\w+\b/gi,
        /\bemployers?\s+(?:are\s+)?(?:hiring|looking)\b/gi
      ],
      examples: {
        hit: ['Open up job opportunities', 'Get hired faster', 'Employers are hiring'],
        miss: ['Learn first aid skills']
      }
    },
    {
      id: 'testimonial',
      title: 'Testimonials',
      severity: 'review',
      source: 'terms',
      ref: 'Appendix A, para 16',
      message:
        'A testimonial must be genuine and show the trainee\'s name, how they relate to you, and the year. Keep contact details so SWDA can verify it within 14 calendar days of asking. Never publish invented testimonials.',
      patterns: [
        /\btestimonials?\b/gi,
        /\b(?:what|hear\s+from)\s+our\s+(?:learners?|students?|graduates?|trainees?|alumni|participants?|customers?|clients?)\b/gi,
        /\b(?:learners?|students?|graduates?|trainees?|alumni|participants?)\s+(?:say|says|said|share[sd]?|testif\w+)\b/gi,
        /\bsuccess\s+stor(?:y|ies)\b/gi,
        /[“"][^”"\n]{30,}[”"]/g
      ],
      examples: {
        hit: ['Read our testimonials', 'What our learners say', '"This course changed how I handle incidents at work every day."'],
        miss: ['Course content overview']
      }
    },
    {
      id: 'traqom-claims',
      title: 'TRAQOM, ratings and satisfaction figures',
      severity: 'review',
      source: 'terms',
      ref: 'Appendix A, para 15',
      message:
        'Do not use TRAQOM survey information in a way that misleads. If you quote ratings, make them accurate, current and traceable to the official source.',
      patterns: [
        /\bTRAQOM\b/gi,
        /\bcourse\s+(?:rating|survey|satisfaction)s?\b/gi,
        /\b(?:learner|trainee|student|participant)\s+satisfaction\b/gi,
        /\b\d(?:\.\d+)?\s*(?:\/|out\s+of)\s*5\b/gi,
        /\b\d(?:\.\d+)?[\s-]?stars?\b/gi,
        /\bsatisfaction\s+(?:rate|score|rating)\b/gi
      ],
      examples: {
        hit: ['Rated 4.8 out of 5 on TRAQOM', 'A 5-star course', 'High learner satisfaction'],
        miss: ['A practical course']
      }
    },
    {
      id: 'claim-needs-source',
      title: 'Statistics and market claims need a source',
      severity: 'review',
      source: 'code',
      ref: 'Code of Practice, para 3(d)',
      message:
        'Data or claims should come with a source in the advertisement. The Code shows a claim about a growing sector supported by links to government reports as the acceptable pattern.',
      sourceLinkDowngrade: true,
      patterns: [
        /\b\d{1,3}(?:[.,]\d+)?\s*%/gi,
        /\b(?:over|more\s+than|above)\s+\d[\d,]*\+?\s+(?:learners?|trainees?|students?|graduates?|participants?|alumni|companies|employers|organi[sz]ations|years?)\b/gi,
        /\b\d[\d,]*\+\s+(?:learners?|trainees?|students?|graduates?|participants?|alumni|companies|employers)\b/gi,
        /\b(?:fastest[\s-]growing|high(?:ly)?[\s-]+demand|in[\s-]demand|growing\s+demand|rising\s+demand|(?:skills?|labou?r|manpower)\s+shortage|booming|surging|rapidly\s+growing)\b/gi,
        /\b(?:industry|sector|market)\s+(?:is\s+)?(?:growing|expanding)\b/gi
      ],
      exceptions: [/\d\s*%\s*(?:off|discount|rebate)/i],
      examples: {
        hit: ['Over 5,000 learners trained', 'Security is a fast-growing and in-demand field', '90% of learners recommend us'],
        miss: ['Learn practical patrol skills', '20% off today']
      }
    },
    {
      id: 'urgency-pressure',
      title: 'Urgency, scarcity and pressure',
      severity: 'review',
      strictBlock: true,
      source: 'code',
      ref: 'Appendix A, para 21; Terms, cl 13.1(w); Code of Practice, para 3(b)',
      message:
        'Marketing must not annoy people or put undue pressure on them to enrol. Scarcity and countdown wording is not named as a banned phrase, but it points the wrong way, and many providers prohibit it outright (turn on strict mode to treat it as blocking).',
      patterns: [
        /\blimited\s+(?:seats?|slots?|places?|spots?|vacanc(?:y|ies)|time|intake|offer|availability)\b/gi,
        /\b(?:only|just)\s+\d+\s+(?:seats?|slots?|places?|spots?|vacanc\w+)\s+(?:left|remaining|available)\b/gi,
        /\b(?:few|last)\s+(?:seats?|slots?|places?|spots?|chance|call|days?|hours?)\b/gi,
        /\b(?:filling|selling|going)\s+(?:up\s+)?fast\b/gi,
        /\bwhile\s+(?:seats|slots|places|stocks|supplies)\s+last\b/gi,
        /\b(?:almost|nearly)\s+(?:full|sold\s+out)\b/gi,
        /\bhurry\b/gi,
        /\bact\s+(?:now|fast|quickly|today)\b/gi,
        /\b(?:don'?t|do\s+not)\s+(?:miss\s+out|delay|wait|be\s+late)\b/gi,
        /\bbefore\s+it'?s\s+too\s+late\b/gi,
        /\b(?:once[\s-]in[\s-]a[\s-]lifetime|now\s+or\s+never)\b/gi,
        /\b(?:ends?\s+(?:soon|today|tonight|tomorrow)|closing\s+soon|registration\s+closes|offer\s+ends)\b/gi,
        /\burgent(?:ly)?\b/gi,
        /\b(?:fomo|countdown)\b/gi,
        /\b(?:secure|reserve|grab|book)\s+your\s+(?:seat|slot|spot|place)\s+(?:now|today|before)\b/gi
      ],
      examples: {
        hit: ['Limited seats available', 'Hurry, last chance!', 'Only 5 slots left', 'Act now', 'Almost full'],
        miss: ['Check upcoming course dates', 'Contact us to ask about the next intake']
      }
    },
    {
      id: 'audience-fit',
      title: 'Open-to-everyone and no-requirements wording',
      severity: 'review',
      source: 'code',
      ref: 'Code of Practice, para 3(e)',
      message:
        'Marketing should match each course\'s Minimum Entry Requirements and the learner\'s needs (for example language and computer literacy). Avoid wording that suggests anyone can join or that no requirements apply.',
      patterns: [
        /\banyone\s+(?:can|may|could)\s+(?:join|attend|enrol|enroll|take|sign|do|learn|apply)\b/gi,
        /\beveryone\s+(?:can|is\s+welcome|welcome|may)\b/gi,
        /\b(?:open|suitable|ideal|perfect)\s+(?:to|for)\s+(?:all|everyone|anyone|everybody)\b/gi,
        /\bno\s+(?:prior\s+)?(?:experience|qualifications?|background|prerequisites?|entry\s+requirements?|skills?|knowledge|english|language|literacy|computer\s+skills?)\s+(?:is\s+|are\s+)?(?:needed|required|necessary)\b/gi,
        /\bno\s+(?:prior\s+)?(?:experience|qualifications?|prerequisites?|entry\s+requirements?)\b/gi,
        /\b(?:all\s+(?:ages|levels|backgrounds)|any\s+(?:age|level|background))\b/gi
      ],
      examples: {
        hit: ['Anyone can join', 'No prior experience needed', 'Suitable for everyone'],
        miss: ['Entry requirements are on the course page']
      }
    },
    {
      id: 'senior-targeting',
      title: 'Targeting seniors',
      severity: 'review',
      source: 'code',
      ref: 'Code of Practice, paras 3(b) and 3(e)',
      message:
        'Do not seek out seniors for courses that are not relevant to their needs or that they may not meet the entry requirements for. SWDA has received feedback about seniors being pressured into unsuitable courses.',
      patterns: [
        /\b(?:seniors|senior\s+citizens?|elderly|silver\s+generation|retirees?|pioneer\s+generation|merdeka\s+generation)\b/gi
      ],
      examples: {
        hit: ['Special offer for seniors', 'Courses for retirees'],
        miss: ['Senior Security Officer pathway']
      }
    },
    {
      id: 'third-party-promotion',
      title: 'Third-party or influencer promotion',
      severity: 'review',
      source: 'code',
      ref: 'Terms, cl 3.4A; Code of Practice, para 4',
      message:
        'Third-party marketing needs prior SWDA permission unless it fits a permitted scenario in para 4 of the Code (parent company, dedicated marketing arm, in-house brand, approved co-delivery partner, influencer under conditions, paid media advertising, corporate client HR). The list is not exhaustive; if unsure, ask SWDA.',
      patterns: [
        /#(?:ad|sponsored|collab|partner|paidpartnership|ambassador)\b/gi,
        /\b(?:sponsored|paid)\s+(?:post|partnership|collab\w*|content)\b/gi,
        /\b(?:influencers?|brand\s+ambassadors?|affiliates?|resellers?|marketing\s+agenc(?:y|ies)|referral\s+partners?|channel\s+partners?)\b/gi,
        /\bin\s+(?:partnership|collaboration)\s+with\b/gi,
        /\b(?:co[\s-]?deliver\w*|co[\s-]?host\w*)\b/gi
      ],
      examples: {
        hit: ['#sponsored post with our influencer', 'In partnership with a marketing agency'],
        miss: ['Posted by the training provider']
      }
    },
    {
      id: 'singpass-login',
      title: 'SingPass login mentioned',
      severity: 'review',
      source: 'terms',
      ref: 'Appendix A, para 13',
      message:
        'Mentioning SingPass login is fine for tasks such as attendance, but never request credentials. Check the wording cannot be read as asking for them.',
      patterns: [/\bsing\s?pass\b[^.!?\n]{0,30}\blog[\s-]?in\b/gi, /\blog[\s-]?in\b[^.!?\n]{0,30}\bsing\s?pass\b/gi],
      examples: {
        hit: ['Use your SingPass login to record attendance'],
        miss: ['Record attendance on the day']
      }
    },
    {
      id: 'rating-steering',
      title: 'Steering learners towards positive ratings',
      severity: 'review',
      source: 'code',
      ref: 'Code of Practice, para 3(a)',
      message:
        'Trainers and marketers must not steer learners towards positive ratings, by prompting, examples or other means. Ask for honest, independent feedback only.',
      patterns: [
        /\b(?:leave|give|drop|write)\s+(?:us\s+)?(?:an?\s+)?(?:(?:5|five)[\s-]?star|positive|good|glowing|great)\b/gi,
        /\brate\s+us\s+(?:5|five|highly|well)\b/gi
      ],
      examples: {
        hit: ['Leave us a 5-star review', 'Give us a positive rating'],
        miss: ['Share your honest feedback']
      }
    },
    {
      id: 'gift-mention',
      title: 'Gifts',
      severity: 'review',
      source: 'terms',
      ref: 'Appendix A, para 11(c)',
      message:
        'Gifts offered to get people to sign up are not allowed without SWDA permission. Check this is not a sign-up incentive.',
      patterns: [/\bgifts?\b/gi],
      examples: {
        hit: ['A gift for every learner'],
        miss: ['A certificate on completion']
      }
    },

    // ----------------------------------------------------------------- NOTE
    {
      id: 'cta-now',
      title: 'Call to action with "now" or "today"',
      severity: 'note',
      source: 'practice',
      ref: 'Code of Practice, para 3(b)',
      message:
        'A plain call to action is fine. Avoid pairing it with scarcity or deadlines, and avoid repeated or persistent messaging.',
      patterns: [/\b(?:enrol|enroll|register|sign\s+up|book|apply)\s+(?:now|today|immediately)\b/gi],
      examples: {
        hit: ['Enrol now', 'Register today'],
        miss: ['Find out more on the course page']
      }
    },
    {
      id: 'regulator-naming',
      title: 'Regulator naming (SSG)',
      severity: 'note',
      source: 'practice',
      ref: 'Terms for Training Providers (1 July 2026), definitions',
      message:
        'The Terms published on 1 July 2026 name the Skills and Workforce Development Agency (SWDA) as the contracting regulator. Check older wording that says "SSG".',
      patterns: [/\bSSG\b/g],
      examples: {
        hit: ['As required by SSG'],
        miss: ['As required by SWDA']
      }
    }
  ];

  /* Checks the text cannot establish. Shown as a checklist the user ticks. */
  const manualChecks = [
    { id: 'logos', text: 'No SWDA logo and no SkillsFuture logo appears anywhere in the creative.', ref: 'Appendix A, para 1' },
    { id: 'title-ref', text: 'Course title, reference number and duration are exactly as approved by SWDA.', ref: 'Appendix A, paras 5 and 7' },
    { id: 'fees', text: 'Fees are stated before subsidies and SkillsFuture Credit, with the component breakdown, any discount, nett fee and subsidy period if applicable (or a working MySkillsFuture course-page link or QR).', ref: 'Appendix A, paras 5 and 6' },
    { id: 'entry', text: 'The audience described matches the course Minimum Entry Requirements (literacy, numeracy, language, computer literacy where relevant).', ref: 'Code of Practice, para 3(e)' },
    { id: 'testimonial', text: 'Any testimonial is real, shows name, relationship to the provider and year, and contact details are on file.', ref: 'Appendix A, para 16' },
    { id: 'sources', text: 'Every statistic or market claim has a source in the advertisement.', ref: 'Code of Practice, para 3(d)' },
    { id: 'third-party', text: 'Anyone publishing on your behalf is covered by SWDA permission or a permitted scenario.', ref: 'Terms, cl 3.4A; Code of Practice, para 4' },
    { id: 'identity', text: 'Marketing representatives identify themselves and the provider upfront, and give full course titles and reference numbers for funded courses.', ref: 'Code of Practice, para 3(b)' },
    { id: 'vetting', text: 'The material was vetted and the approval is recorded before publication.', ref: 'Code of Practice, para 3(f)' },
    { id: 'current', text: 'You checked the Terms, Circulars and Code on the Training Partners Gateway for anything newer than this tool\'s rule dates.', ref: 'Terms, cl 13.2' }
  ];

  return { meta: meta, rules: rules, manualChecks: manualChecks };
});
