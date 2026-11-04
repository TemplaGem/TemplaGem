import type { PlatformRule } from "../../../services/manifest/types"
import { BaseAdapter } from "./BaseAdapter"

export class DeepSeekAdapter extends BaseAdapter {
  readonly platformId = "deepseek"

  constructor(rule: PlatformRule | null = null) {
    super(rule)
  }
}

