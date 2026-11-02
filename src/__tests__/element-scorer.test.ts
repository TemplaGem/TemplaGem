import { describe, expect, it } from "vitest"

import {
  calculateElementScore,
  scoreCandidateInputs,
  SCORING_WEIGHTS
} from "../contents/core/discovery/element-scorer"

describe("element-scorer (Separate Input Candidate Scoring)", () => {
  it("calculates element score using SCORING_WEIGHTS for a well-formed prompt input", () => {
    const form = document.createElement("form")
    const textarea = document.createElement("textarea")
    textarea.setAttribute("role", "textbox")
    textarea.setAttribute("aria-multiline", "true")
    form.appendChild(textarea)

    const sendBtn = document.createElement("button")
    sendBtn.setAttribute("aria-label", "Send prompt")
    form.appendChild(sendBtn)
    document.body.appendChild(form)

    textarea.getBoundingClientRect = () => ({
      top: 850,
      bottom: 950,
      left: 100,
      right: 500,
      width: 400,
      height: 100,
      x: 100,
      y: 850,
      toJSON: () => {}
    })

    const score = calculateElementScore(textarea, 1000)

    // Expected score breakdown:
    // Bottom viewport: +50
    // Width > 250: +20
    // Height 20..400: +15
    // Role textbox: +10
    // Textarea: +10
    // Aria multiline: +5
    // Form parent: +15
    // Nearby submit: +25
    // Total = 150
    expect(score).toBe(
      SCORING_WEIGHTS.GEOMETRY_BOTTOM_VIEWPORT +
        SCORING_WEIGHTS.WIDTH_DESKTOP +
        SCORING_WEIGHTS.HEIGHT_PROMPT +
        SCORING_WEIGHTS.ROLE_TEXTBOX +
        SCORING_WEIGHTS.TEXTAREA_TAG +
        SCORING_WEIGHTS.ARIA_MULTILINE +
        SCORING_WEIGHTS.FORM_PARENT +
        SCORING_WEIGHTS.SUBMIT_BUTTON_NEARBY
    )
    expect(score).toBeGreaterThanOrEqual(SCORING_WEIGHTS.MINIMUM_PASSING_SCORE)
  })

  it("returns null when no candidate meets MINIMUM_PASSING_SCORE", () => {
    document.body.innerHTML = ""
    const div = document.createElement("div")
    div.setAttribute("contenteditable", "false")
    document.body.appendChild(div)

    const best = scoreCandidateInputs([div])
    expect(best).toBeNull()
  })

  it("handles empty document or zero candidates safely", () => {
    document.body.innerHTML = ""
    expect(scoreCandidateInputs([])).toBeNull()
  })
})
