import themeSource from "./themes.json";
import { z } from "zod";
import type { ThemeId } from "@/types/studio";

export type ThemeRenderer = "editorial" | "photo";

export interface ThemeDefinition {
  id: ThemeId;
  label: string;
  description: string;
  renderer: ThemeRenderer;
  tokens: {
    accent: string;
    ink: string;
    paper: string;
    surface: string;
    muted: string;
  };
  preview: {
    image: string;
    coverMode: ThemeRenderer;
  };
}

const colorToken = z.string().regex(/^#[0-9a-f]{6}$/i);
const themeDefinitionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  description: z.string().min(1),
  renderer: z.enum(["editorial", "photo"]),
  tokens: z.object({
    accent: colorToken,
    ink: colorToken,
    paper: colorToken,
    surface: colorToken,
    muted: colorToken,
  }),
  preview: z.object({
    image: z.string().min(1),
    coverMode: z.enum(["editorial", "photo"]),
  }),
});

export const themeDefinitions = z
  .array(themeDefinitionSchema)
  .min(1)
  .parse(themeSource) as ThemeDefinition[];

export const getThemeDefinition = (themeId: ThemeId) =>
  themeDefinitions.find((theme) => theme.id === themeId) || themeDefinitions[0];

export const hasThemeDefinition = (themeId: string) =>
  themeDefinitions.some((theme) => theme.id === themeId);
