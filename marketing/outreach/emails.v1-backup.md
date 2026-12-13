# Personalized pitch emails (DRAFTS; nothing has been sent)

Read `segments.md` first: it says who fits, who is held for legal reasons, and what to confirm with a Hungarian lawyer.

## Before you send any of these

1. Fill every `[BRACKET]`: `David I.K.`, `Budapest, Hungary`, `https://multillm.link` (use the one final public URL), `https://multillm.link/privacy`, `30 days`, `Free 14-day pilot for your team; after that Pro is €5/mo per seat. In exchange, I only ask for honest feedback on what's broken.`. Grep for `[` before sending. The pilot terms are the playbook's open placeholders (length, what they get, price after, what you ask in return). I did not invent any.
2. Open each cited URL and confirm the fact is still there. The facts were read by research passes through a page summariser.
3. One message per target, to the role address shown, from your own address. No follow-up chains; at most the single add-something-new follow-up from `agency-playbook.md` (message C).
4. The footer in each email is not decoration: it carries sender identity, the source of the address, the legal basis and the objection right (GDPR Arts. 14 and 21) plus a postal address. Do not trim it. Have the Hungarian lawyer approve the wording.
5. Hungarian drafts use "ti" for agencies and trainers, "Önök" for institutions. Have a native reader skim them; style is a judgement call.
6. Every email states the limits (slower, can be wrong, prompts go to third-party providers, not for confidential material). That is deliberate and matches the claims in `marketing/README.md`. Do not add accuracy, hallucination, time or money claims.

Footers (paste under each email; they are already included below):

- **HU:** Feladó: David David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (URL fent). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 days őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.
- **EN:** Sender: David David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (URL above). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

# Wave 1 (best fit; send first)

## 1. Lakmusz: fact-checker, Hungarian
**To:** szerk@lakmusz.hu (published on lakmusz.hu) **Priority:** 1 **Ask:** their critique, not a sale
**Hook:** their methodology page says corrections and updates are marked transparently, which is the opposite of an unverifiable tool, so the email asks how they decide when to trust a tool, and says up front there is no accuracy evidence. No AI policy was found on their site; the email asks rather than assumes.
**Watch-outs:** accuracy is their reputation; they work with AFP/EU projects and may have set tooling. Do not mention political topics as a use case.

**Tárgy:** Egy kérdés a tényellenőrzési módszertanotokról: egy általam épített, hibázó eszközről

Tisztelt Szerkesztőség!

David vagyok, budapesti fejlesztő. A módszertani oldalatokon azt olvastam, hogy az utólagos javításokat és frissítéseket átláthatóan jelzitek. Pontosan ezért írok nektek, nem ügyfélként keresek.

Építettem egy eszközt (MultiLLM), ami egy kérdést vagy egy szöveget több AI-modellnek küld el egyszerre, és megmutatja mindegyik válaszát a közös, összefésült válasz mellett, hogy az eltérések látszanak. Van egy „Check" módja is: beillesztett szöveget állításokra bont, és több modell egymástól függetlenül ellenőrzi mindegyiket; ha forrásokat is megadsz, egy állítás csak akkor számít alátámasztottnak, ha egy modell idézni tudja a forrásból.

Őszintén: lassabb egyetlen modellnél (10–30 másodperc), tévedhet, akár az összes modell egyszerre, és még nincs bizonyítékom arra, hogy pontosabb. Az első kiértékelésem eredménytelen volt, mert túl kevés szolgáltató válaszolt. A kérdések továbbmennek külső modellszolgáltatókhoz, a maszkolás csak mintaillesztés, tehát bizalmas anyagra nem való.

Két kérdésem lenne: milyen szempontok alapján döntitek el, hogy egy ilyen eszközt egyáltalán kipróbáltok-e egy ellenőrzési lépésnél? És ha kipróbálnátok egy nyilvános forrású állításon, mit néznétek meg rajta először? Egy-két mondat is sokat segít. A próbához https://multillm.link elég, fiók nélkül is működik.

Köszönöm, ha időt szántok rá.
David David I.K.

