export type SubscriptionTier = "free" | "writer" | "studio" | "pro";

export type Chapter = {
  id: string;
  title: string;
  content: string;
  summary: string;
  status: "idea" | "draft" | "revision" | "final";
};

export type Scene = {
  id: string;
  title: string;
  chapterId: string;
  pov: string;
  status: "idea" | "draft" | "revision" | "final";
  synopsis: string;
};

export type CodexEntry = {
  id: string;
  name: string;
  type: "character" | "location" | "object" | "lore" | "research";
  aliases: string[];
  description: string;
  notes: string;
};

export type ArcProject = {
  id: string;
  title: string;
  subtitle: string;
  genre: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  chapters: Chapter[];
  scenes: Scene[];
  codex: CodexEntry[];
};

export type ProviderKey = {
  provider: "openai" | "anthropic" | "google" | "openrouter" | "custom";
  model: string;
  baseUrl?: string;
};
