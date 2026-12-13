# Free marketing channels for MultiLLM, checked 13 Dec 2026

Research only. Nothing was posted, submitted, registered or emailed. Every "active" flag below means the page was fetched on 2026-12-13 unless it says otherwise. Where a page blocked the fetch (Cloudflare 403, Reddit "blocked"), the entry says so instead of guessing.

## 0. Read this before submitting anything (prerequisites that change the ranking)

1. **The public URL is stale.** `multillm.link` still serves the old `multillm` Vercel build (no /privacy, no /terms, "no account needed", "Ensembles don't [hallucinate]"). The current build is on `vercel-deployment`. Every directory below will crawl and judge that URL. See `outreach/launch-readiness-2026-12-12.md`. Fix the domain first, then submit. Directories are one-shot: a bad first listing is hard to fix.
2. **BYOK-only conflicts with Show HN's "easy access" wording.** Show HN guidelines (news.ycombinator.com/showhn.html, fetched) say people should be able to try it "without barriers such as signups" and not to post landing pages if users cannot try it. A product that needs the visitor's own provider keys is a borderline fit. Options: a keyless demo with a hard cap, a 60-second screencast on the page, or point Show HN at the repo with a clear README. Decide before posting; `show-hn.md` still assumes a no-signup demo.
3. **Repo hygiene costs 15 minutes and gates several channels.** `imredavid64-glitch/MultiLLM-AI` (checked with `gh api`): 0 stars, no topics, no description, no releases, homepage still `multillm-three.vercel.app` (stale project). Add: topics, a one-line description, the correct homepage, a `v0.1.0` release. Also `calendar.md` and `show-hn.md` link `davidik-lightbloom/MultiLLM-AI`, which **is** the real repo owner (the GitHub About box just hasn't been set yet).
4. **0 stars locks MultiLLM out of star-gated lists** (EthicalML/awesome-production-machine-learning needs 500+).
5. **Do not claim accuracy anywhere.** Link `/test-results` (first evaluation, inconclusive). Say "free software, you pay your providers" (BYOK). No prices.
6. **David must submit himself.** awesome-selfhosted requires a human submitter. SaaSHub discourages agent submissions. Show HN and Product Hunt are personal-account only. Nothing here should be posted by an assistant.

## 1. Top 10: do these first (ranked by fit / effort)

| # | Channel | Why now | Fit | Effort | Gate |
|---|---|---|---|---|---|
| 1 | **GitHub repo hygiene** (topics, description, homepage, v0.1.0 release, social preview) | Costs nothing, helps every other link, and a release unlocks awesome-selfhosted | 8 | 15 min | none |
| 2 | **GitHub Student Developer Pack** | Free tools, Azure credit, domain; apply once with student ID | 8 | 20 min | student proof |
| 3 | **tensorchord/Awesome-LLMOps PR** | 6k stars, five PRs merged 2026-11-16, no star minimum stated | 6 | 20 min | repo hygiene |
| 4 | **Sentry for Open Source** | Free error tracking for an MIT project, helps before any launch traffic | 7 | 15 min | none |
| 5 | **dev.to post** (#showdev) | Rules explicitly allow OSS projects; fits the "publishing an inconclusive eval" story from `launch-copy-draft.md` | 7 | 2 h | URL fixed |
| 6 | **OpenAI Codex open-source fund** | Up to $25k API credits, no company needed, rolling | 6 | 30 min | repo uses OpenAI models |
| 7 | **SaaSHub** | Free, human submission, review by editors; needs a custom domain | 6 | 30 min | multillm.link fixed |
| 8 | **Insidr AI Tools directory** and **aitoolsdirectory.com** | Free submit forms with an "Open source" pricing option | 5 | 15 min each | URL fixed |
| 9 | **BetaList** (free queue) | Open source is explicitly accepted; already-launched products accepted | 5 | 30 min | URL fixed |
| 10 | **Open Agentic Web Challenge** (Devpost, closes 2027-01-11) | Only live, free, open-source-required competition found; forces a short demo video, which also fixes the Show HN barrier | 6 | 1-2 days | open source, video |

Watch list, not in the top 10: Vercel OSS programme (closed now, reopens by cohort), Google student Gemini offer (consumer subscription, redeem by 2026-12-31, low fit), PyCon US CFP (about Dec 19, unconfirmed).

Also strong once the URL is fixed: **Console.dev** (fit 8, one human-sent email), **PyCoder's Weekly** (fit 7, Google Form) and **Budapest ML Meetup** (fit 8, ask organisers for a short slot; next event likely spring 2027). Newsletters are in section 6 and Hungarian channels in section 7.

## 2. Category 1: directories (free submission)

| Name | Submit / rules URL | Cost | Self-promo rule | Fit | Effort | Deadline | Active? |
|---|---|---|---|---|---|---|---|
| **SaaSHub** | https://www.saashub.com/services/submit | Free; paid placement optional | Needs live product, English, competitors listed, **custom domain (no vercel.app)**; no waitlists; "automated or agent submissions discouraged" | 6 | Low | none | Yes (fetched) |
| **BetaList** | https://betalist.com/submit | Free queue; paid boost to skip the line | "Open Source Software is ok"; already-launched products accepted (per fetch; exact wording not quoted) | 5 | Low | none | Yes (200) |
| **Insidr AI Tools** | https://www.insidr.ai/submit-tools/ | Free form (pricing field has "Open source"); "sponsor options" emailed after | "We review every submission, and add the ones we would recommend"; form collects your email and will email you about sponsor options | 5 | Low | none | Yes (fetched) |
| **aitoolsdirectory.com** | https://aitoolsdirectory.com/submit | Free ("does not charge subscription fees") | No hidden pricing, "for end users and consumers", no crypto; organic listings added immediately. Developer-oriented tool is a weak fit | 4 | Low | none | Yes (fetched, 780 tools) |
| **Dang.ai** | https://dang.ai/submit | Free tier needs a **crawlable backlink to dang.ai**, one category, up to 4 weeks review; Basic $49 / Pro are paid | Backlink condition is a mild paywall-by-link | 4 | Low | none | Yes (fetched) |
| **LaunchIgniter** | https://launchigniter.com/ | Free submission advertised; paid "Featured" slots; free tier pushes a DR 76 backlink swap | Not verified how the free tier works. Low audience quality | 3 | Low | none | Yes (200), terms unread |
| **Uneed** | https://www.uneed.best/submit-a-tool | Free launch in a queue; Fast-track and Skip-the-line paid | A free launch needs launch-day upvotes to stay published and keep its do-follow link; encourages exactly the vote-gathering that HN and PH ban | 3 | Medium | none | Yes (fetched) |
| **Fazier** | https://fazier.com/submit | Free tier; Premium is a sponsored ad | Launches daily/weekly; needs thumbnail, name, description, link | 3 | Low | none | Yes (fetched) |
| **OpenAlternative** | https://www.openalternative.co/submit | Not stated on the fetched page (login required to submit); "Advertise" is the paid route | Lists open-source alternatives to commercial software. Only a fit if framed as an alternative to a paid product (for example ChatHub/Poe) | 5 | Low | none | Yes (200, requires sign-in; free vs paid unverified) |
| **Product Hunt** | https://www.producthunt.com (help: https://help.producthunt.com/en/collections/17734341) | Free | No upvote asks, no mass DMs, personal accounts only (company accounts banned), product must be live and usable. Already covered in `product-hunt.md`. **New:** a BYOK tool that "people can't try" without keys is a weak launch; wait for a keyless demo | 5 | Medium | none | Yes (help pages fetched; site itself 403 to curl) |
| **Peerlist Launchpad** | https://peerlist.io/launchpad | Free (per site, not confirmed this session) | Launchpad page did not load (socket hang up) | 4 | Low | weekly cadence, unverified | Site loads; Launchpad unverified |

### Dropped from the directory list
- **There's An AI For That (TAAFT):** the get-featured page says submitting a tool costs **$437** (refund if not accepted). Paid-only. Dropped, even though `launch-copy-draft.md` lists it.
- **Futurepedia, Toolify:** both pages returned a cached stub with no readable submission terms, and `/submit-tool` on Futurepedia returned 404 earlier. Cannot confirm free vs paid. Toolify historically has a paid fast lane. Treat as unverified; do not count on them.
- **AlternativeTo:** the site blocks curl (Cloudflare 403) and `/suggest-app/` returned 404; the About page has no submission details. Could not verify the process or rules. It is a normal, free, user-suggested directory as far as I know from before 2026, so try the "Suggest new app" link in the logged-in UI by hand, and expect them to dislike self-submission by non-users.
- **aitoolhunt.com:** redirects to a spam site (pikashowsapks.pro). Dead.
- **Turbo0:** curl returned 000 on retry, earlier a 200. Unverified.
- **MicroLaunch:** curl 403. Unverified.

## 3. Category 2: developer and indie communities

| Name | Rules URL | Cost | Self-promo rule | New-account warning | Fit | Effort | Active? |
|---|---|---|---|---|---|---|---|
| **Show HN** | https://news.ycombinator.com/showhn.html | Free | Must be something people can run or try; **no sign-up pages, newsletters or reading material**; creator must be present to discuss; no soliciting upvotes or comments from friends | none stated, but a brand-new account posting only a Show HN gets little traction | 7 | Medium | Yes (fetched). Existing plan in `show-hn.md`; see Section 0 item 2 |
| **dev.to #showdev** | https://dev.to/t/showdev | Free | Tag text: "for showing off projects and launching products. Posts should be community-driven, not overly corporate or salesy... Open Source Software is ok as long as we respect the license." | none stated | 7 | Medium (write a real post) | Yes (fetched). **NEW** vs the existing files |
| **Hashnode** | https://hashnode.com | Free blog, unlimited posts | `hashnode.com/guidelines` returned no content rules. Treat as cross-post of the dev.to piece; no promo rule found | none found | 4 | Low if you already wrote the dev.to post | Yes (200) |
| **Lobsters** | https://lobste.rs/about | Free | Invite-only. Self-promotion under a quarter of your stories and comments; new users cannot submit self-promo for their first 70 days; new users cannot use the "show" tag | **Yes, explicit** | 3 | Needs an invite | Yes (fetched). **Not available to David now** |
| **Indie Hackers** | https://www.indiehackers.com | Free | Rules page returned 403 to every tool. Existing draft is in `indie-hackers.md` | unverified | 6 | Low | Site live; rules unverified |
| **Reddit** (r/SideProject, r/LLMDevs, r/ClaudeAI, r/OpenAI, r/LocalLLaMA, r/ArtificialIntelligence, r/opensource) | `https://www.reddit.com/r/<sub>/about/rules` | Free | **Could not verify any sub's rules**: www.reddit.com is blocked in WebFetch and returns "blocked by network security" to curl; old.reddit and the JSON endpoints are blocked too; WebSearch returned nothing. `reddit.md` already says the rules were not verified, and that is still true | Most subs require account age and karma for posts; unverified | 6 | Low | Unverified |

Discords (MLOps Community, LangChain, Latent Space, Hugging Face, Ollama): invite links and channel rules were not fetched. I am not listing them as verified channels. Every large AI Discord I know of has a "showcase" channel but also a no-unsolicited-promotion rule; read the channel pins after joining and do not DM members.

## 4. Category 3: GitHub discoverability

### On your own repo (free, do first)
Checked with `gh api repos/imredavid64-glitch/MultiLLM-AI`: created 2026-08-03, last push 2026-12-06, MIT, 0 stars, **no topics, no description, no releases**, homepage points at the stale `multillm-three.vercel.app`.

1. Topics: `llm`, `multi-llm`, `llm-comparison`, `llm-evaluation`, `byok`, `fact-checking`, `llm-ensemble`, `nextjs` (GitHub allows up to 20).
2. One-line description in the repo settings, and the real public URL as the homepage.
3. Tag `v0.1.0` and publish a release. It also satisfies the "released more than 4 months ago" idea for later (the repo itself is older than 4 months, but a release must exist and be old enough).
4. Social preview image (1280x640), a screenshot or GIF of the disagreement view near the top of the README, a "Limits" section and a link to `/test-results`.
5. Add `CONTRIBUTING.md` and a few `good first issue` labels. Not marketing, but an empty issue tracker reads as abandoned.

### Awesome-lists (checked by recent merged PRs plus CONTRIBUTING)

| List | Stars | Activity | Rule that matters | Fit | Effort | Verdict |
|---|---|---|---|---|---|---|
| **tensorchord/Awesome-LLMOps** https://github.com/tensorchord/Awesome-LLMOps | 5,991 | 5 PRs merged 2026-11-16 | One PR per suggestion, alphabetical within the category, mark archived repos. No star minimum | 6 | Low | **Do it** (after repo hygiene). Section candidates: Observability or LLMOps |
| **cuihuan/awesome-ai-gateway** https://github.com/cuihuan/awesome-ai-gateway | 171 | Merges 2026-11-30 to 12-03 | Must be a gateway, proxy or router on the LLM request path; chat UIs and SDK wrappers out of scope; **both README.md and README.zh-CN.md** must be edited; factual neutral description, no marketing superlatives | 4 | Low-medium | Borderline. Only if MultiLLM's OpenAI-compatible `/v1` is a real routing path; otherwise skip |
| **ai-gateways/awesome-ai-gateways** | 52 | Many "Add X" merges 2026-12-03 | Gateway list | 3 | Low | Skip |
| **InftyAI/Awesome-LLMOps** | 276 | Merged 2026-12-10 | Bot-assisted additions | 3 | Low | Optional, low reach |
| **awesome-selfhosted** (data repo: awesome-selfhosted/awesome-selfhosted-data) | 345k | Active | First release more than 4 months old, actively maintained, working install instructions, one item per PR, **the submission must be done by a human, not a machine or LLM**; entry is a YAML file | 5 | Medium | Later: needs a tagged release first and a clean self-host guide. David writes and submits the entry himself |
| **EthicalML/awesome-production-machine-learning** | 21k | Merge 2026-12-04 | **Minimum 500 GitHub stars** (PR template says 1,000), maintained in the last 12 months | 5 | Low | **Not eligible** (0 stars) |
| **Shubhamsaboo/awesome-llm-apps** | 147k | Daily merges | Not a link list. Wants a self-contained example app with README, `.env.example`, offline tests, `pyproject.toml` and `uv` | 3 | High | Skip |

### Dropped
- **steven2358/awesome-generative-ai:** as of 2026-11-20 PRs are restricted to collaborators because of automated PRs; CONTRIBUTING also says no emailing. Closed to David.
- **mahseema/awesome-ai-tools:** last merged PR August 2025, 2,061 open issues. Stale.
- **Hannibal046/Awesome-LLM:** last push July 2025. Stale.
- **EdinburghNLP/awesome-hallucination-detection:** papers only.
- **onejune2018/Awesome-LLM-Eval** (663 stars, pushed 2025-11): not checked. Could fit the Check mode; verify the CONTRIBUTING before spending time.

## 5. Category 6: student and startup programmes, credits, hackathons

(Researched by a parallel agent with WebFetch and curl; WebSearch returned nothing. "Page fetched" means a page confirmed the terms; marked items need a click-through.)

| Programme | Apply / rules URL | Cost | Eligibility, what you get | Deadline | Active? | Fit | Effort |
|---|---|---|---|---|---|---|---|
| **GitHub Student Developer Pack** | https://education.github.com/pack (apply: https://github.com/settings/education/benefits) | Free | Verified student (13+). GitHub Pro, Copilot, Azure $100, MongoDB Atlas $50, domains (Namecheap/Name.com), JetBrains, more | Rolling | Yes (fetched) | 8 | Low |
| **Sentry for Open Source** | https://sentry.io/for/open-source/ | Free | Permissive-licence OSS (MIT qualifies): 5M errors, logs, no expiry | Rolling | Yes (fetched) | 7 | Low |
| **OpenAI Codex open source fund** | https://openai.com/form/codex-open-source-fund/ | Free | OSS maintainer using Codex or OpenAI models; up to $25,000 API credits, no company needed | Ongoing review | Yes (fetched twice) | 6 | Low-medium |
| **Azure for Students** | https://azure.microsoft.com/en-us/free/students/ | Free, no card | Full-time student: $100 credit for 12 months, renewable while enrolled | Rolling | Yes (fetched) | 5 | Low |
| **Open Agentic Web Challenge** (Cognizant, MIT NANDA, Mozilla Otari, AWS) | https://cognizant-agenticweb.devpost.com/ | Free | $10,000 prize pool. Everything built must be open source; YouTube video and Mozilla Otari account required | **2027-01-11, 08:00 PST** | Yes (page and Devpost API) | 6 | High |
| **Claude for Open Source** | https://claude.com/contact-sales/claude-for-oss (terms: https://www.anthropic.com/claude-for-oss-terms) | Free | 2-year-old GitHub account and recent OSS activity; tiers by dependent repos and merged PRs; page says "apply anyway" if you don't fit. 6 months of Claude subscription (not API credits) | Rolling until 10,000 slots filled | Yes | 4 | Low |
| **Google AI student offer** | https://gemini.google/students/?hl=hu | Free 1 year, then 1,890 Ft/month unless cancelled | Consumer Gemini subscription, not API credits | **Redeem by 2026-12-31** | Yes (curl) | 3 for marketing | Very low |
| **Vercel Open Source Program** | https://vercel.com/open-source-program | Free | $3,600 platform credits over 3 years; needs visible growth and a Code of Conduct | **Closed now** (latest cohort Spring 2026); check back | Closed (curl of raw HTML) | 7 | Low once open |
| **MACHINE AGE** | https://machineage.devpost.com/ | Free | $10,000+ prizes; window Jan 1 to Mar 31, 2027 | Opens soon | "Submissions open soon" | 5 | Medium |
| **Dark Factory Hackathon** (starfieldlabs.ai) | https://starfieldlabs.ai/ai-hackathons/dark-factory-hackathon | Free | Teams 1-6, online, $3,500 | Dec 14-21, 2026 | Starts tomorrow | 3 | Medium |
| **PyCon US 2027 CFP** | https://us.pycon.org/2027/ | Free to submit | Talk slot, Long Beach, May 12-18, 2027; travel cost not covered | ~2026-12-19 | **Medium confidence**, one fetch said open | 4 | Medium |
| **EIT Jumpstarter 2027** | https://eitjumpstarter.eu/ | Free | Early-stage innovators incl. Hungary, EUR 2,500 / 5,000 / 10,000 prizes, 7-month programme | "early 2027", dates not published | Not yet open | 6 | High |
| **GSoC 2027 as contributor** | https://developers.google.com/open-source/gsoc/timeline | Free | Paid mentoring on another org's project; contributor window about March 15-30, 2027 | March 2027 | Not yet open | 3 | High |

### Dropped (need a company, funding, a referral, or are closed)
- Google for Startups Cloud, Cloudflare for Startups, AWS Activate Founders, OpenAI for Startups (partner VC referral), Together AI accelerator, Seedcamp: need a company or funding.
- Anthropic startup programme: current cohort full, applications closed (https://claude.com/programs/startups). Fit 3 anyway.
- Claude Campus: fall window closed, next window unknown.
- FOSDEM 2027: main track and devroom CFPs closed (main track 16 Nov).
- Design Terminal: now redirects to civitta.com/hu, a consultancy. Not a community event channel any more.
- Netlify OSS, HF Community GPU grants, Cohere Catalyst, Erasmus for Young Entrepreneurs, AWS Educate, GitHub Secure Open Source Fund: low fit (wrong host, needs GPU, academic-only, or a security-critical project).

### Could not verify
Microsoft for Startups Founders Hub (company required or not), Mistral student/startup programme, Groq/Fireworks/OpenRouter/xAI/Perplexity programmes, Cloudflare Alexandria (403), EuroPython 2027 and Craft Conference Budapest (June 3-4, 2027) CFP status, Hungarian university and EU contests (BME, Corvinus, ELTE, Hiventures), local hackathons Dec-Mar (none found in Hungary; AI Tinkerers Budapest and GDG Budapest show no upcoming events).

## 6. Category 4: newsletters that take submissions (free)

All fetched on 2026-12-13 by a parallel agent. WebSearch returned nothing, so everything here comes from direct page fetches.

| Name | Submission URL | Cost | Rule (one line) | Fit | Effort | Active? |
|---|---|---|---|---|---|---|
| **Console.dev** | https://console.dev/selection-criteria (section "Submit a tool": email hello@console.dev) | Free (no fee stated) | Developer tools; criteria ask whether an individual developer can try it alone via self-service signup, so a BYOK tool needs a clear "how to try it" | 8 | Low (one email, David sends it himself) | Yes, latest issue 2026-12-10 |
| **PyCoder's Weekly** | https://pycoders.com/submissions (Google Form linked from that page) | Free | Projects, conferences and articles; "inclusion is not guaranteed" | 7 | Low (form) | Yes, issue #764 dated 2026-12-08 |
| **Changelog News** | https://changelog.com/news/submit | Free, needs sign-in | URL, title and "interesting aspects" required; no tutorials, no commercial products, no reader-hostile sites. MIT repo with an honest "inconclusive eval" angle is the better fit than the hosted app | 6 | Low | Page live; 2026 issue date not extracted |
| **The Rundown AI** | support@therundown.ai (no tool-submission form found; /advertise-with-us is paid) | Email tip free | No stated rule for tips | 5 | Low, uncertain | Yes (Dec 11, 2026 entries) |

Note: Console.dev and The Rundown are email submissions. The brief says non-email channels; they are listed because the only route is a single human-sent tip, not a mass campaign. Deprioritise if you want strictly form-based channels (PyCoder's, Changelog).

### Dropped
- **TLDR:** advertise.tldr.tech is paid only.
- **Hacker Newsletter:** hand-curated from HN, no submission route (the way in is a Show HN that does well). Its /faq is 404.
- **Ben's Bites, opensourcenewsletter.com:** unreachable.
- **Product Hunt and Indie Hackers newsletters:** Cloudflare 403, not verifiable.

### Could not verify
JavaScript Weekly (active, issue 2026-12-08, but no submission route found), Python Weekly (issue 774 on 2026-12-10, no submission info), Latent Space, Import AI, The Sequence, Last Week in AI, Data Elixir, DevOps Weekly, AI Tidbits, The Batch (all load, no submission rule found), Hackernoon (WebFetch got only an error page).

## 7. Category 5: Hungarian channels

| Name | URL / exact route | Cost | Rules | Fit | Effort | Active? |
|---|---|---|---|---|---|---|
| **Budapest ML Meetup** | https://www.meetup.com/budapest-ml-meetup/ (message the organisers through Meetup) | Likely free, no fee shown | 1,357 members; no speaker or lightning-talk rules visible. Past events 21 Apr, 9 Jun and 1 Dec 2026; none upcoming, so the next one is probably spring 2027 | 8 | Medium (ask for a short slot) | Yes (fetched) |
| **HWSW Daráló link suggestion** | https://www.hwsw.hu/link-bekuldes (form: Link, Név, E-mail; no login mentioned) | Free | Link-collection suggestion, not a press release; the linked comment rules were not read. Submit only after the URL is fixed and the page is Hungarian-friendly or clearly bilingual | 6 | Low | Yes (articles dated 2026-12-09 to 12-11) |
| **Startup Campus** | https://www.startupcampus.hu/ (hello@startupcampus.hu) | Unknown | Incubator with paid programmes; event and application rules not visible | 3 | Medium | Loads; 2026 events unconfirmed |
| **Bitport** | https://bitport.hu/impresszum-2020 | Unknown | Press releases only, address not extracted | 3 | Low | Loads, article dates not checked |

Hungarian entries are thin. Everything below was checked and either dead or unverifiable.

### Dropped (Hungarian)
budapest.ai (parked, for sale), magyarai.hu (domain for sale), python.hu (newest content 2015), aihungary.hu (an educational demo, not a community), tech.hu (latest 2023), meetup.com/budapest-python (does not exist at the guessed slug), startupsafari.com (no Budapest events), telex.hu/tech and forbes.hu/tech (404), hwsw.hu/kapcsolat (404), Design Terminal (now redirects to a consultancy). HWSW's own events page (rendezveny.hwsw.hu) lists only HWSW-run events, no speaker call found.

### Could not verify (Hungarian)
- prog.hu has news, a forum (Társalgó) and articles, but no visible tip or project-submission route; /kapcsolat was not retrievable. HWSW, Qubit, Mobilarena, digitalhungary.hu, hiventures.hu and startupbudapest.hu load, but no tip, contact or event route was extracted.
- Facebook groups: nothing usable came back, so I am not naming any group. Search Facebook by hand for Hungarian dev, AI and startup groups, read each group's rules, and post only where it is allowed.
- r/programmingHungary and r/hungary: Reddit blocks every route, so existence and rules are unchecked.
- Hungarian Discord and Slack communities, other Budapest meetups (Python, data science), podcasts, Magyar Startup Szövetség, Kiscell, Silicon Hungary: unreachable or no source.
- Not verified: pycon.hu, huspy.org, startupszovetseg.hu, siliconhungary.hu, startupok.hu, devdolgok.hu, index.hu/tech, startupmagazin.hu (no response).

## 8. What is NEW compared with the existing marketing files

- `calendar.md`, `show-hn.md` and `reddit.md` cover Show HN, PH, IH and Reddit only. Nothing there covers: dev.to #showdev, SaaSHub, BetaList, Insidr, aitoolsdirectory, OpenAlternative, awesome-lists, newsletters, the Hungarian routes, or student and OSS programmes. Those are the new items.
- **Changed since those files were written:**
  - TAAFT is paid ($437). `launch-copy-draft.md` lists it as a free directory; it is not.
  - steven2358/awesome-generative-ai now rejects outside PRs.
  - Show HN guidance on "no sign-up barriers" now matters because production is BYOK-only; `show-hn.md` assumes a no-signup demo.
  - Design Terminal is gone as an event channel.
- **Still true:** `reddit.md` correctly says sub rules were not verified. They still are not, because Reddit blocks all automated fetches. David must read each sub's rules page in a browser before posting.

## 9. Suggested order (calendar-free, gated)

1. Now, no gate: repo hygiene, GitHub Student Pack, Sentry OSS, Azure for Students, Google student offer (by Dec 31), OpenAI Codex fund.
2. After multillm.link serves the `vercel-deployment` build: SaaSHub, BetaList, Insidr, aitoolsdirectory, Awesome-LLMOps PR, dev.to post.
3. After a keyless demo or screencast exists: Show HN, Product Hunt, PyCoder's Weekly, Console.dev, Changelog News.
4. Early 2027: Budapest ML Meetup slot request, Vercel OSS cohort, EIT Jumpstarter, GSoC contributor window (March).
5. By Jan 11: Open Agentic Web Challenge, only if David wants to spend one to two days on a video and polish.
