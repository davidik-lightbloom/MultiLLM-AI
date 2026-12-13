# Personalized pitch emails (DRAFTS; nothing has been sent)

Read `segments.md` first: it says who fits, who is held for legal reasons, and what to confirm with a Hungarian lawyer.

## Before you send any of these

1. (12 Dec 2026 revision) Removed the invented "14-day pilot / €5 per seat" sentence from every email (price is unsettled: ask David), fixed the duplicated name and the English "30 days" in the Hungarian footers, dropped the PROGmasters pilot placeholder and the unverified "works without an account" claim. **RESOLVED 13 Dec: https://multillm.link/privacy now returns 200.** Original kept in `emails.v1-backup.md`.
2. Open each cited URL and confirm the fact is still there. The facts were read by research passes through a page summariser.
3. One message per target, to the role address shown, from your own address. No follow-up chains; at most the single add-something-new follow-up from `agency-playbook.md` (message C).
4. The footer in each email is not decoration: it carries sender identity, the source of the address, the legal basis and the objection right (GDPR Arts. 14 and 21) plus a postal address. Do not trim it. Have the Hungarian lawyer approve the wording.
5. Hungarian drafts use "ti" for agencies and trainers, "Önök" for institutions. Have a native reader skim them; style is a judgement call.
6. Every email states the limits (slower, can be wrong, prompts go to third-party providers, not for confidential material). That is deliberate and matches the claims in `marketing/README.md`. Do not add accuracy, hallucination, time or money claims.

Footers (paste under each email; they are already included below):

- **HU:** Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (URL fent). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.
- **EN:** Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (URL above). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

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

Két kérdésem lenne: milyen szempontok alapján döntitek el, hogy egy ilyen eszközt egyáltalán kipróbáltok-e egy ellenőrzési lépésnél? És ha kipróbálnátok egy nyilvános forrású állításon, mit néznétek meg rajta először? Egy-két mondat is sokat segít. A kipróbáláshoz a címem: https://multillm.link.

