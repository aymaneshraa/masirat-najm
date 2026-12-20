# Batch 755 — Career Match History and Idempotent Results

## Delivered
- Added a serializable `CareerMatchResult` history record with stable match ID, home/away names, final score, and UTC completion timestamp.
- Extended `CareerSaveData` with a 25-entry newest-first result history and a persistent set/list of every registered match ID. Existing career saves remain readable because the new fields are optional when deserializing older JSON.
- Added `CareerProgression.RegisterMatch(matchId, homeName, awayName, homeGoals, awayGoals)`. It rejects blank IDs and returns without changing career counters if the same match ID was already registered. The full ID ledger is retained even after detailed result rows age out of the 25-row history.
- Each successfully initialized new match now receives a fresh ID. A restored match keeps the ID from its save snapshot. Full-time registration passes that ID and the actual team names to career progression.
- Added a MATCHES page to Career Hub showing up to 25 latest completed results and local completion dates.
- Removed the misleading “NEXT FIXTURE” label. The overview now identifies the selected matchup and states that fixture scheduling is not available; no fictional upcoming fixtures are displayed.
- Added editor audit coverage for duplicate match registration and updated the new-match identity audit for the new fresh-ID behavior.

## Compatibility and limitations
- Existing career totals are preserved. Older career saves deserialize with empty match-history/ID collections; results completed before this batch cannot be reconstructed retroactively.
- The game still has no season fixture scheduler, opponent calendar, or genuine upcoming-fixture data. This batch deliberately does not invent them.
- The history stores the latest 25 detailed results, while the match-ID ledger is retained to prevent a previously recorded match from being counted again after its detail row ages out.

## Validation
- GitHub file writes completed on `be-a-legend-full-unity-build`.
- Source was re-fetched for review after the edits; branch head and file contents are checked separately after this report is committed.
- The Unity Editor integration audit was added/updated but was NOT executed in this environment. No Unity Play Mode run or Android build is claimed.

## العربية
تم ربط نهاية المباراة بمعرّف ثابت، وإضافة سجل نتائج محفوظ للمباريات المكتملة، مع منع احتساب المباراة نفسها مرتين حتى بعد خروج تفاصيلها من آخر 25 نتيجة. أُضيف تبويب MATCHES داخل Career Hub. لا يوجد حتى الآن مولّد جدول موسم أو مباريات قادمة حقيقية، لذلك تعرض الواجهة هذه الحقيقة بوضوح ولا تنشئ مواعيد وهمية.
