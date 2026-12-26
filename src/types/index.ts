export type AIProvider = 'gemini' | 'openai' | 'mistral';

export type MediaType = 'auto_detect' | 'photo' | 'illustration' | 'vector' | 'video' | 'icon';

export type PlatformId = 
  | 'general'
  | 'adobe' 
  | 'shutterstock' 
  | 'freepik' 
  | 'getty' 
  | 'istock' 
  | 'dreamstime' 
  | 'vecteezy' 
  | '123rf' 
  | 'alamy';

export interface PlatformConfig {
  id: PlatformId;
  name: string;
  badge: string;
  logoColor: string;
  maxTitleLength: number;
  minKeywords: number;
  maxKeywords: number;
  recommendedKeywords: number;
  supportEditorial: boolean;
  csvHeaders: string[];
  description: string;
  defaultPrompt: string;
}

export interface PromptTemplate {
  id: string;
  title: string;
  category: 'Adobe' | 'Shutterstock' | 'Illustration' | 'Video' | 'Vector' | 'EPS' | 'Icons' | 'General';
  description: string;
  promptText: string;
  isDefault?: boolean;
  platformId?: PlatformId;
  updatedAt: string;
}

export interface GeneratorSettings {
  aiProvider: AIProvider;
  modelName: string;
  batchSize: number;
  titleMinLength?: number;
  titleMaxLength?: number;
  titleLength: number; // in words or chars
  descriptionMinLength?: number;
  descriptionMaxLength?: number;
  descriptionLength: number;
  keywordMinCount?: number;
  keywordMaxCount?: number;
  keywordCount: number;
  singleWordKeywords: boolean;
  enablePrefixSuffix?: boolean;
  prefix: string;
  suffix: string;
  enableNegativeKeywords?: boolean;
  negativeKeywords: string;
  negativeTitleWords: string;
  mediaType: MediaType;
  platformId: PlatformId;
  selectedPromptId: string;
  enableCustomPrompt?: boolean;
  customPrompt: string;
  autoDownloadCsv: boolean;
  themeColor: string;
  language: string;
  generatorMode?: 'metadata' | 'prompts';
  whiteBackgroundImage?: boolean;
  cameraParameters?: boolean;
  promptDetailLength?: number;
  mediaTypeHint?: string;
  enablePromptPrefix?: boolean;
  promptPrefixText?: string;
  enablePromptSuffix?: boolean;
  promptSuffixText?: string;
  enablePromptNegativeWords?: boolean;
  promptNegativeWordsText?: string;
  customPromptInstruction?: string;
  targetArtModel?: string;
  promptOutputStyle?: string;
  promptDetailLevel?: 'short' | 'balanced' | 'ultra';
  promptMinLength?: number;
  promptMaxLength?: number;
  includePromptParams?: boolean;
  enablePromptNegative?: boolean;
  promptNegativeText?: string;
  autoCopyPrompt?: boolean;
}

export interface VisionAnalysisData {
  objects: string[];
  category: string;
  dominantColors: string[];
  backgroundType: string;
  lightingStyle: string;
  composition: string;
  season?: string;
  emotionMood: string;
  businessConcept: string;
  cameraAngle: string;
  copySpaceLocation: string;
  commercialUsabilityScore: number; // 0-100
  editorialNote?: string;
}

export interface StockMetadataResult {
  id: string;
  file?: File;
  fileName: string;
  fileSize: number;
  fileType: string;
  previewUrl: string;
  uploadTimestamp: number;
  status: 'queued' | 'analyzing' | 'completed' | 'failed' | 'deferred';
  errorMessage?: string;
  
  // Generated Content
  title: string;
  description: string;
  keywords: string[];
  prompt?: string;
  negativePrompt?: string;
  mode?: 'metadata' | 'prompts';
  
  // Scores & Analytics
  seoScore: number; // 0 - 100
  keywordQualityScore: number; // 0 - 100
  commercialScore: number; // 0 - 100
  estimatedRank: 'Top 1%' | 'Top 5%' | 'Top 10%' | 'Standard';
  
  // Vision Analysis
  visionData?: VisionAnalysisData;
  
  // Duplicate Detection Flag
  isDuplicate?: boolean;
  duplicateMatches?: string[];
  
  // Selected Platform for formatting
  platformId: PlatformId;
  mediaType: MediaType;
}

export interface BatchHistoryItem {
  id: string;
  batchName: string;
  date: string;
  totalItems: number;
  completedItems: number;
  platform: PlatformId;
  aiProvider: AIProvider;
  mediaType: MediaType;
  status: 'Completed' | 'Processing' | 'Partial Failure' | 'Saved';
  avgSeoScore: number;
  results: StockMetadataResult[];
}

import { SubscriptionStatus } from './subscription';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  displayName?: string;
  username?: string;
  avatarUrl: string;
  plan: string;
  
  // Time-based Subscription System fields
  subscriptionPlan: string;
  subscriptionStatus: SubscriptionStatus;
  subscriptionStartDate: string;
  subscriptionEndDate: string;
  remainingDays: number;
  isLifetime: boolean;
  lastRenewedAt?: string;
  nextBillingDate?: string;

  contributorRole?: string;
  contributorType?: 'Photographer' | 'Illustrator' | 'Vector Artist' | 'Videographer' | 'AI Content Creator' | 'Multi-Content Contributor';
  country?: string;
  bio?: string;
  isEmailVerified?: boolean;
  marketplaces?: string[];
  accountType?: string;
  role?: string;
  monthlyGenerationsUsed?: number;
  monthlyGenerationsLimit?: number;
  aiTokensUsed?: number;
  savedPresetsCount?: number;
  joinedDate: string;
  totalMetadataGenerated?: number;
}

export interface ApiKeyItem {
  id: string;
  provider: AIProvider;
  name: string;
  maskedKey: string;
  isActive: boolean;
  lastUsed: string;
  status: 'Valid' | 'Quota Exceeded' | 'Unverified';
}

export interface AppSettingsState {
  darkMode: boolean;
  accentColor: string; // 'violet' | 'emerald' | 'blue' | 'amber' | 'rose'
  language: string;
  defaultAiProvider: AIProvider;
  defaultPlatform: PlatformId;
  defaultPromptId: string;
  defaultKeywordCount: number;
  autoSaveHistory: boolean;
  enableDuplicateDetection: boolean;
  soundEffects: boolean;
}
