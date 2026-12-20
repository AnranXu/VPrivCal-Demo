# VPrivCal

**[Try the interactive demo](https://anranxu.github.io/VPrivCal-Demo/)**

When should a wearable visual assistant warn you about potentially private information? VPrivCal lets you set preferences before use, compare them with your judgments in realistic scenes, and see exactly which reminders you enabled.

This standalone demonstration accompanies *VPrivCal: Transparent Pre-Use Calibration for Personalized Privacy Reminders in Egocentric Vision-Language Assistants* by Anran Xu, Zefan Sramek, and Hiromi Arai (CHI 2027).

## Walkthrough

1. **Set preferences.** Compare two examples in each of five categories. Choose Both, Presence only, Detail only, or Neither. Each choice sets two independent rules.
2. **Try the contextual Probe.** Mark anything that concerns you in six AI-generated scenes. You may leave a scene unmarked. Review the remaining highlighted cues. At the end, reconsider rules that disagree with your judgments.
3. **Inspect your policy.** Compare your final settings with your initial choices. Start over to try a different set of preferences.

For a short way to see how a revision works, choose Neither for children, then mark the child’s face in the living room. After the six scenes, you can turn on reminders for identifiable children without changing the rule for unidentifiable children.

### How the rules work

The six scenes contain 18 verified cues across ten category–exposure pairs. The monitor and employee badge share one cue across two regions. Clicking within a cue’s mask registers an already-considered concern. Other marks remain visible during marking but do not modify rules. A missing mark never counts as a negative judgment.

A mismatch occurs when a concern would be missed or a reminder would be shown for content you do not consider a concern. Multiple mismatches for one pair produce one follow-up. Only an explicit choice can change that pair. The final table is a preview and does not configure a device.

With a keyboard, Tab to a scene, move the crosshair using the arrow keys, and press Space to mark. Hold Shift to move faster.

## Scope and privacy

All illustrations and scenes are synthetic. Cues are predefined. The demo has no camera access, live model, accounts, analytics, questionnaires beyond calibration, or evaluation footage. It does not submit responses. Choices are held in page memory and cleared on restart or reload. GitHub Pages serves the static files and may log ordinary web requests.

## Run locally

Serve this folder with a static HTTP server, for example `python -m http.server 8000 --bind 127.0.0.1`. Open [localhost:8000](http://localhost:8000/). No build step or application dependencies are needed. Use `node --test` with Node.js 20 or later to run the policy tests.
