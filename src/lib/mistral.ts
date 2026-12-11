import type {
  GenerationOptions,
  TitleResult,
  DescriptionResult,
  ThumbnailConcept,
  SuiteResult,
  VideoFormat,
  ScriptScene,
  FullScriptPackage,
} from './types';

export const MISTRAL_DEFAULT_MODEL = 'mistral-small-latest';

export function generateMockResults(options: GenerationOptions): SuiteResult {
  const topic = options.topic.trim() || 'How to Grow on YouTube in 2026';
  const niche = options.niche || 'Technology & Creator Economy';
  const tone = options.tone || 'Viral & High-CTR';
  const language = options.language || 'English';

  // Language-specific description content - set conditionally below
  let hookLines, summary, bulletPoints, cta, hashtags;

  if (language === 'Hindi') {
    const cleanTag = topic.toLowerCase().replace(/[^a-z0-9]/g, '');
    const nicheClean = (niche || 'Technology').toLowerCase().replace(/[^a-z0-9]/g, '');
    hashtagHindi = [`#${cleanTag}`, `#${nicheClean}`, '#ContentCreation', '#YouTubeGrowth', '#AIContent'];
    hookLines = `Looking to master ${topic}? In this video, we break down the exact blueprint, real data, and actionable steps to get ahead without the fluff.\n\nMake sure to watch until the end for the key framework that changes everything!`;
    summary = `In this comprehensive guide on ${topic}, we dissect the proven strategies, real-world case studies, and practical workflows that top creators and professionals use। चाहे आप just getting started या scaling to the next level, this video gives you an unfair advantage।`;
    bulletPoints = [
      `${topic} के लिए #1 breakthrough strategy बिना trial and error के weeks बर्बाद किए।`,
      `Exact setup, tools, and best practices ka walkthrough।`,
      `Common pitfalls jo creators time and views cost karte hain, plus kaise unhe avoid karein।`,
      `Apni own workflow par immediately apply karne योग्य actionable checklist।`,
    ];
    cta = `🔔 Free AI Content Creator ke liye weekly creator guides ke liye subscribe करें।\n👍 Agar ye video aapne madad ki, to like button dabayen aur doston saath share karein!\n💬 niche ki aapki samasya par comments karein: aapca ${topic} sabse badhkar challenge kya hai?`;
    hashtags = hashtagHindi.join(' ');
  } else if (language === 'Hinglish') {
    const cleanTag = topic.toLowerCase().replace(/[^a-z0-9]/g, '');
    const nicheClean = (niche || 'Technology').toLowerCase().replace(/[^a-z0-9]/g, '');
    hashtags = [`#${cleanTag}`, `#${nicheClean}`, '#ContentCreation', '#YouTubeGrowth', '#AIContent'];
    hookLines = `Looking to master ${topic}? In this video, we break down the exact blueprint, real data, and actionable steps to get ahead without the fluff.\n\nDosto, dekhiye taki aap sanskarsheelta se aage badh sakte bin fluff ke!`;
    summary = `In this comprehensive guide on ${topic}, we dissect the proven strategies, real-world case studies, and practical workflows that top creators and professionals use। Chahe aap shuru kar rahe hain ya scaling kar rahe hain, ye video aapko unfair advantage dega।`;
    bulletPoints = [
      `${topic} ke liye #1 breakthrough strategy bina trial and error ke weeks barbaad nahi karenge।`,
      `Exact setup, tools, aur best practices ka walkthrough।`,
      `Common pitfalls jo creators time aur views barbaad karte hain, unhe kaise avoid karein।`,
      `Apni workflow par immediately apply karne wale actionable checklist।`,
    ];
    cta = `🔔 Free AI Content Creator ke liye weekly creator guides ke liye subscribe karein!\n👍 Agar ye video aapne madad ki, to like karein aur doston saath share karein!\n💬 niche ki aapki samasya par comments karein: aapca ${topic} sabse bada challenge kya hai?`;
  } else {
    // English (default)
    const cleanTag = topic.toLowerCase().replace(/[^a-z0-9]/g, '');
    const nicheClean = (niche || 'Technology').toLowerCase().replace(/[^a-z0-9]/g, '');
    hashtags = [`#${cleanTag}`, `#${nicheClean}`, '#ContentCreation', '#YouTubeGrowth', '#AIContent'];
    hookLines = `Looking to master ${topic}? In this video, we break down the exact blueprint, real data, and actionable steps to get ahead without the fluff.\n\nMake sure to watch until the end for the key framework that changes everything!`;
    summary = `In this comprehensive guide on ${topic}, we dissect the proven strategies, real-world case studies, and practical workflows that top creators and professionals use. Whether you are just getting started or scaling to the next level, this video gives you an unfair advantage.`;
    bulletPoints = [
      `The #1 breakthrough strategy for ${topic} without wasting weeks of trial and error.`,
      `A walkthrough of the exact setup, tools, and best practices.`,
      `Common pitfalls that cost creators time and views, plus how to avoid them.`,
      `Actionable checklist you can apply immediately to your own workflow.`,
    ];
    cta = `🔔 Subscribe to Free AI Content Creator for weekly creator guides!\n👍 If this video helped you, smash the like button and share it with a friend.\n💬 Leave a comment below: What is your biggest challenge with ${topic}?`;
  }

  const chapters = [
    { time: '00:00', title: `The Truth About ${topic}` },
    { time: '01:45', title: 'The Costly Mistake to Avoid' },
    { time: '04:12', title: 'Step-by-Step Implementation Strategy' },
    { time: '08:30', title: 'Real Examples & Case Study' },
    { time: '11:15', title: 'Pro Tips & Future Roadmap' },
    { time: '13:40', title: 'Actionable Checklist & Next Steps' },
  ];

  const rawDescription = `${hookLines}

━━━━━━━━━━━━━━━━━━━━━━━━━━
⏱️ TIMESTAMPS:
${chapters.map((c) => `${c.time} - ${c.title}`).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━
📌 WHAT YOU WILL LEARN:
${bulletPoints.map((b) => `• ${b}`).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━
🚀 SUMMARY:
${summary}

━━━━━━━━━━━━━━━━━━━━━━━━━━
🔗 RESOURCES & COMMUNITY:
• Free Creator Suite: https://freeaicontentcreator.com
• Join the Community: https://freeaicontentcreator.com/community

${cta}

━━━━━━━━━━━━━━━━━━━━━━━━━━
🏷️ TAGS & HASHTAGS:
${hashtags.join(' ')}`;

  const description: DescriptionResult = {
    hookLines,
    chapters,
    summary,
    bulletPoints,
    cta,
    hashtags,
    rawText: rawDescription,
  };

  const thumbnail: ThumbnailConcept = {
    boldText: "DON'T DO THIS!",
    subText: 'The 2026 Blueprint',
    badgeText: 'MUST WATCH',
    visualPrompt: `A vibrant high-contrast YouTube thumbnail. On the left side: an expressive creator looking shocked at a holographic screen displaying glowing metrics and charts for "${topic}". On the right side: bold cinematic 3D yellow typography reading "DON'T DO THIS!" with dramatic neon rim lighting, deep charcoal background, 8k resolution, crisp commercial YouTube thumbnail aesthetic.`,
    colorScheme: {
      background: '#121212',
      text: '#FFDF00',
      accent: '#0070F3',
    },
    compositionTip:
      'Keep text under 4 words, placed strictly on the left or top right to avoid YouTube’s bottom-right video duration timestamp badge.',
    aspectRatio: '16:9',
  };

  return {
    topic,
    titles,
    description,
    thumbnail,
  };
}

