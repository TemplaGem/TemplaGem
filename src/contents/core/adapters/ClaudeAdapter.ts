import type { PlatformRule } from "../../../services/manifest/types"
import { BaseAdapter } from "./BaseAdapter"

export class ClaudeAdapter extends BaseAdapter {
  readonly platformId = "claude"

  constructor(rule: PlatformRule | null = null) {
    super(rule)
  }
}

