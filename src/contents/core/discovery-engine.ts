/**
 * Discovery Engine re-export entrypoint for backward compatibility.
 * The discovery engine is decomposed into modular tiers and scoring strategy under `./discovery/`:
 * - `tier1-manifest.ts`: Platform rule and manifest selector queries
 * - `tier2-heuristic.ts`: Heuristic and accessibility candidate matching
 * - `tier3-focus.ts`: Event-driven focusin input capture
 * - `element-scorer.ts`: Dedicated candidate scoring and weight computation
 * - `discovery-utils.ts`: Shared DOM predicates and visibility checks
 * - `container-discovery.ts`: Container and submit button discovery
 */

export * from "./discovery"
