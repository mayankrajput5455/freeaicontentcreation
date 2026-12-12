import type { GenerationOptions, ScriptScene, TitleResult } from './types';
import { clampTitle, titleCase } from './llm-json';
import { languageKind } from './language';

export interface FallbackContext {
  topic: string;
  niche: string;
  tone: string;
  language: string;
}

export function fallbackContext(options: GenerationOptions): FallbackContext {
  const topic = (options.topic || '').trim() || 'How to Grow on YouTube in 2026';
  return {
    topic,
    niche: (options.niche || 'General').trim(),
    tone: (options.tone || 'Viral & High-CTR').trim(),
    language: (options.language || 'English').trim(),
  };
}

function pool(...values: string[]): string {
  const known = values.filter(Boolean);
  if (!known.length) return '';
  return known.join(', ');
}

/* -------------------------------------------------------------------------- */
/* Titles                                                                     */
/* -------------------------------------------------------------------------- */

export function buildFallbackTitles(options: GenerationOptions): TitleResult[] {
  const ctx = fallbackContext(options);
  const topic = titleCase(ctx.topic);
  const kind = languageKind(ctx.language);

  const candidates: string[] =
    kind === 'hindi'
      ? [
          `${topic} का सच जो कोई नहीं बताता`,
          `मैंने ${topic} 30 दिन तक आज़माया`,
          `${topic} करने का सही तरीका`,
          `${topic} में 90% लोग ये गलती करते हैं`,
          `${topic}: शुरुआत से नतीजे तक`,
        ]
      : kind === 'hinglish'
        ? [
            `${topic} Ka Sach Jo Koi Nahi Batata`,
            `Maine ${topic} 30 Din Tak Try Kiya`,
            `${topic} Karne Ka Sahi Tarika`,
            `${topic} Mein 90% Log Ye Galti Karte Hain`,
            `${topic}: Zero Se Result Tak`,
          ]
        : [
            `${topic}: The Truth Nobody Tells You`,
            `I Tried ${topic} for 30 Days`,
            `Stop Doing ${topic} Like This`,
            `The ${topic} Blueprint (Step by Step)`,
            `Why Most People Fail at ${topic}`,
          ];

  const hookTypes = [
    'Curiosity Gap',
    'Personal Experiment',
    'Pattern Interrupt',
    'Authority Blueprint',
    'Pain Point / Warning',
  ];

  return candidates.map((raw, index) => {
    const title = clampTitle(raw, 60) || clampTitle(`${topic} (2026)`, 60);
    return {
      title,
      charCount: title.length,
      ctrScore: 96 - index * 2,
      hookType: hookTypes[index % hookTypes.length],
      reason:
        index === 0
          ? 'Withholds the core answer so viewers must click to get it.'
          : index === 1
            ? 'A visible personal test creates credibility and curiosity.'
            : index === 2
              ? 'Challenges a habit the audience already has, which triggers instant attention.'
              : index === 3
                ? 'Promises a concrete, step-by-step system instead of vague advice.'
                : 'Names the exact pain the audience wants to escape.',
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Long-form scripts                                                          */
/* -------------------------------------------------------------------------- */

function englishLongScenes(ctx: FallbackContext): ScriptScene[] {
  const { topic, niche } = ctx;
  return [
    {
      timecode: '0:00 - 0:40',
      sceneName: 'Scene 1: The Cold-Open Hook',
      visualDirection:
        'Tight medium close-up on the host with a clean studio backdrop. Fast punch-in on the first sentence, then cut to a full-screen text card with the core promise.',
      audioNarration: `If you have been trying to get real results with ${topic} and it still feels like guesswork, this video is going to change that. I am not going to give you another list of vague tips. I am going to walk you through the exact system I use, step by step, so you can copy it today even if you are starting from zero. By the end you will know what to do first, what to ignore, and how to measure whether it is actually working.`,
      soundEffect: 'Deep cinematic hit + short riser into the first cut',
    },
    {
      timecode: '0:40 - 2:05',
      sceneName: 'Scene 2: Why Most People Fail',
      visualDirection:
        'Split screen: "Random tactics" on the left in red, "Repeatable system" on the right in green. Host walks through the comparison with on-screen labels.',
      audioNarration: `Here is the uncomfortable truth about ${topic}: most people fail because they start with tactics instead of a clear outcome. They watch ten videos, collect twenty tips, and never build a repeatable process. In ${niche}, the winners are not the people with the most information. They are the people who pick one approach, test it for thirty days, and keep only the parts that work. So before we build anything, get specific about what success looks like for you: one clear outcome, one number, and one deadline.`,
      soundEffect: 'Low buzzer for the mistake, soft click for the fix',
    },
    {
      timecode: '2:05 - 4:10',
      sceneName: 'Scene 3: Pillar One — Clarity',
      visualDirection:
        'Host at a whiteboard or tablet sketching a one-sentence framework. Zoom in on the sentence as it is written. B-roll of a notebook and a metrics dashboard.',
      audioNarration: `Step one is the foundation: define who this is for and the single problem it solves. Write one sentence that starts with: this helps a specific person get a specific result without a specific pain. When that sentence is clear, every decision gets easier, including your hook, your examples, your pacing, and your call to action. Then collect three pieces of proof: a personal result, a real example, or a credible source. Proof is what turns an opinion into something people trust and share.`,
      soundEffect: 'Marker squeak + subtle UI pop as each point appears',
    },
    {
      timecode: '4:10 - 6:30',
      sceneName: 'Scene 4: Pillar Two — Execution',
      visualDirection:
        'Screen recording of a simple weekly tracker being filled in. Highlight three rows: action, tool, metric. Cursor moves deliberately.',
      audioNarration: `Step two is execution. Break ${topic} into three repeatable actions you can do every week. For each action, write down the input, the tool you need, and the metric you will check. For example: the input is one hour of focused work, the tool is your editor or spreadsheet, and the metric is completion rate. Do this for four weeks without changing the plan. Consistency beats intensity here, and the data you collect will tell you exactly what to fix next.`,
      soundEffect: 'Keyboard clicks + soft notification chime on each metric',
    },
    {
      timecode: '6:30 - 8:45',
      sceneName: 'Scene 5: The Proof and Adjustment Loop',
      visualDirection:
        'Analytics dashboard with a rising line chart. Cut to a simple before-and-after comparison card. Host returns on camera to explain the adjustment.',
      audioNarration: `Let me show you what this looks like in practice. In ${niche}, I tested this with a simple thirty-day sprint. Week one, we set the outcome and the baseline. Week two, we shipped the first version and tracked every result. Week three, we removed the two steps that were slowing us down. By week four, the process was repeatable and the results were stable instead of lucky. That is the difference between a hobby and a system.`,
      soundEffect: 'Rising synth swell + success chime',
    },
    {
      timecode: '8:45 - 10:15',
      sceneName: 'Scene 6: Checklist and Next Step',
      visualDirection:
        'Clean checklist graphic builds line by line on screen. End screen appears with a subscribe animation and two suggested videos.',
      audioNarration: `Here is your checklist. One: write the one-sentence outcome. Two: collect three pieces of proof. Three: pick three weekly actions. Four: track one metric for thirty days. Five: review the results and remove what does not work. That is the whole playbook for ${topic}. If you want more free tools and templates, the link is in the description. Subscribe so the next breakdown finds you, and comment with the one step you are starting today.`,
      soundEffect: 'Checklist ticks + upbeat outro music fades in',
    },
  ];
}

function englishShortScenes(ctx: FallbackContext): ScriptScene[] {
  const { topic, niche } = ctx;
  return [
    {
      timecode: '0:00 - 0:03',
      sceneName: 'Hook',
      visualDirection: 'Fast zoom-in on the host, big kinetic caption with the promise. No intro, start mid-action.',
      audioNarration: `Stop trying to master ${topic} until you understand this one thing.`,
      soundEffect: 'Impact boom + quick whoosh',
    },
    {
      timecode: '0:03 - 0:15',
      sceneName: 'The Trap',
      visualDirection: 'Quick montage of scattered tabs, notes and half-finished attempts. Red cross stamp appears.',
      audioNarration: `Most people copy random tips from ${niche} and wonder why nothing changes. The problem is not effort. It is that they never define one clear result to work toward.`,
      soundEffect: 'Glitch cut + low buzzer',
    },
    {
      timecode: '0:15 - 0:38',
      sceneName: 'The Fix',
      visualDirection: 'Three clean text cards appear one by one: outcome, proof, weekly action. Highlight each with a yellow underline.',
      audioNarration: `Here is the fix. First, write one sentence describing the result you want. Second, collect three pieces of proof that it is possible. Third, choose one action you can repeat every week. That is it. Simple beats complicated.`,
      soundEffect: 'Soft UI pops + subtle chime',
    },
    {
      timecode: '0:38 - 0:52',
      sceneName: 'The Payoff',
      visualDirection: 'Before-and-after card with a simple progress graph. Host nods, confident energy.',
      audioNarration: `I tested this for thirty days with ${topic}, and the difference was not talent. It was repetition plus review. Same effort, better direction.`,
      soundEffect: 'Rising swell + approval ding',
    },
    {
      timecode: '0:52 - 0:59',
      sceneName: 'Loop Outro',
      visualDirection: 'Text overlay "SAVE THIS" and a subscribe bell animation. Seamless cut back to the first frame.',
      audioNarration: `Save this so you do not lose the steps, and follow for more practical breakdowns.`,
      soundEffect: 'Quick whoosh into the loop',
    },
  ];
}

/* -------------------------------------------------------------------------- */
/* Hindi / Hinglish scripts                                                   */
/* -------------------------------------------------------------------------- */

function hindiLongScenes(ctx: FallbackContext): ScriptScene[] {
  const { topic, niche } = ctx;
  return [
    {
      timecode: '0:00 - 0:40',
      sceneName: 'सीन 1: कड़क हुक',
      visualDirection:
        'Host के चेहरे पर tight close-up, साफ़ studio background। पहले वाक्य पर fast punch-in, फिर full-screen text card।',
      audioNarration: `अगर आप ${topic} में सही नतीजे पाने की कोशिश कर रहे हैं और फिर भी सब कुछ अंदाज़े पर चल रहा है, तो यह वीडियो आपके लिए है। मैं आपको कोई साधारण टिप्स नहीं दूँगा। मैं आपको वह पूरा तरीका दिखाऊँगा जो मैं खुद इस्तेमाल करता हूँ, कदम दर कदम, ताकि आप आज से ही शुरू कर सकें, चाहे आप शुरुआत से शुरू कर रहे हों। वीडियो के अंत तक आपको पता होगा कि सबसे पहले क्या करना है और क्या नज़रअंदाज़ करना है।`,
      soundEffect: 'Cinematic bass hit + short riser',
    },
    {
      timecode: '0:40 - 2:05',
      sceneName: 'सीन 2: ज़्यादातर लोग क्यों फेल होते हैं',
      visualDirection:
        'Split screen: बाईं ओर "random tips" लाल रंग में, दाईं ओर "repeatable system" हरे रंग में। Host दोनों की तुलना करता है।',
      audioNarration: `${topic} के बारे में एक कड़वी सच्चाई यह है: ज़्यादातर लोग असफल होते हैं क्योंकि वे स्पष्ट लक्ष्य की जगह सीधे टिप्स से शुरुआत करते हैं। दस वीडियो देखते हैं, बीस सुझाव इकट्ठे करते हैं, लेकिन कोई दोहराने लायक प्रक्रिया नहीं बनाते। ${niche} में जीतने वाले लोग सबसे ज़्यादा जानकारी वाले नहीं होते। वे लोग होते हैं जो एक तरीका चुनते हैं, तीस दिन तक उसे आज़माते हैं और जो काम करता है उसे रखते हैं।`,
      soundEffect: 'Buzzer + soft click',
    },
    {
      timecode: '2:05 - 4:10',
      sceneName: 'सीन 3: पहला स्तंभ — स्पष्टता',
      visualDirection:
        'Host whiteboard पर एक वाक्य लिखता है। उस वाक्य पर zoom-in। साथ में notebook और analytics dashboard का B-roll।',
      audioNarration: `पहला कदम है स्पष्टता। तय करें कि यह वीडियो किसके लिए है और किस एक समस्या को हल करता है। एक वाक्य लिखें: यह किस व्यक्ति को, कौन सा नतीजा, बिना किस कठिनाई के देता है। जब यह वाक्य साफ़ हो जाता है, तो हुक से लेकर उदाहरण और call to action तक हर फैसला आसान हो जाता है। इसके बाद तीन सबूत इकट्ठे करें: अपना नतीजा, एक असली उदाहरण और एक भरोसेमंद स्रोत।`,
      soundEffect: 'Marker sound + subtle UI pop',
    },
    {
      timecode: '4:10 - 6:30',
      sceneName: 'सीन 4: दूसरा स्तंभ — जमकर अमल',
      visualDirection:
        'Weekly tracker की screen recording। तीन rows highlight होती हैं: action, tool, metric। Cursor धीरे-धीरे आगे बढ़ता है।',
      audioNarration: `दूसरा कदम है अमल। ${topic} को तीन ऐसे कामों में बाँटें जिन्हें आप हर हफ्ते दोहरा सकें। हर काम के लिए लिखें: क्या input चाहिए, कौन सा tool चाहिए और कौन सा metric देखना है। जैसे एक घंटा फोकस्ड काम, आपका editor या spreadsheet, और completion rate। चार हफ्ते तक बिना plan बदले यही करते रहें। निरंतरता यहाँ तीव्रता से ज़्यादा मायने रखती है।`,
      soundEffect: 'Keyboard clicks + soft chime',
    },
    {
      timecode: '6:30 - 8:45',
      sceneName: 'सीन 5: सबूत और सुधार',
      visualDirection:
        'Analytics dashboard पर बढ़ती line chart। Before-and-after comparison card। Host वापस camera पर आता है।',
      audioNarration: `इसे असल ज़िंदगी में ऐसे समझें। ${niche} में मैंने तीस दिन का एक साधारण sprint टेस्ट किया। पहले हफ्ते लक्ष्य और baseline तय किया। दूसरे हफ्ते पहला version बनाया और हर नतीजा track किया। तीसरे हफ्ते वे दो कदम हटाए जो समय खा रहे थे। चौथे हफ्ते तक प्रक्रिया दोहराने लायक और नतीजे स्थिर हो गए। यही शौक और system के बीच का फर्क है।`,
      soundEffect: 'Rising synth + success chime',
    },
    {
      timecode: '8:45 - 10:15',
      sceneName: 'सीन 6: चेकलिस्ट और अगला कदम',
      visualDirection:
        'Checklist graphic एक-एक करके screen पर बनती है। अंत में subscribe animation और दो suggested videos।',
      audioNarration: `यह रही आपकी चेकलिस्ट। एक: एक वाक्य में लक्ष्य लिखें। दो: तीन सबूत इकट्ठे करें। तीन: हर हफ्ते के तीन काम चुनें। चार: तीस दिन तक एक metric track करें। पाँच: नतीजे देखकर जो काम नहीं कर रहा उसे हटा दें। ${topic} का पूरा playbook यही है। मुफ़्त tools और templates के लिए description में लिंक है। Subscribe करें और comment में बताएं कि आप आज कौन सा कदम शुरू कर रहे हैं।`,
      soundEffect: 'Checklist ticks + upbeat outro',
    },
  ];
}

function hindiShortScenes(ctx: FallbackContext): ScriptScene[] {
  const { topic, niche } = ctx;
  return [
    {
      timecode: '0:00 - 0:03',
      sceneName: 'हुक',
      visualDirection: 'Host पर fast zoom-in, बड़ा kinetic caption। बिना intro सीधे बात शुरू।',
      audioNarration: `${topic} में महारत हासिल करने से पहले यह एक बात समझ लें।`,
      soundEffect: 'Impact boom + whoosh',
    },
    {
      timecode: '0:03 - 0:15',
      sceneName: 'गलती',
      visualDirection: 'खुले tabs, अधूरे notes और random attempts का quick montage। लाल cross stamp।',
      audioNarration: `${niche} में ज़्यादातर लोग random tips copy करते हैं और सोचते हैं कि क्यों कुछ नहीं बदल रहा। दिक्कत मेहनत नहीं, स्पष्ट लक्ष्य की कमी है।`,
      soundEffect: 'Glitch + buzzer',
    },
    {
      timecode: '0:15 - 0:38',
      sceneName: 'समाधान',
      visualDirection: 'तीन साफ़ text cards एक-एक करके आते हैं: लक्ष्य, सबूत, साप्ताहिक कदम।',
      audioNarration: `समाधान यह है। पहले एक वाक्य में अपना नतीजा लिखें। दूसरे, तीन सबूत जुटाएँ कि यह मुमकिन है। तीसरे, एक ऐसा काम चुनें जो हर हफ्ते दोहरा सकें। बस इतना ही।`,
      soundEffect: 'UI pops + chime',
    },
    {
      timecode: '0:38 - 0:52',
      sceneName: 'नतीजा',
      visualDirection: 'Before-and-after card और progress graph। Host आत्मविश्वास से सिर हिलाता है।',
      audioNarration: `मैंने ${topic} के साथ तीस दिन तक यही किया। फर्क talent का नहीं, दोहराव और समीक्षा का था।`,
      soundEffect: 'Rising swell + ding',
    },
    {
      timecode: '0:52 - 0:59',
      sceneName: 'लूप आउट्रो',
      visualDirection: '"SAVE THIS" text और subscribe bell animation। पहला frame फिर आता है।',
      audioNarration: `इसे save करें और ऐसे practical breakdowns के लिए follow करें।`,
      soundEffect: 'Whoosh into loop',
    },
  ];
}

function hinglishLongScenes(ctx: FallbackContext): ScriptScene[] {
  const { topic, niche } = ctx;
  return [
    {
      timecode: '0:00 - 0:40',
      sceneName: 'Scene 1: The Cold-Open Hook',
      visualDirection:
        'Host ke face par tight close-up, clean studio background. Pehle sentence par fast punch-in, phir full-screen promise card.',
      audioNarration: `Agar aap ${topic} mein real results laane ki koshish kar rahe ho aur abhi bhi sab kuch guesswork lag raha hai, to ye video aapke liye hai. Main aapko koi vague tips nahi dunga. Main wahi exact system step by step dikhaunga jo main khud use karta hoon, taaki aap aaj hi copy kar sako, chahe zero se shuru kar rahe ho. Video ke end tak aapko clear ho jayega ki pehle kya karna hai, kya ignore karna hai, aur result kaise measure karna hai.`,
      soundEffect: 'Cinematic bass hit + short riser',
    },
    {
      timecode: '0:40 - 2:05',
      sceneName: 'Scene 2: Why Most People Fail',
      visualDirection:
        'Split screen: left mein "random tips" red, right mein "repeatable system" green. Host dono compare karta hai.',
      audioNarration: `${topic} ke baare mein ek kadwi sachchai ye hai: zyadatar log fail hote hain kyunki wo clear outcome ki jagah seedha tactics se shuru karte hain. Das video dekhte hain, bees tips collect karte hain, lekin repeat karne wala process nahi banate. ${niche} mein jeetne wale log sabse zyada information wale nahi hote. Wo log hote hain jo ek approach chunte hain, thirty days tak test karte hain, aur jo kaam karta hai sirf wahi rakhte hain.`,
      soundEffect: 'Buzzer + soft click',
    },
    {
      timecode: '2:05 - 4:10',
      sceneName: 'Scene 3: Pillar One — Clarity',
      visualDirection:
        'Host whiteboard par ek sentence likhta hai. Us par zoom-in. Saath mein notebook aur analytics dashboard ka B-roll.',
      audioNarration: `Pehla step hai clarity. Decide karo ki ye video kis ke liye hai aur kaun si ek problem solve karta hai. Ek sentence likho: ye kis person ko, kya result, bina kis pain ke deta hai. Jab ye sentence clear ho jata hai, to hook se lekar examples, pacing aur call to action tak har decision aasan ho jata hai. Uske baad teen proof collect karo: apna result, ek real example aur ek credible source.`,
      soundEffect: 'Marker sound + subtle UI pop',
    },
    {
      timecode: '4:10 - 6:30',
      sceneName: 'Scene 4: Pillar Two — Execution',
      visualDirection:
        'Weekly tracker ki screen recording. Teen rows highlight hoti hain: action, tool, metric. Cursor dheere-dheere move karta hai.',
      audioNarration: `Doosra step hai execution. ${topic} ko teen aise actions mein todo jo aap har hafte repeat kar sako. Har action ke liye likho: kya input chahiye, kaunsa tool chahiye aur kaunsa metric check karna hai. Jaise ek ghanta focused work, aapka editor ya spreadsheet, aur completion rate. Chaar hafte tak bina plan badle yahi karte raho. Consistency yahan intensity se zyada matter karti hai.`,
      soundEffect: 'Keyboard clicks + soft chime',
    },
    {
      timecode: '6:30 - 8:45',
      sceneName: 'Scene 5: The Proof and Adjustment Loop',
      visualDirection:
        'Analytics dashboard par rising line chart. Before-and-after card. Host wapas camera par aata hai.',
      audioNarration: `Ise real life mein aise samjho. ${niche} mein maine thirty days ka simple sprint test kiya. Pehle hafte goal aur baseline set kiya. Doosre hafte first version banaya aur har result track kiya. Teesre hafte wo do steps hataye jo time kha rahe the. Chautha hafte tak process repeatable ho gaya aur results stable. Yahi hobby aur system ke beech ka difference hai.`,
      soundEffect: 'Rising synth + success chime',
    },
    {
      timecode: '8:45 - 10:15',
      sceneName: 'Scene 6: Checklist and Next Step',
      visualDirection:
        'Checklist graphic ek-ek karke screen par banti hai. End mein subscribe animation aur do suggested videos.',
      audioNarration: `Ye rahi aapki checklist. Ek: ek sentence mein outcome likho. Do: teen proof collect karo. Teen: har hafte ke teen actions choose karo. Chaar: thirty days tak ek metric track karo. Paanch: results dekhkar jo kaam nahi kar raha use hata do. ${topic} ka poora playbook yahi hai. Free tools aur templates ke liye description mein link hai. Subscribe karo aur comment mein batao ki aaj kaunsa step start kar rahe ho.`,
      soundEffect: 'Checklist ticks + upbeat outro',
    },
  ];
}

function hinglishShortScenes(ctx: FallbackContext): ScriptScene[] {
  const { topic, niche } = ctx;
  return [
    {
      timecode: '0:00 - 0:03',
      sceneName: 'Hook',
      visualDirection: 'Host par fast zoom-in, bada kinetic caption. Bina intro seedha baat.',
      audioNarration: `${topic} mein master banne se pehle ye ek baat samajh lo.`,
      soundEffect: 'Impact boom + whoosh',
    },
    {
      timecode: '0:03 - 0:15',
      sceneName: 'The Trap',
      visualDirection: 'Khule tabs, adhoore notes aur random attempts ka quick montage. Red cross stamp.',
      audioNarration: `${niche} mein zyadatar log random tips copy karte hain aur sochte hain ki kuch change kyun nahi ho raha. Problem effort nahi, clear goal ki kami hai.`,
      soundEffect: 'Glitch + buzzer',
    },
    {
      timecode: '0:15 - 0:38',
      sceneName: 'The Fix',
      visualDirection: 'Teen clean text cards ek-ek karke aate hain: outcome, proof, weekly action.',
      audioNarration: `Fix ye hai. Pehle ek sentence mein apna result likho. Doosre, teen proof jama karo ki ye possible hai. Teesre, ek aisa action chuno jo har hafte repeat kar sako. Bas itna hi.`,
      soundEffect: 'UI pops + chime',
    },
    {
      timecode: '0:38 - 0:52',
      sceneName: 'The Payoff',
      visualDirection: 'Before-and-after card aur progress graph. Host confidence se nod karta hai.',
      audioNarration: `Maine ${topic} ke saath thirty days tak yahi kiya. Difference talent ka nahi, repetition aur review ka tha.`,
      soundEffect: 'Rising swell + ding',
    },
    {
      timecode: '0:52 - 0:59',
      sceneName: 'Loop Outro',
      visualDirection: '"SAVE THIS" text aur subscribe bell animation. Pehla frame wapas aata hai.',
      audioNarration: `Ise save karo aur aise practical breakdowns ke liye follow karo.`,
      soundEffect: 'Whoosh into loop',
    },
  ];
}

/* -------------------------------------------------------------------------- */
/* Public helpers                                                             */
/* -------------------------------------------------------------------------- */

export function buildFallbackScenes(options: GenerationOptions, isShorts: boolean): ScriptScene[] {
  const ctx = fallbackContext(options);
  const kind = languageKind(ctx.language);

  if (kind === 'hindi') return isShorts ? hindiShortScenes(ctx) : hindiLongScenes(ctx);
  if (kind === 'hinglish') return isShorts ? hinglishShortScenes(ctx) : hinglishLongScenes(ctx);
  return isShorts ? englishShortScenes(ctx) : englishLongScenes(ctx);
}

export function buildFallbackHookSummary(options: GenerationOptions, isShorts: boolean): string {
  const kind = languageKind(options.language);
  if (kind === 'hindi') {
    return isShorts
      ? 'तीन सेकंड का pattern interrupt + साफ़ समाधान + loop outro'
      : 'कड़क cold open + समस्या का कारण + दो स्तंभों वाला step-by-step framework + चेकलिस्ट CTA';
  }
  if (kind === 'hinglish') {
    return isShorts
      ? '3-second pattern interrupt + clear fix + loop outro'
      : 'Cold open hook + failure ka reason + do-pillar step-by-step framework + checklist CTA';
  }
  return isShorts
    ? '3-second pattern interrupt + one clear fix + seamless loop outro'
    : 'Cold-open promise + failure diagnosis + two-pillar framework + proof loop + checklist CTA';
}

export function buildFallbackDescriptionFields(options: GenerationOptions) {
  const ctx = fallbackContext(options);
  const { topic, niche } = ctx;
  const kind = languageKind(ctx.language);
  const poolText = pool(niche, topic);

  if (kind === 'hindi') {
    return {
      hookLines: `${topic} को लेकर अगर आप भी अंदाज़े पर काम कर रहे हैं, तो यह वीडियो आपके लिए है।\n\nइस वीडियो में हम पूरा step-by-step system, असली उदाहरण और practical checklist cover करेंगे।`,
      summary: `${topic} पर यह पूरी गाइड ${niche} में काम करने वालों के लिए है। इसमें लक्ष्य तय करना, सबूत जुटाना, weekly actions चुनना और नतीजों को track करना सिखाया गया है।`,
      bulletPoints: [
        `${topic} में सबसे पहले क्या करना चाहिए और क्या नहीं।`,
        `${niche} में काम करने वाला repeatable weekly system।`,
        'तीस दिन में नतीजे measure करने का सरल तरीका।',
        'आम गलतियाँ और उनसे बचने का practical तरीका।',
      ],
      cta: '🔔 ऐसे practical creator guides के लिए subscribe करें!\n💬 Comment में बताएं कि आप आज कौन सा कदम शुरू कर रहे हैं।',
    };
  }

  if (kind === 'hinglish') {
    return {
      hookLines: `${topic} mein agar aap bhi guesswork kar rahe ho, to ye video aapke liye hai.\n\nIs video mein hum poora step-by-step system, real examples aur practical checklist cover karenge.`,
      summary: `${topic} par ye complete guide ${niche} mein kaam karne walon ke liye hai. Isme clear goal set karna, proof collect karna, weekly actions chunna aur results track karna sikhaya gaya hai.`,
      bulletPoints: [
        `${topic} mein sabse pehle kya karna chahiye aur kya nahi.`,
        `${niche} ke liye repeatable weekly system.`,
        'Thirty days mein results measure karne ka simple tarika.',
        'Common mistakes aur unse bachne ka practical tarika.',
      ],
      cta: '🔔 Aise practical creator guides ke liye subscribe karo!\n💬 Comment mein batao ki aaj kaunsa step start kar rahe ho.',
    };
  }

  return {
    hookLines: `Struggling to get real results with ${topic}? This video breaks down the exact system, step by step.\n\nYou get the full framework, real examples and a practical checklist you can apply today.`,
    summary: `This complete guide to ${topic} is built for people working in ${niche}. It covers defining a clear outcome, collecting proof, choosing three weekly actions and reviewing one metric for thirty days.`,
    bulletPoints: [
      `What to do first with ${topic} and what to ignore.`,
      `A repeatable weekly system for ${poolText || niche}.`,
      'A simple way to measure results in thirty days.',
      'The common mistakes and how to avoid them.',
    ],
    cta: '🔔 Subscribe for more practical creator guides!\n💬 Comment below with the one step you are starting today.',
  };
}

export function buildFallbackThumbnailPrompt(options: GenerationOptions, isShorts: boolean): string {
  const { topic } = fallbackContext(options);
  const ratio = isShorts ? '9:16 vertical' : '16:9 horizontal';
  return `Cinematic ${ratio} YouTube thumbnail for "${topic}". A focused host on the right side of the frame with confident, curious expression, clean cinematic studio lighting with teal and amber rim light, subtle depth-of-field bokeh, deep charcoal background with bright accent glow. Keep the left third clean and uncluttered for bold 3D typography, no text or letters inside the generated image, ultra sharp, 8k, high contrast, scroll-stopping composition.`;
}
