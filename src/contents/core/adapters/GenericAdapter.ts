import type { PlatformRule } from "../../../services/manifest/types"
import { BaseAdapter } from "./BaseAdapter"

export class GenericAdapter extends BaseAdapter {
  readonly platformId = "generic"

  constructor(rule: PlatformRule | null = null) {
    super(rule)
  }
}