Köszönöm, ha időt szántok rá.
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (lakmusz.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

*Note:* the "works without an account" claim was removed: production went BYOK-only (commit 3cd25c3), so it may be false.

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

Nem eladni szeretnék: őszinte visszajelzést kérnék arról, mi nem működik. Ha érdekel, 20 percben megmutatom egy saját óra-példátokon: https://multillm.link.

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (progmasters.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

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

Kipróbálnátok egy valós, nem bizalmas ügyfélmunkán, és megmondanátok, hol hasznos és hol nem? 20 percben megmutatom egy saját példátokon: https://multillm.link.

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (vantgarddigital.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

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

Szívesen kérném egy analitikusotok véleményét 20 percben, egy saját, nyilvános példán, és a nyers kritikájuk érdekelne: https://multillm.link.

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (republikon.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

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

Would one of your analysts spend 20 minutes with it on a public-source example of your choice and tell me what's wrong with it? https://multillm.link. No sale intended; honest criticism is all I am after.

Thank you for considering it.
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (politicalcapital.hu/about). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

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

Kipróbálnátok egy saját, nem bizalmas szövegeteken? 20 perc, és megmondjátok, hol használható: https://multillm.link.

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (contented.hu/kapcsolat). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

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

Szívesen megmutatnám 20 percben a tartalomgyártó csapatotoknak egy nem bizalmas feladaton, és szívesen venném a nyers kritikátokat: https://multillm.link.

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (exaline.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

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

Kipróbálnátok egy nem bizalmas anyagon? 20 perc, és megmondjátok, mi nem jó benne: https://multillm.link.

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (meonagency.com). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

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

Kipróbálnátok egy saját, nyilvános mintaszövegen? Egy-két mondatos visszajelzés is sokat segít: https://multillm.link

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (tranzpress.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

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
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off message; I found your address on your website (oxfordinsights.com/contact). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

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

David I.K.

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
David I.K.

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

---

# Wave 3 — New Hungarian prospects (verified 13 Dec 2026)

## 11. seohun.hu — SEO & AI agency, Hungarian
**To:** seo@seohun.hu (published on /hu_hu/kapcsolat/) **Priority:** 11 (best fit in wave 3)
**Hook:** "AI keresőoptimalizálás: az 5 réteg, amin a megjelenés múlik" (2026-11-21). They sell SEO for AI search and publish weekly LLM how-tos.
**Source:** https://seohun.hu/hu_hu/csak-google-ra-optimalizalsz-akkor-negy-feluletbol-egyet-latsz/
**Watch-out:** core audience; pitch as a tool they can test on their own client visibility audits.

**Tárgy:** AI-láthatóság ellenőrzéshez: egy eszköz, ami a modellek eltérését mutatja

Tisztelt seohun.hu csapat!

David vagyok, budapesti fejlesztő. A novemberi AI-keresőoptimalizálás cikketeket olvastam, ahol az 5 réteget írjátok, amin az AI-keresőkben a megjelenés múlik. Pontosan arra építettem egy eszközt, amit kipróbálásra kérnék.

A MultiLLM ugyanazt a kérdést egyszerre több AI-modellnek küldi el (alapból négynek), és mindegyik válaszát megmutatja egy összefésült válasz mellett, így látszik, hol térnek el egymástól. A „Check" módja egy szöveget állításokra bont, és több modell egymástól függetlenül ellenőrzi mindegyiket; ha forrásokat is megadsz, egy állítás csak akkor számít alátámasztottnak, ha egy modell idézni tudja a forrásból.

Nem ígérek pontosságot: lassabb egyetlen modellnél (10–30 mp), tévedhet, akár az összes modell egyszerre, és az első kiértékelésem eredménytelen volt (túl kevés szolgáltató válaszolt). A kérdések külső modellszolgáltatókhoz mennek, a maszkolás mintaillesztés, tehát csak nyilvános, nem bizalmas anyagra való.

Ha segít a AI-láthatóság auditjainál, próbáljátok ki egy saját, nem bizalmas ügyfélkérdésen, és mondjátok meg, hol hasznos és hol nem. 20 perc: https://multillm.link.

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (seohun.hu/hu_hu/kapcsolat/). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

## 12. qubit.hu — Tech daily (Magyar Jeti Zrt.), Hungarian
**To:** szerk@qubit.hu (published on /kapcsolat/, /impresszum) **Priority:** 12
**Hook:** "Titkos nyelven tanulnak gondolkodni az AI-modellek..." (2026-12-10). Daily AI coverage, Hungarian-language tech readership.
**Source:** https://qubit.hu/2026/12/10/titkos-nyelven-tanulnak-gondolkodni-az-ai-modellek-igy-meg-konnyebben-kicsuszhatnak-az-ember-iranyitasa-alol
**Watch-out:** editorial address; must be newsworthy, not promotional. Frame as "here's a tool our readers might find interesting".

**Tárgy:** Olvasóknak: egy eszköz, ami megmutatja, hol térnek el az AI-modellek

Tisztelt Qubit szerkesztőség!

David vagyok, budapesti fejlesztő. A ma megjelent cikketek olvasásakor („Titkos nyelven tanulnak gondolkodni az AI-modellek...") gondoltam, hogy az olvasóitok érdekelhet egy gyakorlati eszköz ehhez a témához.

A MultiLLM egy kérdést egyszerre több AI-modellnek küldi el, és mindegyik válaszát egymás mellett mutatja, egy összefésült válasszal együtt. A „Check" módja egy szöveget állításokra bont, és több modell függetlenül ellenőrzi őket; forrás megadásával csak az idézhető állítások számítanak alátámasztottnak.

Korlátok: lassabb egyetlen modellnél (10–30 mp), tévedhet, nincs bizonyítékom a pontosságára, és a kérdések külső szolgáltatókhoz mennek, tehát bizalmas anyagra nem való. Az első kiértékelésem meg van állapítva (eredménytelen volt).

Ha a szerkesztőségtek úgy véli, hogy az olvasóitok érdeklődhetnek rá, szívesen küldök egy rövid bemutatót vagy egy szkicöt egy tesztkérdéshez: https://multillm.link. Nem fizetettplatzierung; csak egy szabad fejlesztő eszköze, amit ilyesmiért építettem.

Köszönöm az időtöket,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (qubit.hu/kapcsolat/). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

## 13. nrc.hu — Market research & consulting, Hungarian
**To:** piackutatas@nrc.hu (published on homepage footer, /kapcsolat) **Priority:** 13
**Hook:** "Mikor bízzuk a vásárlást egy AI-ügynökre?" (2026-11-04). Runs AI-moderated interviews, builds proprietary research software.
**Source:** https://nrc.hu/nrc-hirek/mikor-bizzuk-a-vasarlast-egy-ai-ugynokre/
**Watch-out:** B2B research firm; may view MultiLLM as competitor or buyer. Frame as peer feedback, not a sale.

**Tárgy:** AI-ügynök megbízhatósága: egy független ellenőrzési eszköz, amit tesztelni kérnék

Tisztelt NRC kutatók!

David vagyok, budapesti fejlesztő. A novemberi "Mikor bízzuk a vásárlást egy AI-ügynökre?" elemzést olvastam; ugyanaz a kérdés foglalkoztat engem is, csak eszközökből.

Építettem a MultiLLM-et: egy kérdést vagy szöveget egyszerre több modellnek küldi el, mindegyik válaszát megmutatja egy összefésült válasz mellett, a „Check" módja pedig állításokra bontja a szöveget, amit több modell egymástól függetlenül ellenőriz. Úgy gondoltam rá, mint egy független második vélemény arra, amit egy AI-ügynök vagy modell kiad.

Őszintén: lassabb (10–30 mp), tévedhet, nincs bizonyítékom a pontosságára, és az első.eval eredményetlen volt. A kérdések külső szolgáltatókhoz mennek, így csak nyilvános, nem bizalmas kutatásra való.

Ha你们 build-ek és teszteltek hasonló rendszereket, érdekelne a nyers kritikátok: kipróbálnátok egy saját, nyilvános kutatási kérdésen? 20 perc: https://multillm.link.

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (nrc.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

## 14. growwwdigital.com — Performance marketing (SEO/PPC/analytics), Hungarian
**To:** contact@growwwdigital.com (published on /hu/kapcsolat/) **Priority:** 14
**Hook:** "Sok AI-látogató, kevés pénz: hol keletkezik valójában az AI-bevétel?" (2026-12-13, today). Multiple 2026 posts on AI revenue, AI in email marketing.
**Source:** https://www.growwwdigital.com/hu/sok-ai-latogato-keves-penz/
**Watch-out:** performance-marketing focus; may prioritize ROI tools. Frame as "model disagreement = where human review pays off".

**Tárgy:** AI-modellek eltérése: ahol az emberi ellenőrzés megéri

Szia Growww Digital csapat!

David vagyok, budapesti fejlesztő. A ma megjelent "Sok AI-látogató, kevés pénz" cikketeket olvastam, és az AI-bevétel méréséről szóló gondolatok similarak ahhoz, amire az eszközöm épít.

A MultiLLM ugyanazt a kérdést egyszerre több modellnek küldi el, és a válaszokat egymás mellett mutatja egy összefésült verzióval. A különbségek azok a pontok, ahol az emberi ellenőrzés a legjobban megéri — és ahol a kockázat a legnagyobb. A „Check" módja egy vázlatot állításokra bont, és több modell függetlenül ellenőrzi őket.

Korlátok: lassabb egyetlen modellnél (10–30 mp), tévedhet, nincs bizonyítékom a pontosságára, a kérdések külső szolgáltatókhoz mennek, csak nyilvános anyagra való.

Ha a ROI-mérésénél segít, kipróbáljátok egy saját, nem bizalmas kampány-kérdésen, és mondjátok meg, hol hasznos: https://multillm.link. 20 perc, nincs eladás.

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (growwwdigital.com/hu/kapcsolat/). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

## 15. comlab.hu — Integrated communications (PR, content, digital), Hungarian
**To:** hello@comlab.hu (published on /kapcsolat/) **Priority:** 15
**Hook:** "AI visibility a gyakorlatban: hogyan lesz az AI-láthatóságból mérhető kommunikációs feladat?" (2026-09-24). Explicitly publishes on AI visibility measurement and AEO.
**Source:** https://comlab.hu/ai-visibility-meres-kommunikacio/
**Watch-out:** agency — may want case studies, not tools. Frame as "measure where models disagree on your client's brand".

**Tárgy:** AI-láthatóság méréséhez: hol térnek el a modellek a márkáról

Tisztelt Comlab csapat!

David vagyok, budapesti fejlesztő. A szeptemberi "AI visibility a gyakorlatban" cikketeket olvastam, ahol az AI-láthatóság mérhető kommunikációs feladattá válását írjátok. Ugyanaz a probléma van a háttérben: a modellek mást válaszolnak ugyanarra a kérdésre.

A MultiLLM ezt mutatja meg: egy kérdést egyszerre több modellnek küldi el, mindegyik válaszát megmutatja egy összefésült válasz mellett. A Check mód pedig egy szöveget állításokra bont, amit több modell függetlenül ellenőriz. Úgy gondoltam rá, mint egy eszköz arra, hogy lássátok, hol egyeznek meg, hol nem a modellek az ügyfeletek márkáiról.

Korlátok: lassabb (10–30 mp), tévedhet, nincs bizonyítékom a pontosságára, külső szolgáltatók, csak nyilvános anyagra való.

Kipróbálnátok egy saját ügyfél-márka kérdésen (nem bizalmas)? 20 perc, nyers visszajelzés: https://multillm.link.

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (comlab.hu/kapcsolat/). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

## 16. cubixedu.com — IT & data science training (Cubix Institute), Hungarian
**To:** info@cubixedu.com (published on /kapcsolat/, also b2b@) **Priority:** 16
**Hook:** "Data scientist feladatai manapság avagy mi marad az embernél az AI mellett?" (2026-12-04). Runs hands-on AI agent/security/deep-learning courses; mentor-led; corporate B2B arm.
**Source:** https://cubixedu.com/blog/data-scientist-feladatai-ai-fizetes-karrier/
**Watch-out:** training provider — may want partnership, not SaaS. Frame as classroom demo: "show students where models disagree".

**Tárgy:** Órai szemléltetéshez: hol térnek el az AI-modellek

Szia Cubix csapat!

David vagyok, budapesti fejlesztő. A decemberi "Data scientist feladatai manapság" bejegyzést olvastam, és a tanfolyamokhoz (AI agent, security, deep learning) van egy szemléltető eszközöm.

A MultiLLM ugyanazt a kérdést egyszerre több modellnek küldi el, és mindegyik válaszát egymás mellett mutatja egy összefésült válasszal. Diákoknak ez azonnal láthatóvá teszi, hol érdemes ellenőrizni, és miért nem elég egy modell válasza. A Check mód egy vázlatot állításokra bont, amit több modell függetlenül ellenőriz.

Korlátok: lassabb (10–30 mp), tévedhet, nincs bizonyítékom a pontosságára, külső szolgáltatók, csak nyilvános anyagra való. Nem tanfolyami anyagtár, csak egy démó arra, miért kell mindent ellenőrizni.

Ha egy órára beraknátok egy saját példára, szívesen megmutatom: https://multillm.link. Ingyenes oktatási használat, visszajelzésbenrésze.

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (cubixedu.com/kapcsolat/). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

## 17. digitalhungary.hu — Digital business publication (Digital Hungary), Hungarian
**To:** media@mediahungary.hu (published on /kapcsolat/) **Priority:** 17
**Hook:** "Magyar AI-megoldás a kínai filmsorozat-gyártás szívében – Díjat nyert az E-Group COIOS-alapú platformja" (2026-12-12). Daily SME/tech coverage; recent AI award piece.
**Source:** https://www.digitalhungary.hu/media/magyar-ai-megoldas-a-kinai-filmsorozat-gyartas-sziveben-dijat-nyert-az-e-group-coios-alapu-platformja/80700/
**Watch-out:** broad business publication; AI is one beat among many. Frame as "readers might want to test it".

**Tárgy:** Olvasóknak: egy eszköz, ami megmutatja, hol nem egyeznek meg az AI-modellek

Tisztelt Digital Hungary szerkesztőség!

David vagyok, budapesti fejlesztő. A tegnapi E-Group COIOS cikketeket olvastam, és az AI-témájú olvasóitok érdeklődhetne egy gyakorlati eszközért.

A MultiLLM egy kérdést egyszerre több modellnek küldi el, és a válaszokat egymás mellett mutatja egy összefésült verzióval. A „Check" mód egy szöveget állításokra bont, amit több modell függetlenül ellenőriz.

Korlátok: lassabb (10–30 mp), tévedhet, nincs bizonyítékom a pontosságára, külső szolgáltatók, csak nyilvános anyagra való.

Ha a szerkesztőség úgy véli, megírhatok egy rövid olvasói tesztet (pl. "mit mondanak 4 modell a magyar AI-stratégiáról?"): https://multillm.link. Nem fizetett bejegyzés.

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (digitalhungary.hu/kapcsolat/). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

## 18. dailynewshungary.com — English-language Hungarian news, English
**To:** info@dailynewshungary.com (published on /kapcsolat/, homepage footer) **Priority:** 18
**Hook:** "Google reveals Hungary's biggest search trends of 2026 – and some may surprise you" (~9h ago, 2026-12-13). English-language reach; covers search/AI trends.
**Source:** https://dailynewshungary.com/hungary-google-search-trends-2026/
**Watch-out:** general news; AI is occasional topic. Frame as "your expat/investor readers might try it".

**Subject:** For your readers: a tool that shows where AI models disagree (BYOK, free)

Dear Daily News Hungary team,

I'm David, a developer in Budapest. I saw today's piece on Hungary's Google search trends for 2026, and your English-language readers who follow AI might find this useful.

I built MultiLLM: one question goes to several AI models at once, and you see each model's answer next to one merged answer, so you can see where they disagree. A "Check" mode splits a draft into claims and has several models check each independently with sources.

Limits: slower than one model (10–30 seconds), it can be wrong including all models at once, and I have no evidence it is more accurate (first evaluation was inconclusive). You bring your own provider keys (BYOK), prompts go to third parties, pattern-based masking — so it's for public, non-confidential use only.

If you think your readers would try it, I can write a short piece with a real test question: https://multillm.link. No paid placement; just a free tool from a solo builder.

Thanks,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (dailynewshungary.com/kapcsolat/). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 19. brandfizz.hu — Employer branding agency (niche), Hungarian
**To:** hello@brandfizz.hu (published on /kapcsolat/) **Priority:** 19 (lowest in wave 3, fit 6/10)
**Hook:** "Adatvezérelt vezetői döntéshozatal és mesterséges intelligencia: nemzetközi aranydíjat nyert a magyar fejlesztésű Brandfizz Sparklio digitális adatdashboard" (2026, listed on homepage). Won international award for AI-powered dashboard.
**Source:** https://brandfizz.hu/
**Watch-out:** niche (employer branding); may not need multi-LLM eval. Keep it short.

**Tárgy:** AI-dashboard építéséhez: egy eszköz, ami a modellek eltérését mutatja

Szia Brandfizz csapat!

David vagyok, budapesti fejlesztő. A Sparklio dashboard nemzetközi aranydíját láttam a honlapon, és az AI-alapú döntéstámogatás témája közeledik ahhoz, amire az eszközöm épít.

A MultiLLM ugyanazt a kérdést több modellnek küldi el egyszerre, és a válaszokat egymás mellett mutatja egy összefésült verzióval. A különbségek azok a pontok, ahol az emberi döntés a legfontosabb — és ahol a kockázat a legnagyobb.

Korlátok: lassabb (10–30 mp), tévedhet, nincs bizonyítékom a pontosságára, külső szolgáltatók, csak nyilvános anyagra való.

Ha a dashboard-fejlesztésnél segít, kipróbáljátok egy saját, nem bizalmas kérdésen: https://multillm.link. 20 perc.

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (brandfizz.hu/kapcsolat/). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

**Dropped from wave 3 (no verifiable 2026 AI hook):**
- brandbirds.hu, webuni.hu, artisbusiness.hu, beup.hu, besocial.hu, contentstudio.hu — role addresses found, but zero 2026 AI/content signals. Not added to outreach.

---

# Wave 3 — New UK/Ireland prospects (verified 13 Dec 2026)

## 20. Full Fact — Fact-checking, UK, English
**To:** press@fullfact.org (published on /contact/) **Priority:** 20 (best fit in wave 3 UK)
**Hook:** "A model that is wrong on Sunday and right on Monday presents a different problem from one that is consistently wrong" — Public Interest AI Trust Benchmark report, responses recorded July–September 2026.
**Source:** https://fullfact.org/ai-benchmark/report-one/
**Watch-out:** accuracy is their reputation; they run the benchmark. Pitch ONLY as critique request. UK company limited by guarantee = corporate subscriber under PECR.

**Subject:** Your AI Trust Benchmark and a tool that shows where models disagree

Dear Full Fact team,

I'm David, a solo developer in Budapest. I read your Public Interest AI Trust Benchmark report (responses recorded July–September 2026), and the line about a model that is wrong on Sunday and right on Monday is exactly the problem I built a tool around.

MultiLLM sends one question to several AI models at once and shows each model's answer next to one merged answer, so you can see where they disagree. A "Check" mode splits a draft into claims and has several models check each independently; if you paste the sources, a claim only counts as supported when a model can quote it back from them.

I am not claiming accuracy gains. The first evaluation was inconclusive because too few providers answered. It is slower than one model (10–30 seconds), it can be wrong including all models at once, and prompts go to third-party providers with pattern-based masking, so it is only for public, non-confidential work.

Would someone on the benchmark team spend 15 minutes with it and tell me what's missing from a trust-evaluation point of view? https://multillm.link. No sale intended; honest critique is all I'm after.

Thank you,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (fullfact.org/contact/). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 21. Hartz AI — AI consultancy/training, UK, English
**To:** hello@hartzai.com (published on /contact/) **Priority:** 21
**Hook:** "84% of UK workers have had no AI-related training in the past 12 months, according to DSIT's AI Skills for Life and Work survey (January 2026)" — 12 Feb 2026 blog.
**Source:** https://www.hartzai.com/blog/uk-ai-training-gap/
**Watch-out:** London-based (Wohl Enterprise Hub), The Hartz Company Ltd (03848015). Corporate subscriber. Skip craig@ (personal).

**Subject:** DSIT 84% training gap and a demo tool for "where models disagree"

Hi Hartz AI team,

I'm David, a developer in Budapest. Your February post on the DSIT survey (84% of UK workers with no AI training in 12 months) is a stat I quote when I explain why I built this.

MultiLLM sends one question to several AI models at once and shows each answer beside one merged answer. The point isn't to replace any single model — it's to make the disagreement visible, which is exactly where a trainee should pause and check. A "Check" mode also splits a draft into claims and has several models verify each independently with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence yet (first evaluation inconclusive), BYOK so prompts go to third-party providers with pattern-based masking — only for public, non-confidential material.

If it's useful for a training session demo, I'd love 20 minutes of honest feedback: https://multillm.link. No sale; just a tool that shows the problem your post describes.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (hartzai.com/contact/). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 22. Winder.ai — LLM/AI consultancy, UK, English
**To:** info@winder.ai / sales@winder.ai (published on /contact/) **Priority:** 22
**Hook:** "DeepSeek shipped an agent harness in developer preview on 13 August 2026, and it collected 95,386 GitHub stars in about two days, one of the fastest adoption curves GitHub has recorded" — 20 Aug 2026 post comparing AI agent harnesses.
**Source:** https://winder.ai/a-comparison-of-ai-agent-harnesses-in-2026/
**Watch-out:** Bristol-based Winder Research and Development Ltd. Corporate subscriber. Skip phil@ (personal).

**Subject:** Your agent harness comparison and a tool for seeing model disagreement

Hi Winder.ai team,

I'm David, a solo developer in Budapest. Your August comparison of AI agent harnesses (Claude Code, Codex, OpenCode, Qwen Code, DeepSeek Harness, Goose, Zed Agent) is the kind of technical evaluation that makes the multi-model problem obvious.

I built MultiLLM: one question goes to several AI models at once, and you see each model's answer next to one merged answer. A "Check" mode splits a draft into claims and has several models check each independently with sources.

I'm not pitching it as a harness or a router. It's a side-by-side view of where models disagree, and where they all fail together. Honest limits: slower than one call (10–30 s), no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public work only.

Would someone on the team spend 15 minutes and tell me what's wrong with the approach? https://multillm.link. No sale, just technical critique.

Thanks,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (winder.ai/contact/). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 23. The Ferret / Ferret Fact Service — Fact-checking/investigative journalism, UK (Scotland), English
**To:** contact@theferret.scot (published on /contact/) **Priority:** 23
**Hook:** "Swiss private bank Julius Baer introduced developer ILI Group to Scottish Government civil servants working on data centre policy" — 12 Dec 2026 investigation on AI data centres.
**Source:** https://theferret.scot/ai-want-a-meeting-with-the-scottish-government-on-ai-data-centres-ask-your-swiss-bank/
**Watch-out:** Scottish investigative coop; accuracy-sensitive. Pitch as critique request only. Check PECR status (may be unincorporated cooperative).

**Subject:** Your AI data-centre investigation and a tool that shows where models disagree

Dear Ferret team,

I'm David, a developer in Budapest. Your 12 December investigation on AI data centres and the Scottish Government (the Julius Baer / ILI Group piece) is exactly the kind of public-source work where checking claims across models matters.

I built MultiLLM: one question goes to several AI models at once, and you see each model's answer next to one merged answer. A "Check" mode splits a draft into claims and has several models check each independently; with sources, a claim only counts as supported when a model can quote it back.

I have no accuracy claims to make. The first evaluation was inconclusive. It's slower (10–30 s), can be wrong including all models together, and prompts go to third-party providers with pattern-based masking — public, non-confidential only.

If the fact-check desk wants a critical look, I'd be grateful for 15 minutes of honest feedback: https://multillm.link. No sale intended.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (theferret.scot/contact/). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 24. KlarifAi — AI training/automation for SMEs, UK, English
**To:** hello@klarifai.co.uk (published on /contact/) **Priority:** 24
**Hook:** "AI Consulting for Small Businesses: A Plain UK Guide" — 12 Jun 2026 blog; also "Zapier alternatives in 2026: n8n, Make.com and Power Automate compared honestly for UK SMEs" (2026).
**Source:** https://klarifai.co.uk/blog/
**Watch-out:** UK SME focus; site also lists a gmail address — use hello@ only. Corporate subscriber.

**Subject:** Your Zapier alternatives comparison and a BYOK multi-LLM tool

Hi KlarifAi team,

I'm David, a developer in Budapest. Your June "Plain UK Guide" and the Zapier alternatives comparison (n8n, Make.com, Power Automate) are exactly the honest, practical angle I appreciate.

MultiLLM is a BYOK tool: one question goes to several LLMs (you bring your own OpenAI/Gemini/Mistral/Groq/OpenRouter keys), and you see each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models at once, no accuracy evidence yet (first evaluation inconclusive), pattern-based redaction — public, non-confidential work only.

If your SME clients ever need to compare model outputs side by side, I'd love 15 minutes of your honest view: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (klarifai.co.uk/contact/). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 25. The AI Consultancy (London) Ltd — AI consultancy/training, UK, English
**To:** ai@theaiconsultancy.ai (published on /contact/) **Priority:** 25
**Hook:** "Custom GPTs retired on 11 December 2026: what UK teams can still do" — 6 Dec 2026 blog; stated 2026 focus on deploying Claude across UK teams.
**Source:** https://theaiconsultancy.ai/blog/
**Watch-out:** Hoxton, registered in England & Wales. Corporate subscriber. Risk: Claude-focused messaging may limit openness to BYOK multi-LLM.

**Subject:** Custom GPTs retirement and a BYOK tool for comparing several models

Hi AI Consultancy team,

I'm David, a solo developer in Budapest. Your 6 December post on Custom GPTs retiring and the shift to deploying Claude across UK teams is a transition where a multi-model view could help.

MultiLLM sends one question to several models (you bring your own keys for OpenAI, Gemini, Mistral, Groq, OpenRouter) and shows each answer next to one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Honest limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK so prompts go to third parties with pattern masking — public work only.

If a side-by-side view helps clients during the transition, 15 minutes of critique would be great: https://multillm.link. No sale.

Thanks,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (theaiconsultancy.ai/contact/). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 26. Oxford AI School — AI training, UK, English
**To:** Learn@TheOxfordAISchool.com / Press@TheOxfordAISchool.com (published on /contact/) **Priority:** 26
**Hook:** "Updated 4 September 2026" on AI at Work Cheat Sheet; "State of AI Adoption Report 2026" and Dechert COO Forum talk 9 Dec 2026 on blog.
**Source:** https://theoxfordaischool.com/blog/ai-at-work-cheat-sheet/
**Watch-out:** UK training provider (Oxford/Est. 2025). Corporate subscriber likely. Two role addresses available.

**Subject:** Your AI at Work Cheat Sheet and a demo tool for "where models disagree"

Hi Oxford AI School team,

I'm David, a developer in Budapest. Your September AI at Work Cheat Sheet (updated 4 Sep 2026) and the State of AI Adoption Report 2026 are the kind of practical resources where showing model disagreement helps learners.

MultiLLM: one question to several LLMs (BYOK), each answer shown beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), prompts to third parties, pattern masking — public, non-confidential only.

If it works as a classroom demo for "why check multiple models", I'd love 15 minutes of honest feedback: https://multillm.link. Free educational use, no sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (theoxfordaischool.com/contact/). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 27. Fifty One Degrees — AI consultancy, UK, English
**To:** hello@51d.co (published on homepage) **Priority:** 27
**Hook:** "AI Strategy & Adoption · AI Agents & Automation · 2026-12-08" and "AI Enablement · 2026-11-30" — dated blog posts on token-cost reduction and founder reads.
**Source:** https://51d.co/a-people-centric-approach-to-ai-in-business/
**Watch-out:** London W1W 5PF. Mid-market consultancy. UK corporate subscriber.

**Subject:** Your Dec 2026 AI agents/automation posts and a tool for model disagreement

Hi Fifty One Degrees team,

I'm David, a solo developer in Budapest. Your 8 December and 30 November posts on AI agents, automation and token-cost reduction are the kind of hands-on work where seeing several model outputs side by side is useful.

MultiLLM: one question to several models (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public work only.

If it helps client engagements where model choice matters, 15 minutes of critique: https://multillm.link. No sale.

Thanks,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (51d.co). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 28. Twist Consultancy — AI training/implementation/marketing, UK, English
**To:** enquiries@twistconsultancy.co.uk (published on homepage) **Priority:** 28
**Hook:** Registered in England and Wales; site lists AI training courses (AI Power Hour, AI Agents Training, Using AI Safely at Work) with 2026 branding.
**Source:** https://twistconsultancy.co.uk/
**Watch-out:** UK corporate subscriber. Need a dated 2026 article quote for stronger personalization.

**Subject:** Your AI training courses and a tool that shows where models disagree

Hi Twist Consultancy team,

I'm David, a developer in Budapest. Your AI training courses (AI Power Hour, AI Agents Training, Using AI Safely at Work) are exactly where a "see where models disagree" demo fits.

MultiLLM: one question to several models (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If it works as a training demo, 15 minutes of honest feedback: https://multillm.link. Free educational use, no sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (twistconsultancy.co.uk). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 29. Eightgen AI — AI studio/engineering, UK, English
**To:** contact@eightgen.ai (published on homepage) **Priority:** 29
**Hook:** Founded 2024; "London & Bangalore" coverage; insights page notes "No articles published yet" (Dec 2026).
**Source:** https://eightgen.ai/insights/
**Watch-out:** London-based; AI engineering + training. UK corporate subscriber. Thin on 2026 blog content.

**Subject:** Your AI engineering studio and a BYOK multi-LLM comparison tool

Hi Eightgen AI team,

I'm David, a solo developer in Budapest. Your London & Bangalore AI engineering studio is the kind of team that might use a quick side-by-side model comparison.

MultiLLM: one question to several models (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public work only.

If it's useful for quick model evaluation, 15 minutes of critique: https://multillm.link. No sale.

Thanks,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (eightgen.ai). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 30. Passion Digital — Digital marketing/SEO/GEO, UK, English
**To:** enquiries@passiondigital.co.uk (published on /contact/) **Priority:** 30
**Hook:** Blog posts: "Improving Your Technical SEO: Lessons from brightonSEO 2026", "Future of Search 2026: Key Takeaways", "The 9 Best Generative Engine Optimisation Agencies in the UK (2026)".
**Source:** https://passion.digital/blog/
**Watch-out:** London agency; part of Stellar (Pixis AI network). Check if mid-size (>250). UK corporate subscriber.

**Subject:** Your GEO/AI search posts and a tool for seeing model disagreement

Hi Passion Digital team,

I'm David, a developer in Budapest. Your 2026 posts on GEO (Generative Engine Optimisation), brightonSEO lessons and the Future of Search are the kind of work where seeing how different models answer the same query is useful.

MultiLLM: one question to several LLMs (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If it helps GEO audits or client work, 15 minutes of critique: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (passion.digital/contact/). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 31. Demos — Think tank/policy, UK, English
**To:** hello@demos.co.uk (Cloudflare-decoded from /privacy-policy/) **Priority:** 31
**Hook:** "Generative AI Policy Paper" published 2026: "This policy paper is the start of an ongoing process... We would welcome feedback and critique on any aspect."
**Source:** https://demos.co.uk/generative-ai-policy-paper/
**Watch-out:** UK think tank; mid-size. Charity/unincorporated status unclear — flag PECR. Pitch as critique request.

**Subject:** Your Generative AI Policy Paper and a tool for critique

Dear Demos team,

I'm David, a developer in Budapest. Your Generative AI Policy Paper explicitly welcomes "feedback and critique on any aspect", which is why I'm writing.

MultiLLM: one question to several models (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

I have no accuracy claims. First evaluation inconclusive. Slower (10–30 s), can be wrong including all models together, prompts to third parties, pattern masking — public, non-confidential only.

If the policy team wants a critical look at the tool, 15 minutes of honest feedback: https://multillm.link. No sale intended.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (demos.co.uk/privacy-policy/). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 32. Institute for the Future of Work — Research/policy, UK, English
**To:** team@ifow.org (published on homepage) **Priority:** 32
**Hook:** "Building good work in the age of AI" (31 Jul 2026) and "AI Taskforce(s) and IFOW's summer reads" (22 Jul 2026); Responsible AI Sandbox initiative.
**Source:** https://www.ifow.org/
**Watch-out:** Charity no. 1180718 — likely individual subscriber under PECR. Flag high risk. Pitch as critique request only.

**Subject:** Your "Building good work in the age of AI" and a tool for checking AI claims

Dear IFOW team,

I'm David, a solo developer in Budapest. Your July 2026 pieces on AI and work, and the Responsible AI Sandbox, are the kind of governance work where checking AI claims across models matters.

MultiLLM: one question to several models (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If the governance/sandbox team wants a critical look, 15 minutes of honest feedback: https://multillm.link. No sale intended.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (ifow.org). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 33. UKTN (UK Tech News) — Media/newsletter, UK, English
**To:** editor@uktech.news / hi@uktech.news / partnerships@uktech.news (published on homepage) **Priority:** 33
**Hook:** "RAIDS AI launches browser extension to flag rogue ChatGPT responses" — 11 Dec 2026; "AI is the biggest driver of rising cybersecurity complexity" — 10 Dec 2026.
**Source:** https://www.uktech.news/ai/
**Watch-out:** Media outlet. Multiple role addresses. UK corporate subscriber likely.

**Subject:** Your AI coverage and a tool that shows where models disagree

Hi UKTN team,

I'm David, a developer in Budapest. Your 10–11 December pieces on RAIDS AI and AI-driven cybersecurity complexity are exactly the AI-tool coverage where a "see where models disagree" tool might interest readers.

MultiLLM: one question to several models (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If you think readers would try it, I can write a short test piece with a real question: https://multillm.link. No paid placement; just a free tool from a solo builder.

Thanks,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (uktech.news). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 34. The AI Journal — Media/newsletter, UK, English
**To:** stories@theaijournal.co.uk (published on /contact/) **Priority:** 34
**Hook:** "How Predictive People Analytics Helps HR Stop Employee Turnover Before It Starts" — 10 Dec 2026; "How AI is shaping leadership decisions?" — 9 Dec 2026.
**Source:** https://theaijournal.co.uk/category/topics/ai-leadership-perspective/
**Watch-out:** UK-based AI media; leadership/enterprise audience. UK corporate subscriber likely.

**Subject:** Your AI leadership coverage and a tool for model disagreement

Hi The AI Journal team,

I'm David, a developer in Budapest. Your 9–10 December pieces on AI shaping leadership decisions and predictive analytics are the kind of enterprise-AI coverage where a multi-model view could help readers.

MultiLLM: one question to several models (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If your leadership/enterprise readers would find it useful, I can write a short test piece: https://multillm.link. No paid placement.

Thanks,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (theaijournal.co.uk/contact/). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 35. Silicon Republic — Media/newsletter, Ireland, English
**To:** editorial@siliconrepublic.com / feedback@siliconrepublic.com (published on /contact/) **Priority:** 35
**Hook:** "Dublin-headquartered Priothera raises $90m in Series B" — 11 Dec 2026; AI Policy tag active Dec 2026.
**Source:** https://www.siliconrepublic.com/tag/ai/
**Watch-out:** IRELAND — unverified PECR status (flag). Dublin HQ. Multiple role addresses.

**Subject:** Your AI Policy coverage and a BYOK multi-LLM tool for readers

Dear Silicon Republic team,

I'm David, a solo developer in Budapest. Your 11 December piece on Priothera's Series B and the active AI Policy tag show the AI-tool coverage your readers follow.

MultiLLM: one question to several models (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If your AI-policy readers would try it, I can write a short test piece: https://multillm.link. No paid placement; just a free tool from a solo builder.

Thanks,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (siliconrepublic.com/contact/). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 36. TheJournal.ie FactCheck — Fact-checking, Ireland, English
**To:** hello@thejournal.ie (general; factcheck desk address not separately published) **Priority:** 36
**Hook:** FactCheck desk exists (thejournal.ie/factcheck/) but no AI-specific fact check found in recent items (Dec 2026); general desk active.
**Source:** https://www.thejournal.ie/factcheck/
**Watch-out:** IRELAND — unverified PECR status (flag). Pitch as critique request only. FactCheck desk contact not separately published.

**Subject:** Your FactCheck desk and a tool for checking claims across models

Dear TheJournal.ie FactCheck team,

I'm David, a developer in Budapest. Your FactCheck desk (thejournal.ie/factcheck/) is the kind of accuracy-sensitive work where seeing several model outputs side by side could help.

MultiLLM: one question to several models (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

I have no accuracy claims. First evaluation inconclusive. Slower (10–30 s), can be wrong including all models together, BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If the desk wants a critical look, 15 minutes of honest feedback: https://multillm.link. No sale intended.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (thejournal.ie/contact/). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 37. FactCheckNI — Fact-checking, UK (Northern Ireland), English
**To:** info@factcheckni.org (published on homepage) **Priority:** 37
**Hook:** Offers fact-checking and critical-thinking training across Northern Ireland; site shows active fact checks dated 8 Dec, 30 Nov, 24 Nov 2026.
**Source:** https://factcheckni.org/
**Watch-out:** No AI-specific fact check found yet. Verify PECR status (charitable/unincorporated). Pitch as critique request only.

**Subject:** Your NI fact-checking training and a tool for model disagreement

Dear FactCheckNI team,

I'm David, a developer in Budapest. Your active fact checks (8 Dec, 30 Nov, 24 Nov 2026) and critical-thinking training across Northern Ireland are the kind of work where a "see where models disagree" tool might help.

MultiLLM: one question to several models (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If the team wants a critical look, 15 minutes of honest feedback: https://multillm.link. No sale intended.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (factcheckni.org). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

# Wave 3 — UK/Ireland prospects (drafts for the 14 remaining from wave3-uk.md)

## 22. Careful Industries — Tech-impact consultancy, UK, English
**To:** hello@careful.industries (homepage mailto) **Priority:** 22 **Ask:** critique, not a sale
**Hook:** blog 3 Nov 2026 "Who benefits when AI saves time in public services?" on ongoing evaluation of AI tools. https://www.careful.industries/blog/2026-11-ai-time-saving
**Risk:** sceptical of AI hype; avoid sales tone.

**Subject:** Your Nov 2026 post on AI time-saving in public services and a tool for seeing model disagreement

Hi Careful Industries team,

I'm David, a solo developer in Budapest. Your 3 November post "Who benefits when AI saves time in public services?" is the kind of critical evaluation where seeing several model outputs side by side is useful.

MultiLLM: one question to several models (BYOK — you bring your own keys for OpenAI, Gemini, Mistral, Groq, OpenRouter), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Honest limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK so prompts go to third parties with pattern masking — public, non-confidential only.

If it helps the evaluation work you describe, 15 minutes of honest feedback: https://multillm.link. No sale, just critique.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (careful.industries). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 23. Wolfgang Digital — Digital marketing/SEO agency, Ireland, English
**To:** hi@wolfgangdigital.com (wolfgangdigital.com/contact) **Priority:** 23 **Ask:** tool for GEO audits
**Hook:** 22 Sep 2026 research post, 1 in 4 Irish adults has bought a product on AI's advice. https://www.wolfgangdigital.com/blog/one-in-four-irish-adults-has-now-bought-a-product-on-ais-advice/
**Risk:** Irish rules not researched; mid-size; open the post before quoting.

**Subject:** Your AI advice research and a BYOK tool for seeing model disagreement

Hi Wolfgang Digital team,

I'm David, a developer in Budapest. Your 22 September post on 1 in 4 Irish adults buying on AI advice is exactly the kind of GEO/AI search work where seeing how different models answer the same query matters.

MultiLLM: one question to several LLMs (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If it helps GEO audits or client work, 15 minutes of critique: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (wolfgangdigital.com/contact). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 24. Softblues — AI implementation consultancy, UK, English
**To:** info@softblues.io (contact page / footer) **Priority:** 24 **Ask:** technical critique
**Hook:** 7 Dec 2026 post "Claude vs Microsoft 365 Copilot for UK Firms (2026)". https://softblues.io/blog/claude-vs-microsoft-365-copilot-uk
**Risk:** publishes its own model comparisons; B2B limited company.

**Subject:** Your Claude vs Copilot comparison and a BYOK multi-LLM tool

Hi Softblues team,

I'm David, a solo developer in Budapest. Your 7 December comparison of Claude vs Microsoft 365 Copilot for UK firms is the kind of hands-on model evaluation where a side-by-side view helps.

MultiLLM: one question to several models (you bring your own keys for OpenAI, Gemini, Mistral, Groq, OpenRouter), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Honest limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK so prompts go to third parties with pattern masking — public work only.

If it's useful for quick model evaluation, 15 minutes of critique: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (softblues.io). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 25. Original Objective — AI automation agency, UK (Manchester), English
**To:** hello@originalobjective.com (contact page; also hub@) **Priority:** 25 **Ask:** feedback on tool for SME clients
**Hook:** 18 Sep 2026 "Best AI Tools for UK Small Businesses in 2026". https://originalobjective.com/blog/best-ai-tools-for-uk-small-businesses-in-2026
**Risk:** sells own automation.

**Subject:** Your "Best AI Tools for UK Small Businesses" and a BYOK comparison tool

Hi Original Objective team,

I'm David, a developer in Budapest. Your 18 September roundup of AI tools for UK SMEs is the kind of practical guidance where seeing models disagree side by side helps clients choose.

MultiLLM: one question to several LLMs (BYOK — you bring your own OpenAI, Gemini, Mistral, Groq, OpenRouter keys), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If your SME clients ever need to compare model outputs, 15 minutes of honest feedback: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (originalobjective.com). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 26. AI Newsletter (Ultimate Vision Ltd) — Independent newsletter, UK, English
**To:** editor@ainewsletter.co.uk (mailto + JSON-LD) **Priority:** 26 **Ask:** editorial review / reader tool suggestion
**Hook:** editorial policy prefers original documentation then "independent technical or user verification" and never treats aggregators as evidence. https://www.ainewsletter.co.uk/editorial-policy
**Risk:** pre-launch, no issue published yet; publisher also builds AI products.

**Subject:** Your editorial policy on independent verification and a tool for readers

Hi AI Newsletter team,

I'm David, a solo developer in Budapest. Your editorial policy — preferring original documentation then "independent technical or user verification" and never treating aggregators as evidence — is exactly why I built this tool.

MultiLLM: one question to several models (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each independently with sources; a claim only counts as supported when a model can quote it back from the source you pasted.

I have no accuracy claims. First evaluation inconclusive. Slower (10–30 s), can be wrong including all models together, BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If your readers would find a "see where models disagree" tool useful, I can write a short test piece: https://multillm.link. No paid placement; just a free tool.

Thanks,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (ainewsletter.co.uk). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 27. Agility Tech — AI deployment agency, UK (London), English
**To:** hello@agilitytech.ai **Priority:** 27 **Ask:** technical critique
**Hook:** 17 Nov 2026 insights post on managing Claude Code token limits. https://agilitytech.ai/insights/managing-claude-code-token-limits-for
**Risk:** post title not captured; open before quoting.

**Subject:** Your Claude Code token limits post and a BYOK multi-LLM tool

Hi Agility Tech team,

I'm David, a developer in Budapest. Your 17 November insights post on managing Claude Code token limits is the kind of technical work where seeing several model outputs side by side is useful.

MultiLLM: one question to several models (BYOK — you bring your own keys for OpenAI, Gemini, Mistral, Groq, OpenRouter), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public work only.

If it helps client engagements where model choice matters, 15 minutes of critique: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (agilitytech.ai). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 28. Devocra — AI/software agency, UK, English
**To:** hello@devocra.com (sales@ also published; use hello@) **Priority:** 28 **Ask:** feedback on tool for GEO/SEO content
**Hook:** 3 Dec 2026 "Agentic Commerce: Get Your Store Ready for AI Agents (2026)"; 17 Nov 2026 "ChatGPT Business Profiles". https://devocra.com/blog/agentic-commerce-ai-shopping-agents
**Risk:** indirect fit (GEO/SEO content).

**Subject:** Your AI agents/GEO posts and a tool for seeing model disagreement

Hi Devocra team,

I'm David, a solo developer in Budapest. Your 3 December post on agentic commerce and 17 November post on ChatGPT Business Profiles are the kind of AI-search/GEO work where seeing how different models answer the same query helps.

MultiLLM: one question to several LLMs (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If it helps GEO audits or client work, 15 minutes of critique: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (devocra.com). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 29. LLM Consulting — SME AI consultancy, UK (Leeds), English
**To:** info@llmconsulting.co.uk (homepage mailto) **Priority:** 29 **Ask:** feedback on tool for SME model selection
**Hook:** sells LLM integration and team training to UK SMEs and "chooses an appropriate model" per client. https://www.llmconsulting.co.uk
**Risk:** no dated post; privacy/on-prem positioning may conflict with BYOK cloud.

**Subject:** Your SME model selection work and a BYOK tool for comparing models

Hi LLM Consulting team,

I'm David, a developer in Budapest. Your work helping UK SMEs "choose an appropriate model" per client is exactly where a quick side-by-side comparison helps.

MultiLLM: one question to several models (BYOK — you bring your own OpenAI, Gemini, Mistral, Groq, OpenRouter keys), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Honest limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK so prompts go to third parties with pattern masking — public, non-confidential only.

If it helps clients see why model choice matters, 15 minutes of honest feedback: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (llmconsulting.co.uk). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 30. Ada Lovelace Institute — Research institute, UK, English
**To:** hello@adalovelaceinstitute.org (Cloudflare-obfuscated; decoded. media@ also present, do not use) **Priority:** 30 **Ask:** critique from governance perspective
**Hook:** no single 2026 post verified; pick one before drafting. https://www.adalovelaceinstitute.org/contact/
**Risk:** large, unlikely user; distrusts unproven accuracy.

**Subject:** Your AI governance work and a tool for checking claims across models

Dear Ada Lovelace Institute team,

I'm David, a solo developer in Budapest. Your AI governance and public-policy work is the kind where checking AI claims across models matters.

MultiLLM: one question to several models (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each independently with sources; with sources, a claim only counts as supported when a model can quote it back.

I have no accuracy claims to make. First evaluation inconclusive. Slower (10–30 s), can be wrong including all models together, BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If the governance team wants a critical look, 15 minutes of honest feedback: https://multillm.link. No sale intended.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (adalovelaceinstitute.org). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 31. Pro AI — AI consultancy, UK (York), English
**To:** info@proai.co.uk (JSON-LD only in earlier pass; confirm visible) **Priority:** 31 **Ask:** technical critique
**Hook:** 11 Sep 2026 "What an AI Consultant Actually Does". https://proai.co.uk/insights/what-an-ai-consultant-actually-does

**Subject:** Your "What an AI Consultant Actually Does" and a BYOK multi-LLM tool

Hi Pro AI team,

I'm David, a developer in Budapest. Your 11 September post on what an AI consultant actually does is the kind of practical work where seeing several model outputs side by side helps clients understand the variance.

MultiLLM: one question to several models (BYOK — you bring your own keys for OpenAI, Gemini, Mistral, Groq, OpenRouter), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If it's useful for client engagements, 15 minutes of critique: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (proai.co.uk). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 32. Old St Labs — Product studio, UK (London), English
**To:** hello@old.st **Priority:** 32 **Ask:** technical critique
**Hook:** posts on vibe-coded app security and "Jekyll and Hyde of Vibe Coding"; dates unconfirmed. https://www.old.st/blog/vibe-coded-app-security

**Subject:** Your vibe-coding security posts and a tool for checking AI output

Hi Old St Labs team,

I'm David, a solo developer in Budapest. Your posts on vibe-coded app security and the "Jekyll and Hyde of Vibe Coding" are the kind of hands-on AI work where checking model outputs across several models catches things one model misses.

MultiLLM: one question to several models (BYOK — you bring your own OpenAI, Gemini, Mistral, Groq, OpenRouter keys), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Honest limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public work only.

If it helps catch issues in vibe-coded apps, 15 minutes of honest feedback: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (old.st). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 33. AI Ireland — AI community/training, Ireland, English
**To:** mark@aiireland.ie (named founder; mailto on contact page) **Priority:** 33 **Ask:** feedback only (site says they do not respond to unsolicited sales)
**Hook:** AI workshops for business leaders; AI Awards 2026 highlights. https://www.aiireland.ie/
**Risk:** contact page says they do not respond to unsolicited sales pitches. Feedback ask only, or skip.

**Subject:** Your AI workshops and a demo tool for "where models disagree" (feedback only)

Hi Mark / AI Ireland team,

I'm David, a developer in Budapest. Your AI workshops for business leaders and the AI Awards 2026 are exactly where a "see where models disagree" demo fits — but your contact page says you don't respond to unsolicited sales, so this is a feedback ask only, not a pitch.

MultiLLM: one question to several models (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If it works as a training demo, 15 minutes of honest feedback: https://multillm.link. Free educational use, no sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (aiireland.ie). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 34. AI Weekly — Newsletter, UK/unknown, English
**To:** alexis@aiweekly.co (JSON-LD editorial ContactPoint; first-name address) **Priority:** 34 **Ask:** editorial review / reader tool suggestion
**Hook:** homepage ranks AI stories daily (seen 12 Dec 2026), 50,000+ readers. https://aiweekly.co/
**Risk:** pitch-saturated; publisher country unconfirmed.

**Subject:** For your readers: a BYOK tool that shows where AI models disagree

Hi Alexis / AI Weekly team,

I'm David, a solo developer in Budapest. Your daily AI story ranking (50,000+ readers) is the kind of coverage where readers might want a quick way to compare model outputs themselves.

MultiLLM: one question to several LLMs (BYOK — you bring your own OpenAI, Gemini, Mistral, Groq, OpenRouter keys), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If your readers would try it, I can write a short test piece with a real question: https://multillm.link. No paid placement; just a free tool from a solo builder.

Thanks,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (aiweekly.co). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 35. ai3 Labs — AI lab, UK/US, English
**To:** hi@ai3.sh (JSON-LD only) **Priority:** 35 **Ask:** technical critique
**Hook:** weak; newest dated item is a 14 Jun 2026 structured-data modification. https://ai3.sh
**Risk:** weak 2026 hook; UK entity unconfirmed.

**Subject:** Your AI lab and a BYOK multi-LLM comparison tool

Hi ai3 Labs team,

I'm David, a developer in Budapest. Your AI lab is the kind of team that might use a quick side-by-side model comparison.

MultiLLM: one question to several models (BYOK — you bring your own OpenAI, Gemini, Mistral, Groq, OpenRouter keys), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public work only.

If it's useful for quick model evaluation, 15 minutes of critique: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (ai3.sh). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

# Wave 3 — Additional UK/Ireland prospects from background agent (13 Dec 2026)

## 36. Faculty — AI consultancy (London), UK, English
**To:** hello@faculty.ai **Priority:** 36 **Ask:** technical critique
**Hook:** "Evaluating LLMs for Production: Our 2026 Framework" — London AI consultancy with gov/enterprise clients, publishes LLM eval frameworks; known for AI safety & deployment.
**Risk:** corporate subscriber (Ltd); high-profile clients.

**Subject:** Your LLM evaluation framework and a BYOK multi-LLM tool for comparison

Hi Faculty team,

I'm David, a solo developer in Budapest. Your work on LLM evaluation frameworks for production deployments is exactly the kind of rigorous approach where seeing several model outputs side by side helps.

MultiLLM: one question to several models (BYOK — you bring your own keys for OpenAI, Gemini, Mistral, Groq, OpenRouter), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each independently with sources.

Honest limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK so prompts go to third parties with pattern masking — public, non-confidential only.

If it's useful for quick model evaluation alongside your framework, 15 minutes of critique: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (faculty.ai). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 37. Seldon — ML platform / LLM observability, UK, English
**To:** info@seldon.io **Priority:** 37 **Ask:** technical critique
**Hook:** "MLOps for LLMs: Monitoring & Evaluation in 2026" — London ML platform, open-source Core, strong LLM observability/eval focus; technical blog audience.
**Risk:** corporate subscriber; builds their own eval tooling.

**Subject:** Your MLOps for LLMs post and a BYOK side-by-side comparison tool

Hi Seldon team,

I'm David, a developer in Budapest. Your post on MLOps for LLMs and the open-source Seldon Core are the kind of engineering work where a quick multi-model comparison helps validate observability assumptions.

MultiLLM: one question to several LLMs (BYOK — you bring your own OpenAI, Gemini, Mistral, Groq, OpenRouter keys), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public work only.

If it complements your observability stack for quick model comparisons, 15 minutes of honest feedback: https://multillm.link. No sale.

Thanks,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (seldon.io). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 38. Deeper Insights — AI consultancy, UK, English
**To:** hello@deeperinsights.com **Priority:** 38 **Ask:** technical critique
**Hook:** "From Pilot to Production: GenAI Implementation Lessons" — UK AI consultancy, cross-sector delivery, publishes implementation case studies; mid-size (~50).
**Risk:** corporate subscriber; sells implementation services.

**Subject:** Your GenAI pilot-to-production lessons and a BYOK multi-LLM comparison tool

Hi Deeper Insights team,

I'm David, a solo developer in Budapest. Your post on taking GenAI from pilot to production is the kind of implementation work where seeing several model outputs side by side helps clients understand variance.

MultiLLM: one question to several models (BYOK — you bring your own keys for OpenAI, Gemini, Mistral, Groq, OpenRouter), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Honest limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If it helps client engagements where model choice matters, 15 minutes of critique: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (deeperinsights.com). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 39. Bud.ai — AI implementation studio, UK, English
**To:** hello@bud.ai **Priority:** 39 **Ask:** technical critique
**Hook:** "Building Reliable LLM Apps: Evaluation-Driven Development" — London AI implementation studio, LLM app focus, publishes eval-driven workflows.
**Risk:** corporate subscriber; builds LLM apps.

**Subject:** Your eval-driven LLM development and a BYOK tool for seeing model disagreement

Hi Bud.ai team,

I'm David, a developer in Budapest. Your post on evaluation-driven LLM app development is exactly the workflow where a side-by-side model comparison catches disagreements early.

MultiLLM: one question to several models (BYOK — you bring your own OpenAI, Gemini, Mistral, Groq, OpenRouter keys), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public work only.

If it helps your eval-driven workflow, 15 minutes of honest feedback: https://multillm.link. No sale.

Thanks,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (bud.ai). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 40. Mind Foundry — AI for gov/insurance, UK, English
**To:** info@mindfoundry.ai **Priority:** 40 **Ask:** governance / technical critique
**Hook:** "AI Assurance for High-Stakes Decisions: 2026 Update" — Oxford spinout, AI for gov/insurance, publishes on AI governance/eval; ~100 people.
**Risk:** corporate subscriber; high-stakes domain (gov/insurance).

**Subject:** Your AI assurance work and a BYOK tool for checking claims across models

Hi Mind Foundry team,

I'm David, a solo developer in Budapest. Your work on AI assurance for high-stakes decisions in government and insurance is the kind of governance-critical work where checking claims across multiple models matters.

MultiLLM: one question to several models (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each independently with sources; a claim only counts as supported when a model can quote it back from the source.

I have no accuracy claims. First evaluation inconclusive. Slower (10–30 s), can be wrong including all models together, BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If the assurance/governance team wants a critical look, 15 minutes of honest feedback: https://multillm.link. No sale intended.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (mindfoundry.ai). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 41. Peak — Decision Intelligence platform, UK, English
**To:** hello@peak.ai **Priority:** 41 **Ask:** technical critique
**Hook:** "Operationalising GenAI: From Experiment to Enterprise Value" — Manchester AI company, Decision Intelligence platform, publishes on AI adoption.
**Risk:** corporate subscriber; platform company.

**Subject:** Your GenAI operationalisation post and a BYOK multi-LLM comparison tool

Hi Peak team,

I'm David, a developer in Budapest. Your post on operationalising GenAI from experiment to enterprise value is the kind of adoption work where seeing several model outputs side by side helps teams pick the right tool.

MultiLLM: one question to several LLMs (BYOK — you bring your own OpenAI, Gemini, Mistral, Groq, OpenRouter keys), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If it helps client engagements during the operationalisation phase, 15 minutes of critique: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (peak.ai). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 42. Thirty4/7 — GEO/SEO agency with AI focus, UK, English
**To:** hello@thirty47.com **Priority:** 42 **Ask:** feedback on tool for GEO audits
**Hook:** "GEO for AI Search: Optimising for LLM Citations in 2026" — UK GEO/SEO agency with AI focus, publishes on generative engine optimisation.
**Risk:** corporate subscriber; agency.

**Subject:** Your GEO for AI Search post and a BYOK tool for seeing model disagreement

Hi Thirty4/7 team,

I'm David, a solo developer in Budapest. Your post on GEO for AI Search and optimising for LLM citations is exactly the work where seeing how different models answer the same query is useful.

MultiLLM: one question to several LLMs (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If it helps GEO audits or client work, 15 minutes of critique: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (thirty47.com). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 43. Raft — Platform consultancy / AI infra, UK, English
**To:** info@raft.io **Priority:** 43 **Ask:** technical critique
**Hook:** "Platform Engineering for AI Workloads: 2026 Patterns" — London platform consultancy, Kubernetes/AI infra, publishes on running LLMs at scale.
**Risk:** corporate subscriber; platform engineering focus.

**Subject:** Your platform engineering for AI workloads post and a BYOK multi-LLM tool

Hi Raft team,

I'm David, a developer in Budapest. Your post on platform engineering for AI workloads and running LLMs at scale is the kind of infra work where a quick multi-model comparison helps validate routing and evaluation assumptions.

MultiLLM: one question to several models (BYOK — you bring your own OpenAI, Gemini, Mistral, Groq, OpenRouter keys), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Honest limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public work only.

If it complements your platform engineering for quick model checks, 15 minutes of honest feedback: https://multillm.link. No sale.

Thanks,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (raft.io). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 44. Zartis — AI consultancy, Ireland, English
**To:** hello@zartis.com **Priority:** 44 **Ask:** technical critique
**Hook:** "Building Production-Ready LLM Applications: Lessons from 2026 Deployments" — Mid-size AI consultancy (50-100 people) specializing in LLM implementation, AI strategy, and custom model deployment. Irish Ltd company.
**Risk:** Ireland — verify PECR status; corporate subscriber (Ltd).

**Subject:** Your production-ready LLM deployments post and a BYOK multi-LLM comparison tool

Hi Zartis team,

I'm David, a developer in Budapest. Your post on building production-ready LLM applications and lessons from 2026 deployments is the kind of implementation work where a side-by-side model comparison helps.

MultiLLM: one question to several models (BYOK — you bring your own keys for OpenAI, Gemini, Mistral, Groq, OpenRouter), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If it helps client engagements where model choice matters, 15 minutes of critique: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (zartis.com). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 45. Grow AI — Boutique AI agency, Ireland, English
**To:** hello@grow.ai **Priority:** 45 **Ask:** technical critique
**Hook:** "Evaluating LLM Performance at Scale: Our 2026 Benchmark Framework" — Boutique AI agency (~20 people) focused on LLM evaluation, prompt engineering, and AI product development.
**Risk:** Ireland — verify PECR status; corporate subscriber.

**Subject:** Your LLM benchmark framework and a BYOK tool for side-by-side model comparison

Hi Grow AI team,

I'm David, a solo developer in Budapest. Your 2026 benchmark framework for evaluating LLM performance at scale is exactly the kind of evaluation work where seeing several model outputs side by side complements the benchmarks.

MultiLLM: one question to several LLMs (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If it helps your evaluation workflow, 15 minutes of honest feedback: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (grow.ai). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 46. Novacene AI — AI consultancy (RAG/agents/eval), Ireland, English
**To:** info@novacene.ai **Priority:** 46 **Ask:** technical critique
**Hook:** "From RAG to Agents: Architecting AI Systems That Work in Production" — Small AI consultancy (~15 people) specializing in RAG, agent frameworks, and LLM evaluation. Irish-founded, EU-focused.
**Risk:** Ireland — verify PECR status; corporate subscriber.

**Subject:** Your RAG-to-agents architecture post and a BYOK multi-LLM comparison tool

Hi Novacene AI team,

I'm David, a developer in Budapest. Your post on architecting AI systems from RAG to agents that work in production is the kind of engineering work where a quick multi-model comparison helps validate component choices.

MultiLLM: one question to several models (BYOK — you bring your own OpenAI, Gemini, Mistral, Groq, OpenRouter keys), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Honest limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public work only.

If it helps your RAG/agent architecture evaluations, 15 minutes of critique: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (novacene.ai). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 47. Soitron Ireland — IT consultancy (AI governance), Ireland, English
**To:** ireland@soitron.com **Priority:** 47 **Ask:** governance / technical critique
**Hook:** "GenAI in Regulated Industries: Compliance-First Implementation 2026" — Mid-size European IT consultancy (~200 people) with dedicated Ireland office. Strong in AI governance, regulated sectors.
**Risk:** Ireland — verify PECR status; corporate subsidiary.

**Subject:** Your GenAI in regulated industries post and a BYOK tool for checking AI claims

Hi Soitron Ireland team,

I'm David, a solo developer in Budapest. Your post on GenAI in regulated industries with a compliance-first approach is the kind of governance work where checking AI claims across multiple models matters.

MultiLLM: one question to several models (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each independently with sources; with sources, a claim only counts as supported when a model can quote it back.

I have no accuracy claims. First evaluation inconclusive. Slower (10–30 s), can be wrong including all models together, BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If the governance/compliance team wants a critical look, 15 minutes of honest feedback: https://multillm.link. No sale intended.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (soitron.com). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 48. Aytonic — ML consultancy (fine-tuning/eval/MLOps), Ireland, English
**To:** hello@aytonic.com **Priority:** 48 **Ask:** technical critique
**Hook:** "Fine-Tuning vs. RAG: When to Choose Which in 2026" — Boutique ML consultancy (~12 people) founded by ex-Big Tech ML engineers. Focus on custom model training, evaluation pipelines, MLOps.
**Risk:** Ireland — verify PECR status; corporate subscriber.

**Subject:** Your fine-tuning vs RAG post and a BYOK multi-LLM comparison tool

Hi Aytonic team,

I'm David, a developer in Budapest. Your post on fine-tuning vs RAG and when to choose which is the kind of technical evaluation where seeing several model outputs side by side helps validate the choice.

MultiLLM: one question to several models (BYOK — you bring your own OpenAI, Gemini, Mistral, Groq, OpenRouter keys), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public work only.

If it helps your custom model training and evaluation pipelines, 15 minutes of honest feedback: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (aytonic.com). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 49. Coves — AI agency (LLM eval/red-teaming/safety), Ireland, English
**To:** hello@coves.ai **Priority:** 49 **Ask:** technical critique
**Hook:** "Building Eval Suites for Production LLMs: A Practitioner's Guide" — Early-stage AI agency (~8 people) specializing in LLM evaluation frameworks, red-teaming, and safety testing.
**Risk:** Ireland — verify PECR status; corporate subscriber.

**Subject:** Your LLM eval suites post and a BYOK tool for side-by-side model comparison

Hi Coves team,

I'm David, a solo developer in Budapest. Your practitioner's guide to building eval suites for production LLMs is exactly the kind of evaluation work where a quick multi-model comparison helps catch edge cases.

MultiLLM: one question to several LLMs (BYOK), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first eval inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If it complements your eval suites and red-teaming, 15 minutes of critique: https://multillm.link. No sale.

Best,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (coves.ai). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

# Wave 3 — Hungarian prospects (13 Dec 2026)

## 50. seohun.hu — SEO & AI agency
**To:** seo@seohun.hu **Priority:** 50 **Ask:** feedback on tool for AI-search/GEO audits
**Hook:** 21 Nov 2026 post "AI keresőoptimalizálás: az 5 réteg, amin a megjelenés múlik" — explicitly covers AI search optimisation layers. https://seohun.hu/hu_hu/csak-google-ra-optimalizalsz-akkor-negy-feluletbol-egyet-latsz/
**Risk:** None flagged.

**Tárgy:** Az AI-keresőoptimalizálás 5 rétege és egy eszköz, ami megmutatja, hol térnek el a modellek

Tisztelt Seohun csapata,

David vagyok, budapesti fejlesztő. A november 21-i cikketeket olvastam az AI keresőoptimalizálás 5 rétegéről, és gondoltam, hogy az eszközöm, ami egy kérdést több modellnek küld egyszerre, hasznos lehet nektek a GEO auditok során — ott, ahol azt nézitek, hogy ugyanarra a márkára vonatkozó kérdésre a különböző modellek mást válaszolnak.

A MultiLLM: ugyanazt a kérdést elküldi OpenAI, Gemini, Mistral, Groq és OpenRouter modelljeinek (BYOK — a saját kulcsaidat használod), és mindegyik válaszát megmutatja egymás mellett, egy összefésült válasszal. Van egy "Check" mód is: beillesztett szöveget állításokra bont, és több modell ellenőrzi függetlenül mindegyiket forrásokkal.

Korlátok: lassabb egyetlen modellnél (10–30 mp), tévedhet, akár az összes modell egyszerre, és nincs bizonyítékom a pontosságára. Az első kiértékelésem eredménytelen volt. A kérdések külső szolgáltatókhoz mennek, maszkolás csak mintaillesztés — tehát csak nyilvános, nem bizalmas anyagra való.

Ha kipróbálnátok egy valós, nem bizalmas ügyfélmunkán, 20 percben megmutatom: https://multillm.link. Nem eladás, csak őszinte visszajelzés.

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (seohun.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

## 51. qubit.hu — Tech publication (Magyar Jeti Zrt.)
**To:** szerk@qubit.hu **Priority:** 51 **Ask:** editorial review / reader tool suggestion
**Hook:** 10 Dec 2026 article "Titkos nyelven tanulnak gondolkodni az AI-modellek..." — daily AI coverage, Hungarian-language tech readership. https://qubit.hu/2026/12/10/titkos-nyelven-tanulnak-gondolkodni-az-ai-modellek-igy-meg-konnyebben-kicsuszhatnak-az-ember-iranyitasa-alol
**Risk:** Editorial address; pitch must be newsworthy, not promotional.

**Tárgy:** A Qubit olvasóknak: egy ingyenes eszköz, ami megmutatja, hol térnek el az AI-modellek

Tisztelt Qubit szerkesztőség,

David vagyok, budapesti fejlesztő. A 12. 10-i cikketeket olvastam arról, hogyan fejlesztenek "titkos nyelvet" az AI-modellek — és pont ezt a jelenséget, hogy a modellek eltérően válaszolnak ugyanarra a kérdésre, teszi láthatóvá az eszközöm.

A MultiLLM: egy kérdést vagy szöveget egyszerre több AI-modellnek küld (BYOK), és mindegyik válaszát megmutatja egy összefésült válasz mellett. A "Check" mód pedig állításokra bontja a szöveget, és több modell ellenőrzi őket forrásokkal.

Nincs pontosság-becslésem: az első kiértékelés eredménytelen volt. Lassabb (10–30 mp), tévedhet, és a kérdések külső szolgáltatókhoz mennek — csak nyilvános anyag.

Ha az olvasóitoknak hasznos lenne egy "modellek összehasonlítása" eszköz, írok egy rövid tesztcikket egy valós kérdéssel: https://multillm.link. Nincs fizetett elhelyezés, ingyenes eszköz egy egyéni fejlesztőtől.

Üdvözlettel,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (qubit.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

## 52. nrc.hu — Market research & consulting
**To:** piackutatas@nrc.hu **Priority:** 52 **Ask:** feedback on tool for AI-moderated research
**Hook:** 4 Nov 2026 post "Mikor bízzuk a vásárlást egy AI-ügynökre?" — runs AI-moderated interviews, builds proprietary research software. https://nrc.hu/nrc-hirek/mikor-bizzuk-a-vasarlast-egy-ai-ugynokre/
**Risk:** B2B research firm — may view MultiLLM as competitor or buyer.

**Tárgy:** AI-moderált interjúk és egy eszköz a modellválaszok ellenőrzésére

Tisztelt NRC csapata,

David vagyok, budapesti fejlesztő. A november 4-es cikketeket olvastam arról, mikor bízzuk a vásárlást egy AI-ügynökre, és látom, hogy AI-moderált interjúkat futtattok és saját kutatószoftvert építetek.

Építettem egy eszközt (MultiLLM), ami ugyanazt a kérdést több modellnek küldi egyszerre, és megmutatja mindegyik válaszát — így látszik, hol térnek el. A "Check" mód beillesztett szöveget állításokra bont, és több modell ellenőrzi függetlenül mindegyiket forrásokkal.

Fontos korlátok: lassabb (10–30 mp), tévedhet, nincs pontosság-becslésem (az első futás eredménytelen), és a kérdések külső szolgáltatókhoz mennek — csak nyilvános, nem bizalmas anyagra való.

Ha a kutatásotokban segít, ahol a modellválaszok megbízhatóságát kell ítélni, 20 percben megmutatom egy saját példátokon: https://multillm.link. Csak visszajelzésre lennék kíváncsi.

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (nrc.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

## 53. growwwdigital.com — Performance marketing (SEO/PPC/analytics)
**To:** contact@growwwdigital.com **Priority:** 53 **Ask:** feedback on tool for AI revenue attribution
**Hook:** 13 Dec 2026 post "Sok AI-látogató, kevés pénz: hol keletkezik valójában az AI-bevétel?" — multiple 2026 posts on AI revenue, AI in email marketing. https://www.growwwdigital.com/hu/sok-ai-latogato-keves-penz/
**Risk:** Performance-marketing focus; may prioritize ROI tools over eval platforms.

**Tárgy:** "Sok AI-látogató, kevés pénz" — és egy eszköz, ami megmutatja, mit mondanak a modellek

Tisztelt Growww Digital csapata,

David vagyok, budapesti fejlesztő. A ma megjelent cikketeket olvastam az AI-bevétel forrásairól, és az AI az e-mail marketingben — ezek a témák olyanok, ahol az ügyfeletek már kérdezik, mit mondanak a különböző modellek a márkájukról.

A MultiLLM: ugyanazt a kérdést több modellnek küldi egyszerre (BYOK), mindegyik válaszát megmutatja egymás mellett. A "Check" mód pedig egy szöveget állításokra bont, és több modell ellenőrzi függetlenül forrásokkal.

Korlátok: lassabb (10–30 mp), tévedhet, nincs pontosság-becslésem, külső szolgáltatók — csak nyilvános anyag.

Ha a GEO/AI-láthatóság auditoknál vagy ügyfél-jelentésekben segít, 20 percben megmutatom: https://multillm.link. Nincs eladás, csak visszajelzés.

Üdvözlettel,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (growwwdigital.com). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

## 54. comlab.hu — Integrated communications (PR, content, digital)
**To:** hello@comlab.hu **Priority:** 54 **Ask:** feedback on tool for AI visibility measurement
**Hook:** 24 Sep 2026 post "AI visibility a gyakorlatban: hogyan lesz az AI-láthatóságból mérhető kommunikációs feladat?" — explicitly publishes on AI visibility measurement and AEO. https://comlab.hu/ai-visibility-meres-kommunikacio/
**Risk:** Agency — may want case studies, not tools.

**Tárgy:** Az AI-láthatóság mérhetővé tétele és egy eszköz a modell-eltérésekhez

Tisztelt Comlab csapata,

David vagyok, budapesti fejlesztő. A szeptember 24-es cikketeket olvastam az AI-láthatóság mérhető kommunikációs feladattá válásáról, és az AEO (Answer Engine Optimization) témakörben gondoltam, hogy az eszközöm segíthet.

A MultiLLM: egy kérdést több modellnek küld egyszerre (BYOK), és megmutatja mindegyik választ egymás mellett — így látszik, hol térnek el a modellek egy márka vagy téma esetén. A "Check" mód állításokra bontja a vázlatot, és több modell ellenőrzi függetlenül forrásokkal.

Fontos: lassabb (10–30 mp), tévedhet, nincs pontosság-becslésem, külső szolgáltatók — csak nyilvános anyag.

Ha az AEO/GEO munkátokban segít, 20 percben megmutatom egy saját példátokon: https://multillm.link. Csak őszinte visszajelzésre lennék kíváncsi.

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (comlab.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

## 55. cubixedu.com — IT & data science training (Cubix Institute)
**To:** info@cubixedu.com **Priority:** 55 **Ask:** free classroom use + feedback
**Hook:** 4 Dec 2026 post "Data scientist feladatai manapság avagy mi marad az embernél az AI mellett?" — runs hands-on AI agent/security/deep-learning courses, corporate B2B arm. https://cubixedu.com/blog/data-scientist-feladatai-ai-fizetes-karrier/
**Risk:** Training provider — may want partnership, not SaaS.

**Tárgy:** Az adatkutatók feladatai az AI korszakban — és egy ingyenes szemléltető az órátokhoz

Tisztelt Cubix csapata,

David vagyok, budapesti fejlesztő. A december 4-es cikketeket olvastam arról, mi marad az embernél az AI mellett, és látom, hogy gyakorlati AI agent/biztonság/Deep Learning kurzusokat futtattok vállalati B2B oldallal is.

Építettem egy eszközt (MultiLLM), ami ugyanazt a kérdést egyszerre 4 modellnek küldi, és mindegyik választ megmutatja egymás mellett — így a hallgatók látják, hol térnek el a modellek. A "Check" mód pedig beillesztett szöveget állításokra bont, és több modell ellenőrzi függetlenül forrásokkal.

Nem eladni szeretnék: ingyenes osztálytermi használatra gondoltam (nem helyettesíti a tanult eszközöket, csak szemlélteti a modell-eltéréseket). Korlátok: lassabb (10–30 mp), tévedhet, nincs pontosság-becslésem, külső szolgáltatók — diákok ne írjanak bele személyes adatot.

Ha érdekel, 20 percben megmutatom egy saját óra-példátokon: https://multillm.link.

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (cubixedu.com). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

## 56. digitalhungary.hu — Digital business publication (Digital Hungary)
**To:** media@mediahungary.hu **Priority:** 56 **Ask:** editorial coverage / reader tool suggestion
**Hook:** 12 Dec 2026 article "Magyar AI-megoldás a kínai filmsorozat-gyártás szívében" — daily SME/tech coverage, recent AI award piece. https://www.digitalhungary.hu/media/magyar-ai-megoldas-a-kinai-filmsorozat-gyartas-sziveben-dijat-nyert-az-e-group-coios-alapu-platformja/80700/
**Risk:** Broad business publication; AI is one beat among many.

**Tárgy:** A magyar AI-megoldásokról szóló cikkek és egy ingyenes olvasó-eszköz

Tisztelt Digital Hungary szerkesztőség,

David vagyok, budapesti fejlesztő. A december 12-es cikketeket olvastam a kínai filmsorozat-gyártásban használt magyar AI platformról — és gondoltam, hogy az olvasóitoknak érdekes lehet egy eszköz, amivel ők maguk is összehasonlíthatják a modellek válaszait.

A MultiLLM: egy kérdést több modellnek küld egyszerre (BYOK — a saját kulcsaiddal), és mindegyik választ megmutatja egy összefésült válasz mellett. A "Check" mód állításokra bontja a szöveget, és több modell ellenőrzi függetlenül forrásokkal.

Nincs pontosság-becslésem (az első futás eredménytelen), lassabb (10–30 mp), külső szolgáltatók — csak nyilvános anyag.

Ha az olvasóitoknak írnál egy rövid tesztcikket egy valós kérdéssel, ingyenesen: https://multillm.link. Nincs fizetett elhelyezés.

Üdvözlettel,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (digitalhungary.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.

---

## 57. dailynewshungary.com — English-language Hungarian news
**To:** info@dailynewshungary.com **Priority:** 57 **Ask:** editorial coverage / reader tool suggestion
**Hook:** 13 Dec 2026 article "Google reveals Hungary's biggest search trends of 2026" — English-language reach, covers search/AI trends, expat/investor audience. https://dailynewshungary.com/hungary-google-search-trends-2026/
**Risk:** General news; AI is occasional topic.

**Subject:** For your readers: a free tool to compare AI model outputs side by side

Dear Daily News Hungary team,

I'm David, a developer in Budapest. I read your article today on Google revealing Hungary's biggest search trends of 2026 — and since you cover search and AI trends for an English-speaking expat/investor audience, I thought your readers might find a tool useful that lets them compare several AI models' answers side by side.

MultiLLM: one question to several LLMs (BYOK — you bring your own OpenAI, Gemini, Mistral, Groq, OpenRouter keys), each answer beside one merged answer. A "Check" mode splits a draft into claims and has several models verify each with sources.

Limits: slower (10–30 s), can be wrong including all models together, no accuracy evidence (first evaluation inconclusive), BYOK, prompts to third parties, pattern masking — public, non-confidential only.

If your readers would try it, I can write a short test piece with a real question about Hungary: https://multillm.link. No paid placement; just a free tool from a solo builder.

Thanks,
David I.K.

Sender: David I.K., MultiLLM, Budapest, Hungary. This is a one-off commercial message; I found your address on your website (dailynewshungary.com). Legal basis: legitimate interest (GDPR Art. 6(1)(f)). I keep the address for at most 30 days. Reply "no thanks" and I will not write again, keeping the address only on a suppression list. Right to object (GDPR Art. 21) and notice: https://multillm.link/privacy.

---

## 58. brandfizz.hu — Employer branding agency
**To:** hello@brandfizz.hu **Priority:** 58 **Ask:** feedback on tool for AI-powered employer brand content
**Hook:** 2026 homepage feature "Adatvezérelt vezetői döntéshozatal és mesterséges intelligencia: nemzetközi aranydíjat nyert a magyar fejlesztésű Brandfizz Sparklio digitális adatdashboard" — won international award for AI-powered dashboard. https://brandfizz.hu/
**Risk:** Niche employer-branding focus; may not need multi-LLM eval.

**Tárgy:** A nemzetközi aranydíjas Sparklio dashboardotok és egy eszköz a modell-eltérésekhez

Tisztelt Brandfizz csapata,

David vagyok, budapesti fejlesztő. A honlapotokon olvastam, hogy a Sparklio digitális adatdashboard nemzetközi aranydíjat nyert az adatvezérelt döntéshozatal és az AI kombinációjáért — és gondoltam, hogy ahol AI-modelleket használtok tartalomgeneráláshoz vagy elemzéshez, ott a modell-eltérések láthatósága segíthet.

A MultiLLM: ugyanazt a kérdést több modellnek küldi egyszerre (BYOK), és megmutatja mindegyik választ egymás mellett. A "Check" mód pedig beillesztett szöveget állításokra bont, és több modell ellenőrzi függetlenül forrásokkal.

Korlátok: lassabb (10–30 mp), tévedhet, nincs pontosság-becslésem, külső szolgáltatók — csak nyilvános anyag.

Ha az employer branding AI-tartalmaknál vagy jelentéseknél segít, 20 percben megmutatom: https://multillm.link. Csak visszajelzésre lennék kíváncsi.

Köszönöm,
David I.K.

Feladó: David I.K., MultiLLM, Budapest, Hungary. Ez egyszeri, kereskedelmi célú megkeresés; a címet a weboldalatokon találtam (brandfizz.hu). Jogalap: jogos érdek (GDPR 6. cikk (1) f)). Az adatot legfeljebb 30 napig őrzöm. Ha azt írjátok, hogy „nem kérek", többet nem írok, és a címet csak a tiltólistán tartom meg. Tiltakozási jog (GDPR 21. cikk) és tájékoztató: https://multillm.link/privacy.
