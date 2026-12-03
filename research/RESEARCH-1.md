# RESEARCH-1: One button, many meanings (passes 1-5)

Scope: an original single-button (Space) browser game with an interpersonal story, 45+ min.
Rule for everything below: we take **mechanics and principles only**. We copy no game's story, characters, art, or signature set-pieces.
Sources are cited inline as short URLs. Uncited points are general design knowledge.

---

## Pass 1: Taxonomy of one-button input encodings

- **Five primitive signals.** Press edge, release edge, hold (duration), idle (no press), and rhythm (the interval between presses). Every other encoding combines these. (davideaversa.it/blog/game-design-essentials-single-button-controls)
- **Tap (discrete event).** Means "act now" or "yes". On its own it tests only timing skill. It becomes a strategy when what is on screen at the moment of the press varies, so choosing *when* also chooses *what*. Cheapest input, readable instantly.
- **Hold duration (charge).** A continuous value: power, distance, how much is said, how long you stay. Skill is precision. Strategy is how much to invest, especially when overcharging is penalised (a Goldilocks band) or when charging leaves you exposed. Canabalt's hold-sensitive jump height is the textbook case. (gamedeveloper.com/design/one-button-games)
- **Release timing (press commits, release resolves).** Once the player presses, they are committed to an outcome that resolves on release. This allows "decide early, reveal late" designs and reading ahead (golf-swing angle that grows while held). (gamedeveloper.com/design/one-button-games)
- **Hold as a state, not an event.** Held = mode A (bracing, listening, holding a hand), released = mode B. This gives one bit per frame over time. The *duty cycle* (fraction of time held) becomes a metric. Tiny Wings-style "hold on downslopes, release on upslopes" is state timing rather than event timing.
- **Double/multi-tap.** The count encodes a discrete choice (1/2/3). Practical up to about 2-3 taps. It needs a recognition window (~250-300 ms), and that window **adds latency to single taps**. Fix: make each extra tap *stack* on the first ("tap again to say more") instead of being a separate command.
- **Tap-vs-hold disambiguation.** A threshold of ~180-250 ms. The same latency trap applies. Design rule: make the hold a *continuation* of the tap (press = start, keep holding = continue) so the tap response can fire immediately.
- **Rhythm/tempo.** The inter-press interval as a value: calm vs frantic, matching a heartbeat, breathing, footsteps. Strategy appears when you must match or counter *another agent's* rhythm. That makes it a natural empathy/attunement mechanic.
- **Morse-like sequences (short/long symbols).** Can express an arbitrary vocabulary, but learning cost is high and speed is low. Good for rare, meaningful "words" learnt over the story. Bad as a core loop.
- **Scanning (switch access).** An auto-cycling highlight moves over options and a press selects the highlighted one. Variants: linear, row-column, group, step scanning. Scanning turns *timing into selection*, so a full menu becomes possible with one switch. Cost: it is slow (character-only scanning averages ~1.27 wpm). Mitigations: few options, predictive ordering, adjustable speed. (en.wikipedia.org/wiki/Switch_access; par.nsf.gov/servlets/purl/10359093)
- **Nomon / GNomon (clock selection).** Each on-screen object has its own rotating clock hand, and you press when its hand hits "noon". Repeated presses refine a probability estimate, which makes one-switch selection among *moving* targets possible (One Switch Invaders). Their guidelines: simplify level structure, reduce error cost, limit available actions, remove precision requirements, keep the full state visible. (iris.polito.it gnomon journal PDF)
- **Idle/timeout as an answer.** Not pressing within a window is a third option. It only reads as a choice if the window is *visibly signified* (a fading light, a closing door, a shrinking ring).
- **Mash rate.** Encodes effort or urgency. This is an accessibility hazard: one-switch players may have slower reactions and may be unable to hold or mash. Never make mashing mandatory. (gamedeveloper.com/design/adapting-my-game-to-one-switch-controls)
- **Skill vs strategy summary.** Tap, release, and rhythm are mostly skill. Hold-budget, scanning, idle, and multi-tap are mostly strategy. Depth comes when the *timing layer carries a choice*, not from adding inputs. (dinogame.gg/blog/why-one-button-games-work)