export function generateMockScriptPackage(
  format: VideoFormat,
  options: GenerationOptions
): FullScriptPackage {
  const topic = options.topic.trim() || 'How to Build an AI Agent in 2026';
  const niche = options.niche || 'Tech & AI';

  if (format === 'shorts') {
    const scriptScenes: ScriptScene[] = [
      {
        timecode: '0:00 - 0:03',
        sceneName: '⚡ The 3-Second Visual Hook',
        visualDirection:
          'FAST ZOOM-IN to speaker looking intense into camera. Bold on-screen kinetic captions: "STOP DOING THIS WITH AI". Fast glitch transition.',
        audioNarration:
          'If you are still trying to master AI the old way in 2026, you are wasting 90% of your time.',
        soundEffect: '💥 Heavy cinematic impact + Vinyl record stop',
      },
      {
        timecode: '0:03 - 0:15',
        sceneName: '❌ The Costly Trap',
        visualDirection:
          'Screen recording B-roll showing frantic typing, error red screens, and frustrated creator face. Red cross watermark stamp.',
        audioNarration:
          'Everyone thinks you need complex code or expensive subscriptions. But top creators discovered this single hidden trick instead.',
        soundEffect: '🔊 Fast digital swoosh + glitch',
      },
      {
        timecode: '0:15 - 0:38',
        sceneName: '💡 The Step-by-Step Breakdown',
        visualDirection:
          'Side-by-side screen capture showing the exact free tool interface. Clean highlighted yellow arrow pointing at the core toggle.',
        audioNarration:
          `Step one: Go to Free AI Content Creator. Step two: Plug in your concept for ${topic}. In literally four seconds, it crafts your hook, ranking metadata, and clickable thumbnail framing.`,
        soundEffect: '✨ Subtle mouse click + high-tech chime',
      },
      {
        timecode: '0:38 - 0:52',
        sceneName: '📈 The Proof & Transformation',
        visualDirection:
          'Chart going up steeply with green view counter ticking from 1.2K to 142K views. Creator smiling with thumbs up.',
        audioNarration:
          'This exact framework pulled over one hundred thousand views on our very first attempt, with zero ad spend.',
        soundEffect: '🔔 Cash register ding / notification chime',
      },
      {
        timecode: '0:52 - 1:00',
        sceneName: '🔄 The Infinite Retention Loop',
        visualDirection:
          'Kinetic text caption overlay: "SAVE THIS" and subscribe bell animation. Seamless transition back to frame 1.',
        audioNarration:
          'Hit subscribe right now so you never miss a guide, and remember...',
        soundEffect: '💨 Fast whoosh into loop restart',
      },
    ];

    const fullNarration = scriptScenes.map((s) => s.audioNarration).join(' ');
    const wordCount = fullNarration.split(/\s+/).filter(Boolean).length;

    const title: TitleResult = {
      title: `Stop Doing ${topic} Like This! #shorts`,
      charCount: `Stop Doing ${topic} Like This! #shorts`.length,
      ctrScore: 98,
      hookType: 'Urgent Scroll-Stopper',
      reason: 'Designed specifically for the vertical Shorts feed to immediately halt swipe inertia.',
    };

    const description: DescriptionResult = {
      hookLines: `The #1 mistake with ${topic} and the secret framework to fix it in 60 seconds! ⚡`,
      chapters: [],
      summary: `Quick actionable YouTube Short showing the exact blueprint for ${topic}.`,
      bulletPoints: ['Why 90% fail at this in 2026', 'The exact 4-second fix', 'Free tool walkthrough'],
      cta: '👉 Subscribe @FreeAIContentCreator for daily viral creator secrets!',
      hashtags: ['#shorts', '#viral', '#youtubeautomation', '#contentcreator', '#2026'],
      rawText: `The #1 mistake with ${topic} and the secret framework to fix it in 60 seconds! ⚡

👉 Full tools & guides: https://freeaicontentcreator.com

Subscribe for daily creator secrets!
#shorts #viral #contentcreator #aitools #youtube`,
    };

    const thumbnail: ThumbnailConcept = {
      boldText: 'STOP DOING THIS!',
      subText: '60s Secret',
      badgeText: 'VIRAL SHORT',
      visualPrompt: `Vertical 9:16 aspect ratio YouTube Shorts thumbnail cover. Centered close-up expressive face looking directly into lens with extreme curiosity. Giant bold neon-yellow text reading "STOP DOING THIS!" centered horizontally. Dark cyberpunk background with faint blue/violet ambient lighting, 8k crisp portrait photography.`,
      colorScheme: {
        background: '#0a0a0a',
        text: '#FFDF00',
        accent: '#FF0080',
      },
      compositionTip:
        'Vertical 9:16 ratio with all core text and faces inside the safe center area (avoiding top YouTube Shorts bar and bottom description overlay).',
      aspectRatio: '9:16',
    };

    return {
      format: 'shorts',
      topic,
      estimatedDuration: '0:58 (Shorts Standard)',
      wordCount,
      hookSummary: '3-Second Pattern Interrupt + Negative Constraint ("Stop Doing This") + Seamless Retention Loop Outro',
      scriptScenes,
      fullNarrationText: fullNarration,
      title,
      description,
      thumbnail,
    };
  }

  const scriptScenes: ScriptScene[] = [
    {
      timecode: '0:00 - 0:45',
      sceneName: 'Act 1: The 15-Second Cold Open Hook',
      visualDirection:
        'Dramatic wide-angle camera shot. Host standing in front of studio backdrop. Quick cuts to startling statistics and proof screenshots on screen. Low-frequency cinematic rumble in background.',
      audioNarration:
        `What if everything you have been told about ${topic} is completely backwards? In the next ten minutes, I am going to reveal the exact blueprint that took us from zero traction to consistent algorithmic recommendations. No fluff, no theory, just the raw step-by-step system.`,
      soundEffect: '🎬 Cinematic bass hit + ambient rising tension',
    },
    {
      timecode: '0:45 - 2:30',
      sceneName: 'Act 2: The Core Dilemma & Why Most Fail',
      visualDirection:
        'Switch to medium close-up. Host draws on digital whiteboard or displays animated graphics comparing the "Old Way" vs "New 2026 System". Highlighting bottlenecks.',
      audioNarration:
        'Most people start by jumping straight into execution without structuring their hook or audience intent. When the YouTube algorithm serves your video to the first 500 test viewers, they bounce in the first 30 seconds. That kills your retention curve immediately.',
      soundEffect: '📉 Buzzer sound + descending tone',
    },
    {
      timecode: '2:30 - 6:15',
      sceneName: 'Act 3: The Step-by-Step Blueprint (The Meat)',
      visualDirection:
        'Crisp screencast demonstration. Highlighted cursor, key takeaway callouts pop up on the lower third of the screen in clean Geist typography.',
      audioNarration:
        `Let’s look at the implementation. Pillar one is front-loading your searchable terms so mobile screens never cut you off. Pillar two is psychological hook matching: pairing curiosity with proven credibility. Notice how each title variation targets a specific emotional driver.`,
      soundEffect: '🖱️ Soft click + subtle futuristic UI whooshes',
    },
    {
      timecode: '6:15 - 8:45',
      sceneName: 'Act 4: Live Case Study & Secret Multipliers',
      visualDirection:
        'Real-time split screen showing YouTube Studio analytics dashboard: CTR curve exceeding 11.4% and average percentage viewed over 65%.',
      audioNarration:
        'Here is the proof from our recent test. When we paired this exact structured description with a high-contrast thumbnail, impressions spiked by three hundred percent in forty-eight hours.',
      soundEffect: '🔔 Success notification chime',
    },
    {
      timecode: '8:45 - 10:15',
      sceneName: 'Act 5: Final Checklist & Seamless Next Video CTA',
      visualDirection:
        'Host back on camera. End-screen template cards appear on top-right pointing to the next playlist. Animated subscribe button.',
      audioNarration:
        'You now have the full playbook. To automate this whole process in under thirty seconds, head over to freeaicontentcreator.com. Don’t forget to check the next video on your screen right now to double your watch time!',
      soundEffect: '🎵 Upbeat modern lo-fi outro music fade-in',
    },
  ];

  const fullNarration = scriptScenes.map((s) => s.audioNarration).join('\n\n');
  const wordCount = fullNarration.split(/\s+/).filter(Boolean).length;

  const title: TitleResult = {
    title: `The ${topic} Masterclass (What They Don't Tell You)`,
    charCount: `The ${topic} Masterclass (What They Don't Tell You)`.length,
    ctrScore: 95,
    hookType: 'Authority & Insider Secret',
    reason: 'Positions the video as a definitive, high-value guide containing guarded insights.',
  };

  const description: DescriptionResult = {
    hookLines: `Master ${topic} with this comprehensive step-by-step masterclass.\n\nIn this video, we dissect the complete system, from foundational setup to advanced algorithm retention strategies.`,
    chapters: [
      { time: '00:00', title: 'The Cold Open Hook' },
      { time: '00:45', title: 'Why 99% Fail at This' },
      { time: '02:30', title: 'The 3-Pillar Framework' },
      { time: '06:15', title: 'Real Analytics & Case Study' },
      { time: '08:45', title: 'Actionable Checklist & Next Steps' },
    ],
    summary: `A complete masterclass breaking down the proven frameworks behind ${topic}.`,
    bulletPoints: [
      'The exact retention blueprint for high watch time',
      'How to avoid the fatal 30-second viewer drop-off',
      'Real-world case study with analytics data',
      'Free creator workflow checklist',
    ],
    cta: '🔔 Subscribe for weekly creator masterclasses!\n💬 Comment below with your biggest takeaway.',
    hashtags: ['#YouTubeGrowth', '#ContentCreation', '#Algorithm2026', '#VideoStrategy'],
    rawText: `Master ${topic} with this comprehensive step-by-step masterclass.

In this video, we dissect the complete system, from foundational setup to advanced algorithm retention strategies.

━━━━━━━━━━━━━━━━━━━━━━━━━━
⏱️ TIMESTAMPS:
00:00 - The Cold Open Hook
00:45 - Why 99% Fail at This
02:30 - The 3-Pillar Framework
06:15 - Real Analytics & Case Study
08:45 - Actionable Checklist & Next Steps

━━━━━━━━━━━━━━━━━━━━━━━━━━
📌 WHAT YOU WILL LEARN:
• The exact retention blueprint for high watch time
• How to avoid the fatal 30-second viewer drop-off
• Real-world case study with analytics data
• Free creator workflow checklist

━━━━━━━━━━━━━━━━━━━━━━━━━━
🔗 RESOURCES & FREE SUITE:
• Free Creator Suite: https://freeaicontentcreator.com

🔔 Subscribe to Free AI Content Creator for weekly creator guides!
#YouTubeGrowth #ContentCreation #Algorithm2026 #VideoStrategy`,
  };

  const thumbnail: ThumbnailConcept = {
    boldText: 'THE MASTERCLASS',
    subText: 'The 2026 Blueprint',
    badgeText: 'FULL GUIDE',
    visualPrompt: `Cinematic 16:9 YouTube thumbnail. On the left: focused tech creator in studio lighting holding a tablet showing glowing analytics charts for "${topic}". On the right: massive bold 3D typography in electric yellow and pure white reading "THE MASTERCLASS". Dark obsidian background with vibrant cyan rim light reflections, 8k resolution, crisp studio finish.`,
    colorScheme: {
      background: '#121212',
      text: '#FFDF00',
      accent: '#0070F3',
    },
    compositionTip:
      'Keep text strictly on the left/top to avoid YouTube’s bottom-right video duration timestamp badge.',
    aspectRatio: '16:9',
  };

  return {
    format: 'long',
    topic,
    estimatedDuration: '10:15 min (Long-form)',
    wordCount,
    hookSummary: 'Open Curiosity Gap + High Authority Stance + 5-Act Structural Retention Arc',
    scriptScenes,
    fullNarrationText: fullNarration,
    title,
    description,
    thumbnail,
  };
}

