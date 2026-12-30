---
name: vine
license: MIT
description: Choose and verify regression coverage when implementing behavior, fixing consequential failures, or changing tests that protect an existing guarantee. Use when an unexpected defect surfaces during a task, too.
---

# VINE

Follow the project's commands, verification policy and acceptance rules. Stay
within the authorized scope.

If the project has adopted Foundation, first read
`references/verification-evidence.md` under the managed skill or under
`agents/skills/vine/` in the verified source checkout. Follow its capture
and coverage exception rules. If the guide is unavailable, report the gap
and leave Foundation verification open.

1. **Locate the behavior.** Identify the requirement, where the caller observes
   it and one plausible mistake a test should catch. Find the owning suite and
   its existing fixtures.
2. **Establish a useful check.** For a bug, reuse a reproducer and confirm valid
   setup reaches the failing assertion before fixing when feasible. For a feature,
   choose positive, negative and boundary cases that distinguish the requirement.
   Treat an unresolved contract as exploratory. Use [triage](references/regression-triage.md)
   for blocked setup, flakes, baseline failures and incidental discoveries.
3. **Protect existing guarantees.** Add coverage only for a gap worth its cost.
   Mock boundaries only when they cannot affect the guarantee. Check
   [ownership](references/test-ownership.md) before weakening or retiring tests.
4. **Verify the final change.** Run the reproducer and applicable surrounding
   checks again after relevant edits. Use the [oracle guide](references/test-oracles.md)
   if the fix came first or the reproducer changed.
5. **Report the evidence.** State what ran, what failed or stayed untested,
   the actual chronology and what remains uncertain. For example, “The route
   test exposed the leak before the fix and passed afterward. Database tests
   passed. Browser setup failed, so the UI remains unverified.”

Use project checks directly. Follow any additional evidence procedure the
project has explicitly adopted. Project owners decide acceptance.