### Ideas for our game
1. **A four-verb grammar, kept consistent all game:** TAP = speak/act, HOLD = stay/listen/hold on, RELEASE = let go/commit, SILENCE (idle past a visible window) = choose not to. Each chapter re-skins the verbs. It never adds a fifth.
2. **Diegetic scanning, the "thought drift":** possible things to say float past as lanterns/fragments, and Space grabs the one in focus. The drift speed mirrors the protagonist's anxiety (faster when stressed). Neglected thoughts fade forever.
3. **Charge-with-band dialogue:** hold to build *how much* you say. Releasing inside a soft band = sincere. Too short = curt. Too long = oversharing or self-pitying. The band shifts per person.
4. **Rhythm attunement:** tap with another character's footsteps or breathing. Syncing raises closeness. Out-of-sync tapping is read as impatience.
5. **"Patient mode" accessibility toggle:** double every timing window, slow every scan, remove all mashing, add no time pressure to silence choices (silence becomes an explicit lantern instead).

---

## Pass 2: Minimal-input games and what made them deep (mechanics only)

- **Canabalt (auto-runner).** Forward motion is automatic, so the only decisions are *when* and *how long* to jump. Speed rises with distance and is both reward and threat. Depth comes from *reading ahead*: the screen shows upcoming hazards, and procedural chunks prevent memorisation. (gamedeveloper.com/design/one-button-games)
- **Flappy-likes (impulse vs constant decay).** A tap adds an impulse against permanent gravity. Depth is rhythmic control of a continuous system. Failure is harsh and restart instant. Transferable: a *decaying meter you pump with taps*. Risk: monotony and frustration if used as the main loop for 45 min.
- **One Finger Death Punch (range-gated input, anti-mash).** Presses only count when a target is in range. A miss plays a whiff animation, breaks rhythm, and leaves you open, which turns mashing into a losing strategy. Enemy *types* demand different press patterns (multi-hit, alternating). The design is praised for depth "from how the buttons are used", though some found it samey after a while. (pcgamer.com one-finger-death-punch; gamedev.net animation-based-design)
- **Desert Golfing (permanence + zen).** One gesture, no restart of a hole or the game, a permanent stroke count, and no lose condition. Procedural terrain "with human orchestrated constraints that slowly introduce new gameplay aspects". Permanence makes every shot matter without a fail state. (en.wikipedia.org/wiki/Desert_Golfing; giantbomb.com desert-golfing)
- **Reigns (binary choice + two-sided meters).** Yes/no cards, four meters, and the game ends if any meter hits *either* extreme, so the goal is balance, not maximisation. The UI shows *which* meters a choice touches but not *how much*. Authored story arcs emerge from a mostly random deck. Design advice: only as many meters as a player can compare at a glance. (gamedeveloper.com reigns deep dive; wikipedia Reigns)
- **Before Your Eyes (involuntary input).** A blink advances the scene, so the player *fights to withhold input* to stay in a memory. The devs had to stop blinking from being "just a click" and make it matter narratively. Late in the game they invert it: you are asked to keep your eyes *closed*. (gamedeveloper.com gone-before-you-blink; gamespot.com journey-inside-inspired)
- **Downwell-style dual-purpose press.** The same button does different things by state (on the ground = jump, in the air = shoot and slow your fall). Ammo refills on a *different* condition (landing), and combos reward not doing the default thing. Transferable: context-dependent meaning, and resources that refill through other behaviour.
- **One-key rhythm games and minigames.** Audio telegraphs timing (call-and-response, count-ins), and off-beat surprises create depth. Players read patterns, not reflexes. Music carries emotion and teaches timing without text.
- **Idle/incremental and "hidden depth" games (A Dark Room, Candy Box, Cookie Clicker).** The click starts as the whole game, then new systems and story are revealed behind a mundane loop. The *meaning of the click evolves*. Good for pacing a long session: something new keeps appearing. (reverseshot.org desert_golfing compares to Candy Box/A Dark Room)
- **Passage-style companion trade-off.** Walking with a partner blocks narrow paths but changes what you earn. Losing them changes your movement. *Relationship as a mechanical constraint* is a powerful, small idea.
- **Common sources of depth across all of these:** (a) a continuous world with discrete input, (b) a *state* that the press interacts with (meter, momentum, phase), (c) a real cost for wrong or extra presses, (d) escalating speed or variety, (e) the ability to read ahead, (f) a short loop nested in a long arc.

