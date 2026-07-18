import type { ArcProject } from "./types";

export const demoProject: ArcProject = {
  id: "demo-novel",
  title: "The Lantern at Blackwater",
  subtitle: "A Southern Gothic Mystery",
  genre: "Historical Mystery",
  description: "A deputy in 1948 North Carolina investigates a light that appears over a flooded town every night at midnight.",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  chapters: [
    {
      id: "chapter-1",
      title: "Chapter One — The Light",
      summary: "Eli sees the lantern on Blackwater Lake and finds a boat drifting without its owner.",
      status: "draft",
      content: "The lantern appeared at twelve minutes past midnight. It floated above Blackwater Lake where no road, porch, or living soul remained. Deputy Eli Mercer stopped his patrol car beside the drowned church steeple and watched the yellow flame move against the wind.\n\nThen the empty boat struck the shore."
    },
    {
      id: "chapter-2",
      title: "Chapter Two — What the Lake Kept",
      summary: "Eli questions the missing fisherman's family and learns the old town was flooded under suspicious circumstances.",
      status: "idea",
      content: ""
    }
  ],
  scenes: [
    {
      id: "scene-1",
      title: "Lantern over the lake",
      chapterId: "chapter-1",
      pov: "Eli Mercer",
      status: "draft",
      synopsis: "Eli witnesses the impossible light and discovers the empty fishing boat."
    },
    {
      id: "scene-2",
      title: "The Widow's Warning",
      chapterId: "chapter-2",
      pov: "Eli Mercer",
      status: "idea",
      synopsis: "Martha Vale insists her husband was called onto the lake by someone who died in 1936."
    }
  ],
  codex: [
    {
      id: "codex-eli",
      name: "Eli Mercer",
      type: "character",
      aliases: ["Deputy Mercer"],
      description: "A thirty-two-year-old county deputy and former Army mechanic. Practical, observant, and quietly superstitious.",
      notes: "Carries his father's pocket watch. Avoids deep water."
    },
    {
      id: "codex-blackwater",
      name: "Blackwater Lake",
      type: "location",
      aliases: ["The Reservoir"],
      description: "A man-made lake covering the former mill town of Saint Orison.",
      notes: "The church steeple remains visible during drought years."
    }
  ]
};

export const blankProject = (title = "Untitled Novel"): ArcProject => ({
  id: crypto.randomUUID(),
  title,
  subtitle: "",
  genre: "Fiction",
  description: "",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  chapters: [
    {
      id: crypto.randomUUID(),
      title: "Chapter One",
      summary: "",
      status: "idea",
      content: ""
    }
  ],
  scenes: [],
  codex: []
});
