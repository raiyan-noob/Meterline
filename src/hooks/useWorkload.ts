"use client";

import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import {
  WorkloadLineSchema,
  type WorkloadLine,
} from "@/lib/intake/schema";
import { getModel, MODEL_CATALOG } from "@/lib/pricing/catalog";

export const WORKLOAD_STORAGE_KEY = "meterline:workload:v1";
export const MAX_WORKLOAD_LINES = 20;
const SAVE_DEBOUNCE_MS = 300;
const STORAGE_VERSION = 1;

export interface EditableWorkloadLine extends WorkloadLine {
  uid: string;
  /** Field names inferred by plain-English AI intake (cleared once user edits a field). */
  inferred?: readonly string[];
}

const StoredLineSchema = WorkloadLineSchema.extend({
  // Allow temporarily empty label drafts in storage while full form validation enforces min(1).
  label: z.string().max(80),
  uid: z.string().min(1).max(64),
  inferred: z.array(z.string().max(40)).max(12).optional(),
}).refine((line) => getModel(line.modelId) !== undefined, {
  message: "Unknown catalog model ID",
});

const StoredWorkloadSchema = z.object({
  version: z.literal(STORAGE_VERSION),
  lines: z.array(StoredLineSchema).min(1).max(MAX_WORKLOAD_LINES),
});

function nextUid(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `line-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createDefaultLine(
  index = 1,
  initial: Partial<WorkloadLine> = {},
): EditableWorkloadLine {
  const defaultModelId = MODEL_CATALOG[0]?.id ?? "gpt-6.3-astra";
  return {
    uid: `line-${index}`,
    label: `Workload ${index}`,
    modelId: defaultModelId,
    requestsPerMonth: 50_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good_enough",
    cachedPrefixShare: 0.3,
    batchableShare: 0,
    ...initial,
  };
}

/**
 * Safely parse persisted `localStorage` JSON against Zod.
 * Returns `null` on corrupt JSON, wrong version, out-of-range values, or unknown model IDs.
 */
export function parseStoredWorkload(
  raw: string | null,
): EditableWorkloadLine[] | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    const result = StoredWorkloadSchema.safeParse(parsed);
    if (!result.success) return null;
    return result.data.lines;
  } catch {
    return null;
  }
}

export function serializeWorkload(
  lines: readonly EditableWorkloadLine[],
): string {
  return JSON.stringify({
    version: STORAGE_VERSION,
    lines,
  });
}

function readStorageSafely(): EditableWorkloadLine[] | null {
  if (typeof window === "undefined") return null;
  try {
    return parseStoredWorkload(window.localStorage.getItem(WORKLOAD_STORAGE_KEY));
  } catch {
    return null;
  }
}

function writeStorageSafely(lines: readonly EditableWorkloadLine[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(WORKLOAD_STORAGE_KEY, serializeWorkload(lines));
  } catch {
    // Ignore storage quota / private-browsing errors so the form stays usable.
  }
}

function clearStorageSafely(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(WORKLOAD_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export interface UseWorkloadResult {
  lines: readonly EditableWorkloadLine[];
  hydrated: boolean;
  addLine: (initial?: Partial<WorkloadLine>) => void;
  removeLine: (uid: string) => void;
  updateLine: (uid: string, patch: Partial<WorkloadLine>) => void;
  replaceLines: (
    next: readonly (WorkloadLine & { inferred?: readonly string[] })[],
  ) => void;
  reset: () => void;
}

export function useWorkload(): UseWorkloadResult {
  const [lines, setLines] = useState<EditableWorkloadLine[]>(() => [
    createDefaultLine(1),
  ]);
  const [hydrated, setHydrated] = useState(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Hydrate from localStorage on client mount (scheduled via microtask to avoid
  // SSR mismatch and synchronous setState-in-effect warnings).
  useEffect(() => {
    let active = true;
    const stored = readStorageSafely();
    queueMicrotask(() => {
      if (!active) return;
      if (stored && stored.length > 0) {
        setLines(stored);
      }
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Debounced persistence once initial hydration has completed.
  useEffect(() => {
    if (!hydrated) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);

    saveTimerRef.current = setTimeout(() => {
      writeStorageSafely(lines);
    }, SAVE_DEBOUNCE_MS);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [lines, hydrated]);

  function addLine(initial?: Partial<WorkloadLine>) {
    setLines((prev) => {
      if (prev.length >= MAX_WORKLOAD_LINES) return prev;
      return [
        ...prev,
        {
          ...createDefaultLine(prev.length + 1, initial),
          uid: nextUid(),
        },
      ];
    });
  }

  function removeLine(uid: string) {
    setLines((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((line) => line.uid !== uid);
    });
  }

  function updateLine(uid: string, patch: Partial<WorkloadLine>) {
    const editedKeys = new Set(Object.keys(patch));
    setLines((prev) =>
      prev.map((line) => {
        if (line.uid !== uid) return line;
        const remainingInferred = line.inferred?.filter(
          (field) => !editedKeys.has(field),
        );
        return {
          ...line,
          ...patch,
          inferred:
            remainingInferred && remainingInferred.length > 0
              ? remainingInferred
              : undefined,
        };
      }),
    );
  }

  function replaceLines(
    next: readonly (WorkloadLine & { inferred?: readonly string[] })[],
  ) {
    if (next.length === 0) return;
    const bounded = next.slice(0, MAX_WORKLOAD_LINES).map((line) => ({
      ...line,
      uid: nextUid(),
    }));
    setLines(bounded);
  }

  function reset() {
    clearStorageSafely();
    setLines([createDefaultLine(1)]);
  }

  return {
    lines,
    hydrated,
    addLine,
    removeLine,
    updateLine,
    replaceLines,
    reset,
  };
}
