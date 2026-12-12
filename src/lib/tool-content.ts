export interface ToolFaq {
  q: string;
  a: string;
}

export interface ToolStep {
  title: string;
  body: string;
}

export interface ToolContent {
  eyebrow: string;
  heading: string;
  intro: string[];
  steps: ToolStep[];
  faqs: ToolFaq[];
}

export type ToolKey = 'scripts' | 'titles' | 'descriptions' | 'thumbnails';

export const toolContent: Record<ToolKey, ToolContent> = {
  scripts: {
    eyebrow: 'SCRIPT STUDIO GUIDE',
    heading: 'How the Free AI Script Generator Works',
    intro: [
      'The free AI script generator turns a single topic into a complete, retention-engineered video blueprint. Instead of a wall of text, every generation returns a scene-by-scene structure with a cold-open hook, spoken narration, camera directions, B-roll cues, sound effects and on-screen text — ready to film or paste into your teleprompter.',
      'Choose the 16:9 long-form format for 8–12 minute masterclasses or the 9:16 Shorts format for 60-second vertical videos. The generator adapts pacing, hook style and narrative arc to the format you pick, so a Short gets a three-second pattern interrupt while a long-form video gets multi-act pacing with proof points and a call to action.',
    ],
    steps: [
      {
        title: 'Enter your video topic',
        body: 'Describe the idea, keyword or working title you want to film.',
      },
      {
        title: 'Pick format, niche and pacing',
        body: 'Choose long-form 16:9 or Shorts 9:16, then set your niche and hook style.',
      },
      {
        title: 'Generate and export',
        body: 'Copy the script, review the matching title, description and thumbnail prompt, or send the narration to your teleprompter.',
      },
    ],
    faqs: [
      {
        q: 'Is this AI script generator really free?',
        a: 'Yes. Scripts are generated without a credit card, watermark or hidden credit counter. You can generate long-form and Shorts scripts and keep full commercial rights to the output.',
      },
      {
        q: 'What is included in each generated script?',
        a: 'Every package includes the hook, scene-by-scene narration, camera and B-roll directions, sound-effect cues, on-screen text suggestions, and a synchronized title, description and thumbnail prompt.',
      },
      {
        q: 'Does it work for YouTube Shorts?',
        a: 'Yes. Switch to the 9:16 Shorts format and the generator writes a 60-second vertical script with a fast hook, quick cuts and a loop-friendly ending.',
      },
      {
        q: 'Can I edit the script before filming?',
        a: 'Yes. The output is plain text, so you can edit it in the browser and then copy or export it to a teleprompter, Notion or Google Docs.',
      },
      {
        q: 'Do I need an account to generate a script?',
        a: 'No. Generation works without signing in. Creating a free username only saves your history so you can revisit past scripts.',
      },
    ],
  },
  titles: {
    eyebrow: 'TITLE & CTR LAB GUIDE',
    heading: 'How the Free AI Title Generator Works',
    intro: [
      'This free AI title generator for YouTube produces front-loaded, mobile-safe titles and scores each one for click-through potential. Titles are generated in batches so you can compare hooks side by side, then preview exactly how each title appears on desktop and mobile YouTube feeds before you publish.',
      'Every variation is checked against the 60-character mobile cut-off, so your keyword and curiosity gap stay visible instead of being hidden behind an ellipsis. Use hook styles such as viral curiosity gap, contrarian, tutorial, storytelling or direct/minimalist to match the intent of the video.',
    ],
    steps: [
      {
        title: 'Enter your topic or keyword',
        body: 'Type the subject of the video you are publishing.',
      },
      {
        title: 'Choose a hook style and niche',
        body: 'Pick the angle that fits the video: curiosity, contrarian, tutorial, story or punchy/direct.',
      },
      {
        title: 'Compare scores and previews',
        body: 'Sort by CTR score, check the desktop and mobile previews, then copy your favourite title.',
      },
    ],
    faqs: [
      {
        q: 'How does the CTR score work?',
        a: 'Each title is scored from 0–100 against patterns linked to high click-through rates: curiosity gap, specificity, emotional pull, keyword placement and mobile length. Use it to rank variations, not as a guarantee of views.',
      },
      {
        q: 'Why do YouTube titles need to stay under 60 characters?',
        a: 'Most YouTube views happen on mobile, where long titles are truncated. Keeping the hook and keyword inside the first 60 characters means viewers see the full promise of the video in feeds and search.',
      },
      {
        q: 'Can I generate titles for Shorts and long-form videos?',
        a: 'Yes. The generator works for both. Choose a shorter, punchier hook for Shorts and a more specific, search-driven title for long-form videos.',
      },
      {
        q: 'Are the generated titles unique?',
        a: 'Every batch is generated fresh from your topic, so you get new angles each time. Avoid publishing near-duplicate titles for the same topic to keep your channel library clean.',
      },
      {
        q: 'Do I need to sign in to use the title generator?',
        a: 'No. You can generate and copy titles immediately. Signing in is optional and only adds saved history.',
      },
    ],
  },
  descriptions: {
    eyebrow: 'DESCRIPTION STUDIO GUIDE',
    heading: 'How the Free AI Description Generator Works',
    intro: [
      'The free AI description generator for YouTube writes structured, SEO-ready descriptions in seconds. It front-loads a keyword-rich hook in the first two lines — the part viewers see before clicking “Show more” — then builds the rest of the description with a summary, key takeaways, timestamp chapters and hashtags.',
      'The generator creates valid 00:00 timestamp chapters automatically, so your video can qualify for chapters and Google video key-moment features. Adjust the niche, tone and video length, then edit any line before copying the description into YouTube Studio.',
    ],
    steps: [
      {
        title: 'Enter your video topic',
        body: 'Describe the video and pick the niche, tone and approximate length.',
      },
      {
        title: 'Generate the description',
        body: 'The generator writes the hook lines, summary, chapter block and hashtags.',
      },
      {
        title: 'Edit and copy',
        body: 'Tweak any line, then copy the full description straight into YouTube Studio.',
      },
    ],
    faqs: [
      {
        q: 'Does the generator create 00:00 timestamp chapters?',
        a: 'Yes. The description package includes a chapter block that starts at 00:00 and follows YouTube formatting rules, which is required for chapters to display.',
      },
      {
        q: 'Why do the first two lines of a YouTube description matter?',
        a: 'Only the first roughly 150–200 characters are shown before “Show more”. The generator puts your primary keyword and the video’s promise there so search and feed viewers see the value immediately.',
      },
      {
        q: 'Are hashtags included in the generated description?',
        a: 'Yes. Each generation adds a small set of relevant hashtags (YouTube displays up to three above the title) plus a broader keyword cluster you can edit.',
      },
      {
        q: 'Is the AI description safe for YouTube SEO?',
        a: 'It is written for humans first with natural keyword placement. Review and adjust any claim before publishing; you remain responsible for accuracy and policy compliance.',
      },
      {
        q: 'Do I need an account to generate a description?',
        a: 'No. Generation works without signing in. Signing in is optional and only saves your generated descriptions to history.',
      },
    ],
  },
  thumbnails: {
    eyebrow: 'THUMBNAIL STUDIO GUIDE',
    heading: 'How the Free AI Thumbnail Generator Works',
    intro: [
      'The free AI thumbnail generator builds a 1280×720 YouTube thumbnail in the browser, without Photoshop. Start with an AI-generated 16:9 background, add your own creator cutout, then layer bold headline text, sub-labels, stickers and optional neon rim light to make the image pop in a crowded feed.',
      'Choose a proven archetype — MrBeast-style reaction, MKBHD clean tech, Hormozi business or before/after transformation — and the studio applies a matching layout and palette. YouTube’s timestamp safe area is drawn on the canvas so the duration badge never covers your text.',
    ],
    steps: [
      {
        title: 'Generate a background',
        body: 'Enter the video topic and let the AI create a clean 16:9 scene with space for text.',
      },
      {
        title: 'Add your creator photo',
        body: 'Upload a cutout, then move, scale, flip and position it over the background.',
      },
      {
        title: 'Style and export',
        body: 'Pick a palette, add headline text and stickers, toggle rim light, then export a 1280×720 PNG.',
      },
    ],
    faqs: [
      {
        q: 'What resolution are thumbnails exported at?',
        a: '1280×720 PNG, the standard YouTube thumbnail size, with no watermark and no credit required.',
      },
      {
        q: 'Can I upload my own photo?',
        a: 'Yes. Upload a creator photo or subject cutout, then move, scale, flip and layer it over the AI background. Background removal runs in your browser.',
      },
      {
        q: 'Are the thumbnails really free and watermark-free?',
        a: 'Yes. Generation and export are free, and downloaded PNGs contain no branding. You own the result and can use it commercially.',
      },
      {
        q: 'Does the studio respect YouTube’s timestamp safe area?',
        a: 'Yes. A safe-margin overlay shows where the duration badge sits so your headline and stickers stay visible in the feed.',
      },
      {
        q: 'Do I need an account to generate a thumbnail?',
        a: 'No. You can build and export a thumbnail without signing in. An account only saves your history.',
      },
    ],
  },
};

export function faqPageSchema(faqs: ToolFaq[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };
}
