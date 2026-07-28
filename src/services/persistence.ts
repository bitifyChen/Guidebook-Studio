import { openDB, type DBSchema } from "idb";
import type { StudioProject } from "@/types/studio";

interface StudioDatabase extends DBSchema {
  projects: {
    key: string;
    value: StudioProject;
    indexes: { "by-updatedAt": string };
  };
  assets: {
    key: string;
    value: {
      key: string;
      projectId: string;
      assetId: string;
      blob: Blob;
    };
    indexes: { "by-projectId": string };
  };
}

const databasePromise = openDB<StudioDatabase>("guidebook-studio", 2, {
  upgrade(database) {
    if (!database.objectStoreNames.contains("projects")) {
      const store = database.createObjectStore("projects", { keyPath: "id" });
      store.createIndex("by-updatedAt", "updatedAt");
    }
    if (!database.objectStoreNames.contains("assets")) {
      const store = database.createObjectStore("assets", { keyPath: "key" });
      store.createIndex("by-projectId", "projectId");
    }
  },
});

const cloneProject = (project: StudioProject): StudioProject =>
  JSON.parse(JSON.stringify(project)) as StudioProject;

const dataUrlToBlob = (value: string) => {
  const [metadata, encoded = ""] = value.split(",");
  const mimeType =
    /data:([^;]+)/.exec(metadata)?.[1] || "application/octet-stream";
  const binary = atob(encoded);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new Blob([bytes], { type: mimeType });
};

const blobToDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("本機圖片資產無法讀取。"));
    reader.readAsDataURL(blob);
  });

const replaceAssetUrl = (
  project: StudioProject,
  assetId: string,
  value: string,
) => {
  const asset = project.assets.find((entry) => entry.id === assetId);
  if (asset) asset.url = value;
  project.document.pages.forEach((page) => {
    page.objects.forEach((object) => {
      if (object.assetId === assetId) {
        object.src = value;
        object.assetUrl = value;
      }
    });
  });
};

const hydrateProject = async (project: StudioProject) => {
  const database = await databasePromise;
  const hydrated = cloneProject(project);
  for (const asset of hydrated.assets.filter(
    (entry) => entry.source === "local",
  )) {
    if (!asset.url.startsWith("asset://")) continue;
    const record = await database.get("assets", `${hydrated.id}:${asset.id}`);
    if (!record) continue;
    replaceAssetUrl(hydrated, asset.id, await blobToDataUrl(record.blob));
  }
  return hydrated;
};

export const saveStudioProject = async (project: StudioProject) => {
  const database = await databasePromise;
  const stored = cloneProject(project);
  const validAssetKeys = new Set<string>();
  for (const asset of project.assets.filter(
    (entry) => entry.source === "local",
  )) {
    const key = `${project.id}:${asset.id}`;
    validAssetKeys.add(key);
    if (asset.url.startsWith("data:")) {
      await database.put("assets", {
        key,
        projectId: project.id,
        assetId: asset.id,
        blob: dataUrlToBlob(asset.url),
      });
      replaceAssetUrl(stored, asset.id, `asset://${asset.id}`);
    }
  }
  const existingAssetKeys = await database.getAllKeysFromIndex(
    "assets",
    "by-projectId",
    project.id,
  );
  await Promise.all(
    existingAssetKeys
      .filter((key) => !validAssetKeys.has(String(key)))
      .map((key) => database.delete("assets", key)),
  );
  await database.put("projects", stored);
};

export const getStudioProject = async (id: string) => {
  const database = await databasePromise;
  const project = await database.get("projects", id);
  return project ? hydrateProject(project) : undefined;
};

export const listStudioProjects = async () => {
  const database = await databasePromise;
  const projects = await database.getAllFromIndex("projects", "by-updatedAt");
  return projects.sort(
    (first, second) =>
      new Date(second.updatedAt).getTime() -
      new Date(first.updatedAt).getTime(),
  );
};

export const removeStudioProject = async (id: string) => {
  const database = await databasePromise;
  const assetKeys = await database.getAllKeysFromIndex(
    "assets",
    "by-projectId",
    id,
  );
  await Promise.all(assetKeys.map((key) => database.delete("assets", key)));
  await database.delete("projects", id);
};