### Ideas for our game
1. **Two-sided warmth meters per relationship (balance, not max):** too little attention = drifting apart, too much = smothering. Show *who* a moment affects, never the exact amount.
2. **"Whiff costs composure":** pressing when nothing is there (interrupting, fidgeting) drains a composure meter. This trains *listening* and makes every press deliberate.
3. **Grammar inversion as the climax:** after ~40 min of "hold to stay", the final scene can only be completed by releasing and *not* pressing again. This is our own beat built on the established verbs.
4. **Permanent journal (no rewind within a playthrough):** every press that mattered is written to a visible keepsake/journal. The story moves forward even when you "fail".
5. **Same verb, new meaning per context:** walking = tap to step, conversation = tap to speak, memory = tap to keep. The player relearns the button's meaning, which keeps it fresh.

---

## Pass 3: Strategy layers that fit one input

- **Push-your-luck.** At every push, show what is *secured*, what is *at risk*, what the next success adds, and what a bust removes. Escalating rewards create momentum that makes stopping hard. In long games, *cap the bust damage* so one bad call cannot wreck the run. Let players self-tune their risk. (seeles.ai push-your-luck guide; magpiegames.com gametech push-your-luck)
- **Hit or stand.** Blackjack is the purest one-button strategy: press = hit, do nothing = stand. Decisions are made under visible probability. (js13kgames.com/p/hit-or-stand.html; Can't Stop and Incan Gold are board-game equivalents)
- **Resource/stamina budgets.** A fixed number of presses per scene ("you have 3 things you can say tonight"). Every press is a spend, so you prioritise. Refill rules (rest, shared moments) create planning across scenes.
- **Risk-reward charging.** A longer charge gives a stronger effect but more exposure: interruption chance, overcharge, or the other person losing patience. The player picks a band, not a maximum.
- **Timing windows with trade-offs.** Early = safe but weak, late = strong but risky, perfect = narrow. Or *sequential windows*: take the current option or wait for a better one that may never come. This is optimal stopping (the secretary problem), a natural strategic shape for a single button.
- **Opportunity cost.** One press consumes a cooldown, a budget point, or the scene itself, so pressing *now* forgoes something later. Night in the Woods' one-friend-per-evening structure is opportunity cost applied to relationships.
- **Delayed consequences.** A press in chapter 2 changes chapter 6. For the choice to *feel* meaningful, the player must be informed and must care about the outcome. Make the payoff *legible after the fact* through callbacks ("You remembered."). (gamedeveloper.com illusion-of-choice / meaningful choice)
- **Not pressing as a choice.** Academic framing: *stasis* (inaction imposed by mechanics) vs *stillness* (inaction chosen through aesthetics). The Stanley Parable treats inaction as a counted option. Inaction must have a *signified window* and a *distinct consequence*, or it reads as AFK. (press-start.gla.ac.uk article 124)
- **Context-heavy "invisible choices".** Identical input can carry very different moral weight. The meaning comes from context, not the button (Spec Ops analysis). For us this is reassuring: one button can still carry heavy choices. (amara.org "Power of Invisible Choices")
- **Commit-on-press.** Pressing commits and the outcome resolves later. This creates suspense between the decision and the reveal. (gamedeveloper.com/design/one-button-games)
- **Partial information.** Show which relationships a choice touches but not the magnitude (Reigns). This keeps the strategy alive without the game being solvable.
- **Two-sided meters kill dominant strategies.** If over-pressing *and* under-pressing are both penalised, neither "always press" nor "never press" works.
- **Optional risk for optional reward.** A risky extra (a deeper confession, a harder rhythm) for players who want mastery, without blocking the main path. (gamedeveloper.com McMillen on risk & reward)

### Ideas for our game
1. **"Words tonight" budget:** each conversation shows 2-4 word tokens. Interjecting spends one. Saving one for the moment that really matters is the strategy. Unspent tokens carry over as "things left unsaid" and come back later.
2. **Hold-to-confide (push-your-luck):** while held, a secret is revealed line by line. Intimacy grows each second, but a trembling "flinch" bar rises too. Release to bank. Flinch = the other person pulls away (damage capped).
3. **Optimal-stopping moments:** a sequence of chances to say the important thing, each shown once and getting harder (the room fills, the train arrives). Take the imperfect one now, or wait.
4. **Silence as a first-class option:** every choice window has a visible "say nothing" outcome with its own tracked consequences. Some characters value silence, others read it as coldness.
5. **Delayed echoes:** key earlier presses (or non-presses) open or close windows later and are acknowledged in dialogue, so the long arc feels authored by the player.

---

## Pass 4: Interpersonal narrative with minimal input

- **Florence: conversation as puzzle.** Early dates need ~8 puzzle pieces per speech bubble. As the couple grows close, fewer pieces are needed and conversation "flows". In arguments the pieces become angular and turn red. At the breakup, two disassembled figures have no matching pieces. The design principle (Ken Wong): look for metaphors, "how can a touch interaction suggest an event in a relationship, or a feeling?" *Difficulty itself is the emotional state.* (gamedeveloper.com designing-florence; acmi.net.au sam-crisp-florence)
- **Before Your Eyes: body as input, loss as structure.** Your own blink ends moments you want to keep, so you fight your body to stay. The writer calls the late hold-your-eyes-closed sequences "a really perfect inversion". The lesson: *withholding input can be the emotional act.* (gamespot.com journey-inside-inspired; gamedeveloper.com gone-before-you-blink)
- **Spiritfarer: care as the central axis of every mechanic.** The hug became a core mechanic. Progress *requires* letting people go (the final hug, then the Everdoor). Cozy aesthetics balance grief. Critics note the embrace can also feel smothering, so ambivalence is available. (gamedeveloper.com inside-thoughtful-design-spiritfarer; vice.com hugging-and-letting-go)
- **Kentucky Route Zero: choice as expression, not optimisation.** Dialogue choices often set a character's interior life, memories, or tone instead of the plot outcome. The player is a co-author. Long quiet scenes are allowed, and the viewpoint drifts between people. Takeaway: not every press needs a score; some presses *define who someone is*.
- **Night in the Woods: daily routine + who you spend time with.** Each evening you can hang out with only one friend, so attention is the scarce resource and the other storylines are missed. Repeated daily structure plus small variations builds intimacy. A band-practice rhythm minigame shows friendship as playing in time.
- **A Normal Lost Phone: interface as narrative.** You learn a person only through the artefacts on their phone. Privacy and intimacy are themes made mechanical (you are snooping). Lesson: a *constrained interface can itself be the intimacy*. Our one button is our "phone".
- **Brothers: A Tale of Two Sons (control scheme as grief).** The input mapping itself carries loss: a late moment reuses an absent character's controls. Showing absence by *changing what the input means* is the strongest pattern in this genre.
- **What Remains of Edith Finch (dual-task dissociation).** One input performs a rote job while another drives a daydream that slowly takes over. Mechanic = mental state.
- **Passage (companion as constraint).** A partner limits where you can go but changes what you gain. After loss, you move alone and the space feels empty.
- **Ludonarrative harmony.** When the input *matches* what the character does (squeeze = squeeze), even a simple action feels intimate. QTEs fail when the button is unrelated to the represented action. (gamedeveloper.com wrapped-in-plastic)

### 15 concrete mechanic-as-metaphor ideas (for relationships)
1. **Holding hands (trust):** hold Space = holding a hand through a crowd or dark place. Grip *fatigue* builds slowly. Releasing briefly to rest is allowed only when they say "I've got you".
2. **Trust fall (trust):** the scene asks you to *not* press while you fall. Pressing early = flinching, which costs trust. Staying still is the brave act.
3. **Listening (attention):** hold to listen. Releasing interrupts. Only long, patient holds reveal the *subtext line* (what they really mean).
4. **Long distance (distance):** your presses arrive seconds late (a visible "signal" travels across the map), so you must *anticipate* the other person's rhythm, not react to it.
5. **Out of sync (reconciliation):** two rhythms drift apart. Gentle taps nudge your tempo toward theirs. Mashing (forcing it) pushes their tempo away.
6. **Caregiving (exhaustion):** taps keep a parent's fading meter up while your own energy meter drains with each tap. Rest = stop pressing and let theirs dip. Self-care is the strategic choice.
7. **Voicemail (grief):** pressing replays a saved message from someone lost. Each replay is shorter or more degraded, so you ration listens. The ending asks whether to press one last time.
8. **Apology (reconciliation):** charge an apology. Under-charged sounds hollow, over-charged turns into self-pity. Only the sincere band lands, and the band is different for each person.
9. **Saying no (boundaries):** someone keeps asking, with a visible timer each time. The healthy move is to let it expire. Saying yes is easy and costly.
10. **Fading memories (grief):** memories drift past in a scan carousel. You can keep only N, and unkept ones dissolve forever. The carousel slows and blurs as the chapter goes on.
11. **Split attention (jealousy/family):** a scan alternates between two people who both need you. A press gives attention to whoever is highlighted. You cannot satisfy both.
12. **A private language (closeness):** a short/long tap code learnt with one character over the game. The final message can only be said in it.
13. **Staying through anger (forgiveness):** the other character's outburst plays as harsh beats. Keep holding (don't flee, don't interrupt) until it softens. Releasing = walking out.
14. **Growing apart (distance):** a shared walking rhythm slowly drifts each chapter. Matching their tempo means abandoning your own goal marker, and vice versa.
15. **Teaching to ride (letting go):** hold to steady a child's/sibling's bike, release to let go. Too early = they fall, too late = they never learn. The right moment comes *before* you feel ready.
16. **Holding back tears (composure):** hold to keep composure during a hard talk. Release *on purpose* at the right beat to cry, which opens honesty. Releasing by accident from fatigue reads differently.

### Ideas for our game
1. **Florence-style difficulty-as-emotion, with our verbs:** in early chapters "syncing" with a stranger needs a long, precise rhythm. With closeness the pattern gets shorter and the window wider. In conflict it gets jagged, off-beat, and fast.
2. **Absence via the verb:** after a loss, the HOLD verb has nothing to hold (the hand is gone). The scene stays silent until the player learns a new use for HOLD (holding *themselves* together, a composure hold).
3. **Choice as expression:** some presses set *how* the protagonist remembers something (warm vs bitter) and are never scored. They only colour later dialogue.
4. **One-evening opportunity cost:** chapters offer 2-3 people to spend time with, chosen via a slow diegetic scan (walking past their doors). Unvisited people's threads change.

---

## Pass 5: Pacing and retention for a 45-minute single-button experience

- **Kishotenketsu per chapter/level:** *intro* (teach the mechanic in a risk-free space), *development* (apply it with more pressure), *twist* (recontextualise it), *conclusion* (a short victory lap). Nintendo's Hayashida cites it as the basis of Mario level design. It builds tension through *contrast*, not conflict. (mcvuk.com nintendos-level-design-secrets-in-four-steps; construct.net level-design-nutshell)
- **Pacing = intensity : rest ratio.** Players only *notice* intensity after a rest. A flat line bores, a linear ramp exhausts. Uncharted 2's lowest-intensity chapter comes *right after* its longest high-intensity stretch. (gamedeveloper.com trinity-part-6-intensity-ramps; gamedeveloper.com charting-through-pacing-of-uncharted-2)
- **A sawtooth difficulty curve.** Each chapter ramps up, then drops back when the next new verb or twist is introduced, and its baseline is a little higher than the previous chapter's. Mechanical rest can be built into the cycle (night/day, walking scenes between conversations). (gamedeveloper.com tick-tick-boom pacing)
- **Granularity.** For 45 min, ~8-10 chapters of 4-6 min, each built from 3-6 "beats" of 30-90 s. Short chapters make the intensity curve *perceivable* (games are 3-20x longer than films, so curves get lost). (gamedeveloper.com tick-tick-boom)
- **One new thing per chapter.** Introduce one verb or twist per chapter and never two at once. Teach it *without text* in a safe pocket (no failure possible), then test it, then twist it. Desert Golfing introduces new terrain features slowly through authored constraints. (wikipedia Desert_Golfing)
- **Mastery moments.** (a) *Callback*: re-present an early challenge that is now trivial, so the player feels growth. (b) *Remix finale*: a final chapter that chains every verb learned, at narrative peak stakes. (c) *Optional mastery*: a perfect-sync bonus line of dialogue for skilled players.
- **Fail forward, not game over.** In a story game, "failure" should *branch or colour* the story (the other person reacts to your fumble) instead of replaying. Hard retries only for skill set-pieces, and they restart the *beat*, not the chapter.
- **Invisible assist.** After 2-3 failures of the same beat, widen the window / slow the scan quietly. Players rarely mind *quiet* help. Pair it with the explicit "patient mode" for accessibility.
- **Saves/checkpoints.** Auto-save to localStorage at *every beat boundary* (never lose >60-90 s). The resume screen shows a one-line "Previously..." recap. A one-button title flow: tap = continue, hold 2 s = new game, with a visible fill ring to prevent accidents.
- **Natural break points.** Chapter title cards with a quiet held moment ("hold Space to begin") let players stop without anxiety and give the button a ritual feel.
- **Anti-monotony levers (rotate them):** what the press *means* (verb re-skin), what it *costs* (budget vs time vs composure), the *audio palette*, the *visual framing* (close-up conversation vs wide walk vs abstract memory), *tempo* (fast rhythm vs slow scan), and *who* you are attending to.
- **Retention hooks.** End chapters on an open interpersonal question (not a cliffhanger fight). Keep a visible keepsake/journal that fills up. Let accumulated choices produce 2-4 noticeably different endings and *hint* at them ("Some doors stayed closed.") to invite replays.
- **Hidden-depth reveal.** Like idle/incremental games, reveal partway through that a system the player took for granted (e.g. silence) was being tracked all along. This is a mid-game twist that recontextualises earlier presses. (reverseshot.org desert_golfing on A Dark Room/Candy Box)

### Ideas for our game
1. **A 9-chapter + epilogue skeleton, one verb or twist each** (~5 min per chapter):
   1. *Arrival*: TAP = step/speak (safe, teaches timing)
   2. *Listening*: HOLD = listen, releasing interrupts
   3. *Holding on*: HOLD/RELEASE = a hand in a crowd, with fatigue
   4. *Silence*: the idle window becomes a choice (hidden-depth reveal: earlier silences were counted)
   5. *In step*: rhythm sync / out of sync (rest chapter after 3-4's intensity)
   6. *Sorry*: charge-band apology plus a words budget
   7. *Distance*: delayed presses, anticipation
   8. *What to keep*: memory-scan carousel, keep N
   9. *Letting go*: grammar inversion, release and don't press
   10. *Epilogue*: callback to chapter 1, now effortless and warm (mastery moment)
2. **Kishotenketsu inside every chapter:** a safe intro beat, a pressured development beat, a twist that changes what the verb means, and a short calm conclusion with a keepsake earned.
3. **Intensity chart planned up front:** alternate high/low chapters. Put the lowest-intensity chapter right after the hardest one (e.g. 5 after 4, the epilogue after 9).
4. **Beat-level autosave + "Previously..." recap + accidental-input-proof title** (tap continue, hold-ring new game).
5. **Fail-forward branching with an invisible assist after 3 misses:** mistakes become story ("you stumbled; she laughed"). Only rhythm set-pieces retry, and only the current beat.