Feladó: David David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (lakmusz.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 days őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

*Check before sending:* "fiók nélkül is működik" is true only if the anonymous path works on the production URL (see `marketing/README.md` checklist). Remove the sentence if not.

---

## 2. PROGmasters: bootcamp, Hungarian
**To:** info@progmasters.hu (published on progmasters.hu) **Priority:** 2 **Ask:** free classroom use + feedback
**Hook:** their 6-month "Üzleti AI-szakértő képzés" (starts 8 Feb 2027) lists "Téves válaszok felismerése, megbízhatóság és minőségellenőrzés" in its curriculum; lead mentor Filep Szabolcs is published (also teaches the AI Navigator Workshop). They teach ChatGPT, Gemini, Claude, Copilot, NotebookLM already, so MultiLLM is positioned as a demo of model disagreement, not a replacement.
**Sources:** progmasters.hu/kepzeseink/uzleti-ai-szakerto-kepzes ; progmasters.hu/esemenyek/ai-workshop

**Tárgy:** „Téves válaszok felismerése": egy szemléltető eszköz az AI-szakértő képzésetekhez

Kedves ProgMasters-csapat, kedves Szabolcs!

David vagyok, budapesti fejlesztő. Az Üzleti AI-szakértő képzésetek tematikájában láttam a „téves válaszok felismerése, megbízhatóság és minőségellenőrzés" modult, és ehhez van egy szemléltető eszközöm.

A MultiLLM ugyanazt a kérdést egyszerre elküldi több AI-modellnek (alapból négynek), és mindegyik válaszát megmutatja egymás mellett, egy összefésült válasszal együtt. Óra közben így látható, hogy a modellek hol térnek el egymástól, vagyis hol érdemes ellenőrizni. Nem helyettesíti azt, amit már tanítotok (ChatGPT, Gemini, Claude stb.); egy plusz példa arra, miért kell mindent ellenőrizni.

Fontos korlátok: lassabb egyetlen modellnél (10–30 másodperc), tévedhet, akár az összes modell egyszerre, és nincs bizonyítékom arra, hogy pontosabb választ ad. A kérdések külső modellszolgáltatókhoz kerülnek, ezért tanulók ne írjanak bele személyes vagy bizalmas adatot.

Ajánlat: [PILOT-TERMS: pl. ingyenes osztálytermi hozzáférés a februári kurzus idejére]. Cserébe két dolgot kérnék: őszinte visszajelzést arról, mi nem működik, és semmi mást. Nem kell megnevezni minket sehol. Ha érdekel, 20 percben megmutatom egy saját óra-példátokon: https://multillm.link.

Köszönöm,
David David I.K.

Feladó: David David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (progmasters.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 days őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

*Check before sending:* confirm the course dates and the module wording are still on the page. The classroom offer is yours to define; the "do not name us" line is a suggested low-pressure default, delete it if you want a reference.

---

## 3. Vantgard Digital: SEO/AI-visibility agency, Hungarian
**To:** hello@vantgarddigital.hu (published on homepage; form at /kapcsolat/) **Priority:** 3
**Hook:** their post of 3 Aug 2026 "Az AI-forgalom már itt van a magyar piacon, csak még szinte senki nem készül rá" and their "AI Visibility Audit"/0-100 score for ChatGPT, Perplexity, Gemini, Copilot. Angle: they measure how different models answer about a brand, so seeing several models side by side is already their daily work. No team names are published, so the email is addressed to the team.
**Source:** vantgarddigital.hu/l/az-ai-forgalom-mar-itt-van-a-magyar-piacon-csak-meg-szinte-senki-nem-keszul-ra/
**Watch-out:** the research says the fit is indirect (AI search visibility, not AI writing). Be honest that this is exploratory. They also do copywriting, so the second angle is Check mode on drafts.

**Tárgy:** Hogyan válaszolnak a modellek egymástól eltérően: egy eszköz az AI-láthatósági auditotokhoz?

Sziasztok!

David vagyok, budapesti fejlesztő. Elolvastam az augusztusi cikketeket az AI-forgalomról a magyar piacon, és az AI Visibility Audit-ot, amiben ChatGPT-t, Perplexity-t, Geminit és Copilotot is vizsgáltok.

Építettem egy eszközt (MultiLLM), ami ugyanazt a kérdést egyszerre több modellnek küldi el, és mindegyik válaszát egymás mellett mutatja, egy összefésült válasszal. Azt gondoltam, hasznos lehet nektek ott, ahol azt nézitek, hogy ugyanarra a kérdésre a különböző modellek mást mondanak-e egy márkáról. A „Check" módja pedig egy beillesztett szöveget (pl. egy cikkvázlatot) állításokra bont, és több modell egymástól függetlenül ellenőrzi mindegyiket, mielőtt az ügyfélhez kerül.

Nem akarok túlígérni: lassabb egyetlen modellnél (10–30 mp), tévedhet, akár az összes modell egyszerre, és még nincs bizonyítékom, hogy pontosabb. A kérdések külső modellszolgáltatókhoz mennek, ezért ügyfél-bizalmas anyagot ne tegyetek bele.

Kipróbálnátok Free 14-day pilot for your team; after that Pro is €5/mo per seat. In exchange, I only ask for honest feedback on what's broken. egy valós, nem bizalmas ügyfélmunkán, és megmondanátok, hol hasznos és hol nem? 20 percben megmutatom egy saját példátokon: https://multillm.link.

Köszönöm,
David David I.K.

Feladó: David David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (vantgarddigital.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 days őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

## 4. Republikon Intézet: think tank, Hungarian
**To:** republikon@republikon.hu (homepage) **Priority:** 4
**Hook:** recurring analysis series, e.g. "Republikon Közmédiafigyelő – November" (12 Nov 2026), which compares a week of broadcasts against the prior year, and "Lesz tető a fejünk felett?" (19 Nov 2026). Published staff: Virág Andrea (Strategic Director), Hajba Máté (Lead Analyst). No AI policy published, none found.
**Sources:** republikon.hu/elemzesek,-kutatasok/261111_koezmediafigyelo_november.aspx ; .../261119_teto.aspx
**Watch-out:** a foundation, funding unverified. Frame it as feedback from analysts, not a sale. I did not find any AI mention on their site, so the email says so honestly rather than guessing how they use AI.

**Tárgy:** Egy kérés elemzőitektől: kipróbálnátok egy hibázó eszközt nyilvános forrásokon?

Tisztelt Republikon Intézet!

David vagyok, budapesti fejlesztő. A novemberi Közmédiafigyelőtöket olvastam, amely egy konkrét hét adásait veti össze az előző évvel; az ilyen munkában egy rossz állítás sokba kerül.

Építettem egy eszközt (MultiLLM), ami ugyanazt a kérdést vagy szöveget több AI-modellnek küldi el, és mindegyik válaszát megmutatja egy összefésült válasz mellett, így látszik, hol térnek el. Egy „Check" módja is van: egy szövegvázlatot állításokra bont, és több modell egymástól függetlenül ellenőrzi őket; ha megadod a forrást, csak az számít alátámasztottnak, amit egy modell idézni tud belőle.

Nem tudom, használtok-e AI-t az elemzéseitekhez, ezért nem is feltételezem. Ha igen, vagy ha tervezitek, az érdekelne, hogyan ellenőrzitek a kimenetét. Korlátok: lassabb egy modellnél (10–30 mp), tévedhet, nincs bizonyítékom a pontosságára, és a kérdések külső szolgáltatókhoz mennek, ezért csak nyilvános forrású, nem bizalmas anyagra való.

Szívesen kérném egy analitikusotok véleményét 20 percben, egy saját, nyilvános példán: https://multillm.link. Free 14-day pilot for your team; after that Pro is €5/mo per seat. In exchange, I only ask for honest feedback on what's broken.

Köszönöm,
David David I.K.

Feladó: David David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (republikon.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 days őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

*Check before sending:* the email says you read the November Közmédiafigyelő. Only send it if you actually opened the post; the description of it comes from a research pass's summary.

---

## 5. Political Capital: research institute, English
**To:** info@politicalcapital.hu (published on /about) **Priority:** 5
**Hook:** analysis "North Macedonia's Foreign Policy under VMRO-DPMNE: The Limits of Multi-Vectoralism" (25 Nov 2026); the institute lists "Data Mining", "Political Analysis", "Sectoral Analysis", "Risk Forecasting"; Executive Director Dr. Péter Krekó is published. Their disinformation work means they will distrust unverified output, so lead with the limits.
**Source:** politicalcapital.hu/news.php?article_read=1&article_id=3743
**Watch-out:** funding is "organisations with diverse worldviews"; keep it apolitical.

**Subject:** A fallible tool for checking AI-assisted desk research (feedback wanted)

Dear Political Capital team,

I'm David, a developer in Budapest. I read your November analysis of North Macedonia's foreign policy under VMRO-DPMNE, and your research and risk-forecasting work is the kind where a single wrong claim from an AI tool could cost you credibility, which is why I'm writing.

I built MultiLLM. It sends one question to several AI models at once and shows each model's answer next to one merged answer, so you can see where they disagree. Its "Check" mode splits a draft into claims and has several models check each independently; if you paste the sources, a claim only counts as supported when a model can quote it back from them.

I should be plain about the limits. It is slower than a single model (10–30 seconds), it can be wrong, including all the models at once, and I have no evidence yet that it is more accurate: my first evaluation was inconclusive because too few providers answered. Questions are forwarded to third-party model providers and masking is pattern-based, so it is only for public-source, non-confidential work.

Would one of your analysts spend 20 minutes with it on a public-source example of your choice and tell me what's wrong with it? https://multillm.link. Free 14-day pilot for your team; after that Pro is €5/mo per seat. In exchange, I only ask for honest feedback on what's broken.

Thank you for considering it.
David David I.K.

Sender: David David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (politicalcapital.hu/about). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

# Wave 2

## 6. Contented: "AI marketing" agency, Hungarian
**To:** hello@contented.hu (now published on /kapcsolat; the old CSV said none) **Priority:** 6
**Hook:** they position as an "AI marketing ügynökség" and blog about AI-content labelling and authenticity ("Instagram AI-címke: december 2-től bünteti a jelöletlen AI-t"; "AI-tartalom, ami nem néz ki AI-nak…"). Only "Marci, founder" is named on the homepage.
**Source:** contented.hu/blog/instagram-ai-cimke-jeloletlen-ai-tartalom ; contented.hu/blog/hiteles-ai-tartalom-2027
**Watch-out:** AI is what they sell, so they may build their own tooling; the email asks for a second opinion on their output, not to replace it.

**Tárgy:** Egy második vélemény az AI-tartalmatok ellenőrzéséhez?

Szia Marci! (és Contented-csapat)

David vagyok, budapesti fejlesztő. Olvastam a bejegyzéseiteket az AI-tartalom jelöléséről és arról, hogyan lehet hitelesnek látszó AI-tartalmat csinálni; a hitelesség és az ellenőrzés az, amiről én is dolgozom.

A MultiLLM ugyanazt a kérdést vagy szöveget egyszerre több AI-modellnek küldi el, mindegyik válaszát megmutatja egy összefésült válasz mellett, és a „Check" módja állításokra bontja a vázlatot, amit több modell egymástól függetlenül ellenőriz. Úgy gondoltam rá, mint egy független második vélemény az AI-val készült szövegekre, mielőtt kimennek az ügyfélhez, nem mint a ti munkafolyamatotok helyettesítője.

Korlátok: lassabb egy modellnél (10–30 mp), tévedhet, akár mind egyszerre, nincs bizonyítékom a pontosságára, és a kérdések külső szolgáltatókhoz mennek, ezért ügyfél-bizalmas anyagot ne tegyetek bele.

Kipróbálnátok egy saját, nem bizalmas szövegeteken? Free 14-day pilot for your team; after that Pro is €5/mo per seat. In exchange, I only ask for honest feedback on what's broken. 20 perc, és megmondjátok, hol használható: https://multillm.link.

Köszönöm,
David David I.K.

Feladó: David David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (contented.hu/kapcsolat). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 days őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

*Fix before sending:* the founder is published only as "Marci" (no surname). Drop "(és Contented-csapat)" if you want to address one person.

---

## 7. Exaline: online marketing agency, Hungarian
**To:** hello@exaline.hu (homepage) **Priority:** 7
**Hook:** their post of 28 Aug 2026 on ChatGPT ads arriving in Hungary, and their site's claim of "saját fejlesztésű AI megoldások". About 14 staff, owners Kozma Máté and Sashegyi Adrián; content managers are listed. 
**Source:** exaline.hu/elindultak-a-chatgpt-hirdetesek-magyarorszagon-mit-jelent-ez-ha-vallalkozasod-van/
**Watch-out:** "own AI solutions" means overlap; the email is a second-opinion angle. Because the team is large, ask for the content team's view instead of pitching the owners.

**Tárgy:** Független második vélemény az AI-val készült ügyfélanyagokra

Sziasztok!

David vagyok, budapesti fejlesztő. Olvastam az augusztusi cikketeket a ChatGPT-hirdetések magyarországi indulásáról, és azt, hogy saját fejlesztésű AI-megoldásokkal is dolgoztok.

A MultiLLM ugyanazt a kérdést egyszerre több AI-modellnek küldi el, és mindegyik válaszát megmutatja egy összefésült válasz mellett, így látszik, hol térnek el egymástól. A „Check" módja egy vázlatot állításokra bont, és több modell egymástól függetlenül ellenőrzi őket. Nem a ti saját megoldásotokat akarja kiváltani: egy független másodlagos nézet lehet arra, amit a saját eszközötök kiad, mielőtt az ügyfélhez megy.

Korlátok: lassabb egy modellnél (10–30 mp), tévedhet, nincs bizonyítékom a pontosságára, és a kérdések külső szolgáltatókhoz mennek, ezért bizalmas ügyfélanyagot ne használjatok vele.

Szívesen megmutatnám 20 percben a tartalomgyártó csapatotoknak egy nem bizalmas feladaton: https://multillm.link. Free 14-day pilot for your team; after that Pro is €5/mo per seat. In exchange, I only ask for honest feedback on what's broken.

Köszönöm,
David David I.K.

Feladó: David David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (exaline.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 days őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

## 8. MeOn Agency: social/content agency, Hungarian
**To:** info@meonagency.com (homepage and /kapcsolat) **Priority:** 8
**Hook:** two Oct 2026 blog posts: "AI Act 2026 magyar KKV-knak: mi lépett hatályba, és mi tolódott későbbre?" (20 Oct) and "Kell jelölni az AI-val készült reklámot?…" (13 Oct), at /blog/ai-act-2026-marketingeseknek-hataridok and /blog/ai-reklam-jeloles-google-ai-act-kkv. Clients include a financial adviser and a building-materials dealer. No people published.
**Watch-out:** the research found no AI mention on their homepage and the blog index fetch looked inconsistent. **Open both posts yourself and confirm they exist and say what the titles say before sending.** The old CSV's "AI-assisted automation" claim is unconfirmed and is not used.

**Tárgy:** A „kell-e jelölni az AI-t" kérdés mellé: hogyan ellenőrzitek az AI-szöveget?

Sziasztok!

David vagyok, budapesti fejlesztő. Az októberi cikkeitekben az AI Act határidőiről és az AI-val készült reklám jelöléséről írtatok; ha az ügyfeleknek ilyen kérdésekre kell válaszolni, valószínű az is kérdés, hogyan ellenőrzitek, amit AI-val készítetek.

Ehhez építettem egy eszközt (MultiLLM): ugyanazt a kérdést vagy szöveget egyszerre több AI-modellnek küldi el, mindegyik válaszát megmutatja egy összefésült válasz mellett, a „Check" módja pedig egy vázlatot állításokra bont, és több modell egymástól függetlenül ellenőrzi őket. Segít látni, hol érdemes utánanézni; nem döntéshozó.

Korlátok: lassabb egy modellnél (10–30 mp), tévedhet, nincs bizonyítékom, hogy pontosabb, és a kérdések külső szolgáltatókhoz mennek, ezért bizalmas ügyfélanyagot ne tegyetek bele. Nem jogi vagy megfelelőségi eszköz, és az AI Act kérdéseiben sem ad jogi választ.

Kipróbálnátok egy nem bizalmas anyagon? Free 14-day pilot for your team; after that Pro is €5/mo per seat. In exchange, I only ask for honest feedback on what's broken. 20 perc, és megmondjátok, mi nem jó benne: https://multillm.link.

Köszönöm,
David David I.K.

Feladó: David David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (meonagency.com). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 days őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

## 9. TranzPress: translation agency, Hungarian
**To:** info@tranzpress.hu (homepage footer) **Priority:** 9 (weakest fit; optional)
**Hook:** they sell MTPE with Full and "Light Post-Editing" tiers and describe "AI-driven translation technology"; they won the 33rd Hungarian Innovation Grand Prize (27 Mar 2025) for PressMonitor. General Manager is published as "András" (first name only). Their contact form returned 404 under /en, so use email only.
**Sources:** tranzpress.hu/mtpehun ; tranzpress.hu/news/634
**Watch-out:** they likely already have an MT stack. MultiLLM compares general LLMs, not dedicated MT engines. Honest scope: LLM translations side by side, non-confidential texts only.

**Tárgy:** Több nyelvi modell fordítása egymás mellett, utószerkesztéshez

Tisztelt TranzPress!

David vagyok, budapesti fejlesztő. A gépi fordítás utószerkesztéséről szóló oldalatokon láttam, hogy teljes és „light" utószerkesztést is kínáltok, és gratulálok a PressMonitor innovációs nagydíjához.

A MultiLLM ugyanazt a szöveget egyszerre több AI-nyelvmodellnek küldi el, és mindegyik változatát megmutatja egymás mellett, egy összefésült változattal együtt. Utószerkesztőnek az eltérések mutathatják, hol bizonytalan a gép. Fontos, hogy ez nem célzott gépifordító-motor, hanem általános nyelvmodellek összevetése, ezért nem helyettesíti a CAT-eszközeiteket, legfeljebb kiegészítheti.

Korlátok: lassabb egy modellnél (10–30 mp), tévedhet, nincs bizonyítékom arra, hogy jobb fordítást ad, és a szövegek külső modellszolgáltatókhoz kerülnek, ezért csak nyilvános, nem bizalmas szövegre használható.

Kipróbálnátok egy saját, nyilvános mintaszövegen? Free 14-day pilot for your team; after that Pro is €5/mo per seat. In exchange, I only ask for honest feedback on what's broken. https://multillm.link

Köszönöm,
David David I.K.

Feladó: David David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (tranzpress.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 days őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

## 10. Oxford Insights: AI-readiness research, UK, English
**To:** info@oxfordinsights.com (published; form at /contact) **Priority:** 10 (feedback ask, not a sale)
**Hook:** post "Europe's AI Advantage is Not Compute" by Niamh Teather, 27 July 2026. They study government AI readiness, so they are an informed critic rather than a buyer. The "Sport England" post title was seen but not opened, so it is not used.
**Source:** oxfordinsights.com/insights/europes-ai-advantage-is-not-compute
**Legal:** a limited company address, so PECR does not bar it; UK GDPR still applies to named addresses (none used).

**Subject:** Feedback request from a small builder: showing where AI models disagree

Dear Oxford Insights team,

I'm David, a solo developer in Budapest. I read Niamh Teather's July piece "Europe's AI Advantage is Not Compute"; you look at how organisations actually use AI, which is why I'm asking for a critical read, not a purchase.

I built MultiLLM: one question goes to several AI models at once and you see each model's answer beside one merged answer. A "Check" mode splits a draft into claims and has several models check each independently, with sources if you paste them.

The honest state of it: slower than one model (10–30 seconds), it can be wrong including all models at once, and I have no evidence yet that it improves accuracy. My first evaluation was inconclusive because too few providers answered, and I published that on the site rather than hide it: https://multillm.link. Prompts go to third-party providers and masking is pattern-based.

If someone on your team has ten minutes to tell me what's missing from a governance point of view, I would be very grateful. No sale intended.

With thanks,
David David I.K.

Sender: David David I.K., MultiLLM, Budapest, Hungary. This is a one-off message; I found your address on your website (oxfordinsights.com/contact). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

*Check before sending:* "I published that on the site" is true only if the /test-results page is live on the URL you link (the repo has it in recent commits).

---

# HELD (do not send until the legal or consent question is resolved)

## H1. Dromeas (Spain): code review with an "LLM council"
**Why held:** Spain was not covered by the legal research, and my understanding (unverified) is that Spain restricts unsolicited commercial email with no B2B carve-out. Their site has a "talk to us" page (dromeas.ai/talk-to-us), but a pitch is not the enquiry that page invites. Safer: comment publicly on their HN post (item 48665327, June 2026) if you have something to add, or wait for a Spanish-law answer.
**Hook (if cleared):** their blog post "Code review powered by an LLM council" (24 Jun 2026) says a finding is kept only when a council of flagship models agrees; their /ai-models page lists Anthropic, OpenAI, Google and DeepSeek plus bring-your-own endpoints and mentions "health probing", but says nothing about what happens when a model fails. They already built their own council, so this is build-versus-buy.
**Draft (English, to hello@dromeas.ai):**

**Subject:** What does your LLM council do when one model times out?

Hi Manos and the Dromeas team,

I'm David, a solo developer in Budapest. I read your post on code review with an LLM council. Your design only keeps a finding if the council agrees, and PR review is asynchronous, so I wondered what your system does when one of the models times out or is rate-limited.

I built a hosted ensemble API, MultiLLM, that returns the answers of the models that did respond, a list of which providers failed and why, and only returns an error if all fail. I am not suggesting you replace what you built. I would like your honest view of that failure behaviour, because you've clearly thought about councils more than most.

Caveats: it is slower than one model call (10–30 s), I have no evidence yet that an ensemble improves accuracy (my first evaluation was inconclusive), and prompts go to third-party providers, so it would need review before touching customer code. Docs: https://multillm.link.

If it's not useful, a one-line "not for us" helps me too.

David David I.K.

+ English footer. *Fix:* the post names Manos Saratsis as author under an HN handle; confirm he is on the team before using "Hi Manos".

## H2. Mimikama (Austria): fact-checking association
**Why held:** Austria not covered by the research; I believe it is consent-only like Germany. Do not email. Alternative: ask a mutual contact, or wait for them to engage you.
**Why it's a great fit (if consent exists):** their AI guidelines (published 13 Mar 2026) say "KI kann unterstützen, aber nicht beurteilen" and "Alle Inhalte, die mit Unterstützung von KI entstehen, werden redaktionell geprüft": a second-opinion tool for a human fits their stated rule exactly. Contact published: buero@mimikama.org; founder/editor-in-chief Tom Wannenmacher is named on /ueber-uns/ (use the role address only).
**Source:** mimikama.org/ki-leitlinien-mimikama/
**Draft (German):**

**Betreff:** Eine zweite Meinung für Menschen, nicht ein Urteil: Frage zu Ihren KI-Leitlinien

Sehr geehrtes Mimikama-Team,

ich bin David, Entwickler in Budapest. Ich habe Ihre KI-Leitlinien gelesen, besonders den Satz, dass KI unterstützen, aber nicht beurteilen kann. Genau auf dieser Linie habe ich ein Werkzeug gebaut, und ich bitte Sie um Ihre kritische Einschätzung, nicht um einen Kauf.

MultiLLM schickt eine Frage oder einen Text gleichzeitig an mehrere KI-Modelle und zeigt jede Antwort neben einer zusammengeführten, sodass Abweichungen sichtbar werden. Der „Check"-Modus zerlegt einen Entwurf in Behauptungen und lässt mehrere Modelle jede unabhängig prüfen; es ist ein Hinweis, wo ein Mensch nachsehen sollte, kein Urteil.

Ehrlich gesagt: Es ist langsamer als ein einzelnes Modell (10–30 Sekunden), kann irren, auch alle Modelle zugleich, und ich habe noch keinen Beleg, dass es genauer ist. Anfragen gehen an externe Modellanbieter; die Maskierung beruht auf Mustern. Für vertrauliche Quellen ist es daher nicht geeignet.

Dürfte ich Ihnen das in 20 Minuten an einem öffentlichen Beispiel zeigen und Ihre Kritik hören? https://multillm.link

Mit freundlichen Grüßen
David David I.K.

+ German footer (translate the English one; the German UWG rules are why this is held).

## H3. Faktograf (Croatia): fact-checker
**Why held:** Croatia not covered by the legal research, and their published AI code is a direct obstacle: it permits AI in verification only as an auxiliary tool, requires editors to assess vendors for ethics and EU compliance, bars entering sensitive newsroom data into AI systems, bars "tools of unknown origin", and they publish which tools they use. A prompts-go-to-third-party tool with regex masking will meet all of these head-on. Their contact is a form at faktograf.hr/kontakt/ (email hidden, none published).
**If you still want to reach them:** write nothing until you can answer their vendor-assessment questions (sub-processors, retention, no-training terms, EU data location). `legal/subprocessors` and `legal/dpa` pages exist on the site; check they actually answer those before contacting.
**Source:** faktograf.hr/wp-content/uploads/2025/03/faktograf-ai-kodeks.pdf

## Not drafted, with reasons
- **Stepwise (PL), Skrivanek (PL):** Poland, consent assumed.
- **AI Pirates (DE) and other German targets in `global-targets.csv`:** UWG §7, consent-only.
- **Training360 (HU), Budapest Business Journal (HU):** weaker fit (corporate sales; 10–30 s is wrong for news deadlines). Add later if the first wave teaches you something.
- **Hammer, Marketing21, Dog and Pony, BP Digital:** too large, no AI hook, or possibly dormant.
- **Aspena, Animalz, Public First, Czechitas, university projects:** confidentiality-driven clients, a contact form only, or no direct fit found.
- **Magpie, cognition-wheel, Refinery, Council of Alignment (OSS projects):** no email; engage on GitHub issues/discussions in public if you have something real to contribute, never as a pitch.