export async function callMistralAIScriptPackage(
  apiKey: string,
  format: VideoFormat,
  options: GenerationOptions
): Promise<FullScriptPackage> {
  const isShorts = format === 'shorts';

  const prompt = `You are a world-class YouTube Scriptwriter and Algorithm Retention Engineer.
Generate a complete, production-ready YouTube script package for:
- Format: ${isShorts ? 'YouTube Shorts / TikTok / Reels (9:16 vertical, fast-paced under 60 seconds)' : 'Long-Form YouTube Video (16:9 horizontal, 8-12 minutes)'}
- Topic: "${options.topic}"
- Niche: "${options.niche || 'General'}"
- Tone: "${options.tone || 'Viral & High-CTR'}"

Respond strictly with a JSON object with this schema:
{
  "estimatedDuration": "string",
  "hookSummary": "string",
  "scriptScenes": [
    {
      "timecode": "string",
      "sceneName": "string",
      "visualDirection": "string (specific B-roll, camera movement, on-screen text graphics)",
      "audioNarration": "string (exact spoken words)",
      "soundEffect": "string (SFX cues)"
    }
  ],
  "title": {
    "title": "string (under 60 chars)",
    "charCount": number,
    "ctrScore": number,
    "hookType": "string",
    "reason": "string"
  },
  "description": {
    "hookLines": "string",
    "chapters": [{ "time": "00:00", "title": "string" }],
    "summary": "string",
    "bulletPoints": ["string", "string"],
    "cta": "string",
    "hashtags": ["#tag1", "#tag2", "#tag3"]
  },
  "thumbnail": {
    "boldText": "string",
    "subText": "string",
    "badgeText": "string",
    "visualPrompt": "string",
    "colorScheme": { "background": "hex", "text": "hex", "accent": "hex" },
    "compositionTip": "string"
  }
}
Do not include any text outside the JSON object.`;

  try {
    const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: MISTRAL_DEFAULT_MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      throw new Error(`Mistral API Error (${response.status})`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    const parsed = JSON.parse(content);

    const fullNarration = (parsed.scriptScenes || [])
      .map((s: ScriptScene) => s.audioNarration)
      .join('\n\n');
    const wordCount = fullNarration.split(/\s+/).filter(Boolean).length;

    const chaptersFormatted = (parsed.description.chapters || [])
      .map((c: { time: string; title: string }) => `${c.time} - ${c.title}`)
      .join('\n');

    const rawDescription = `${parsed.description.hookLines || ''}

${chaptersFormatted ? `━━━━━━━━━━━━━━━━━━━━━━━━━━\n⏱️ TIMESTAMPS:\n${chaptersFormatted}\n` : ''}
━━━━━━━━━━━━━━━━━━━━━━━━━━
🔗 RESOURCES:
• Free Creator Suite: https://freeaicontentcreator.com

${parsed.description.cta || ''}
${(parsed.description.hashtags || []).join(' ')}`;

    return {
      format,
      topic: options.topic,
      estimatedDuration: parsed.estimatedDuration || (isShorts ? '0:58' : '9:30 min'),
      wordCount,
      hookSummary: parsed.hookSummary || 'High-retention psychological structure',
      scriptScenes: parsed.scriptScenes,
      fullNarrationText: fullNarration,
      title: {
        ...parsed.title,
        charCount: parsed.title.title.length,
      },
      description: {
        ...parsed.description,
        rawText: rawDescription,
      },
      thumbnail: {
        ...parsed.thumbnail,
        aspectRatio: isShorts ? '9:16' : '16:9',
      },
    };
  } catch (error) {
    console.warn('Mistral Script call failed, using mock generator:', error);
    return generateMockScriptPackage(format, options);
  }
}

export async function callMistralAI(
  apiKey: string,
  options: GenerationOptions
): Promise<SuiteResult> {
  const prompt = `You are an elite YouTube Growth Strategist & Algorithm Engineer.
The user wants to generate complete high-CTR YouTube metadata for:
- Video Topic: "${options.topic}"
- Niche: "${options.niche || 'General'}"
- Tone: "${options.tone || 'Viral & High-CTR'}"
- Target Audience: "${options.targetAudience || 'Content Creators'}"
- Extra Keywords: "${options.keywords || 'None'}"

Respond STRICTLY with a valid JSON object with the following schema:
{
  "titles": [
    {
      "title": "string (under 60 chars)",
      "charCount": number,
      "ctrScore": number (80-99),
      "hookType": "string",
      "reason": "string"
    }
  ],
  "description": {
    "hookLines": "string (first 2-3 lines)",
    "chapters": [
      { "time": "00:00", "title": "string" }
    ],
    "summary": "string",
    "bulletPoints": ["string", "string", "string"],
    "cta": "string",
    "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"]
  },
  "thumbnail": {
    "boldText": "string (2-4 words max, punchy)",
    "subText": "string",
    "badgeText": "string (e.g. MUST WATCH, NEW)",
    "visualPrompt": "string (detailed image generation prompt for Midjourney/FLUX)",
    "colorScheme": {
      "background": "hex string",
      "text": "hex string",
      "accent": "hex string"
    },
    "compositionTip": "string"
  }
}
Do not include any markdown wrappers or text outside the JSON object.`;

  try {
    const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: MISTRAL_DEFAULT_MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`Mistral API Error (${response.status}): ${errBody}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    const parsed = JSON.parse(content);

    const chaptersFormatted = (parsed.description.chapters || [])
      .map((c: { time: string; title: string }) => `${c.time} - ${c.title}`)
      .join('\n');

    const bulletsFormatted = (parsed.description.bulletPoints || [])
      .map((b: string) => `• ${b}`)
      .join('\n');

    const rawDescription = `${parsed.description.hookLines || ''}

━━━━━━━━━━━━━━━━━━━━━━━━━━
⏱️ TIMESTAMPS:
${chaptersFormatted}

━━━━━━━━━━━━━━━━━━━━━━━━━━
📌 WHAT YOU WILL LEARN:
${bulletsFormatted}

━━━━━━━━━━━━━━━━━━━━━━━━━━
🚀 SUMMARY:
${parsed.description.summary || ''}

━━━━━━━━━━━━━━━━━━━━━━━━━━
🔗 RESOURCES & COMMUNITY:
• Free Creator Suite: https://freeaicontentcreator.com

${parsed.description.cta || ''}

━━━━━━━━━━━━━━━━━━━━━━━━━━
🏷️ TAGS & HASHTAGS:
${(parsed.description.hashtags || []).join(' ')}`;

    return {
      topic: options.topic,
      titles: parsed.titles.map((t: any) => ({
        ...t,
        charCount: t.title.length,
      })),
      description: {
        ...parsed.description,
        rawText: rawDescription,
      },
      thumbnail: parsed.thumbnail,
    };
  } catch (error) {
    console.warn('Mistral AI call failed, falling back to mock engine:', error);
    return generateMockResults(options);
  }
}
