import type { PlatformRule } from "../../../services/manifest/types"
import { BaseAdapter } from "./BaseAdapter"

export class ChatGPTAdapter extends BaseAdapter {
  readonly platformId = "chatgpt"

  constructor(rule: PlatformRule | null = null) {
    super(rule)
  }
}

