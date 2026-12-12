export type VideoFormat = 'long' | 'shorts';

export interface GenerationOptions {
  topic: string;
  niche?: string;
  tone?: string;
  language?: string;
  keywords?: string;
  targetAudience?: string;
  format?: VideoFormat;
}

export interface TitleResult {
  title: string;
  charCount: number;
  ctrScore: number;
  hookType: string;
  reason: string;
}

export interface DescriptionResult {
  hookLines: string;
  chapters: { time: string; title: string }[];
  summary: string;
  bulletPoints: string[];
  cta: string;
  hashtags: string[];
  rawText: string;
}

export interface ThumbnailConcept {
  boldText: string;
  subText?: string;
  badgeText: string;
  visualPrompt: string;
  colorScheme: {
    background: string;
    text: string;
    accent: string;
  };
  compositionTip: string;
  aspectRatio?: '16:9' | '9:16';
  // Optional aliases used by the title / description / thumbnail studios.
  headline?: string;
  sublabel?: string;
  highlightWord?: string;
  statPill?: string;
  themePreset?: string;
  archetype?: string;
  aiImageUrl?: string;
  seed?: number;
}

export interface SuiteResult {
  topic: string;
  titles: TitleResult[];
  description: DescriptionResult;
  thumbnail: ThumbnailConcept;
}

export interface ScriptScene {
  timecode: string;
  sceneName: string;
  visualDirection: string;
  audioNarration: string;
  soundEffect?: string;
}

export interface FullScriptPackage {
  format: VideoFormat;
  topic: string;
  estimatedDuration: string;
  wordCount: number;
  hookSummary: string;
  scriptScenes: ScriptScene[];
  fullNarrationText: string;
  title: TitleResult;
  description: DescriptionResult;
  thumbnail: ThumbnailConcept;
}
