const STORAGE_KEY = "nullspan.ops.v1"

type Env = "PROD" | "STAGING"

type PersistedState = {
  ackedAlertIds: string[]
  mutedModelIds: string[]
  env: Env
  pingEnabled: boolean
}

const DEFAULT: PersistedState = {
  ackedAlertIds: [],
  mutedModelIds: [],
  env: "PROD",
  pingEnabled: false,
}

export function loadPersisted(): PersistedState {
  if (typeof window === "undefined") return DEFAULT
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT
    const parsed = JSON.parse(raw) as Partial<PersistedState>
    return {
      ackedAlertIds: Array.isArray(parsed.ackedAlertIds) ? parsed.ackedAlertIds : [],
      mutedModelIds: Array.isArray(parsed.mutedModelIds) ? parsed.mutedModelIds : [],
      env: parsed.env === "STAGING" ? "STAGING" : "PROD",
      pingEnabled: parsed.pingEnabled === true,
    }
  } catch {
    return DEFAULT
  }
}

export function savePersisted(state: PersistedState): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage quota exceeded or private browsing — fail silently
  }
}
