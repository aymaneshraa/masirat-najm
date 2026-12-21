# Original game source map for Unity migration

The files below are preserved from the original archive, not recreated.
The initial Unity import stores the full original web runtime in StreamingAssets.
Unity runtime hosting is a separate integration step; copying assets alone does not claim the game is already running inside Unity.

- Source archive: porject1.zip
- Source folder: b143
- Imported files: 297
- Imported bytes: 22988854

## Runtime script load order
1. `js/native-compat.js?v=1`
2. `js/i18n.js`
3. `js/v144-boot.js?v=144`
4. `js/data.js`
5. `js/flags.js`
6. `js/press2.js`
7. `js/kitpat.js`
8. `js/crest.js`
9. `js/core.js?v=129`
10. `js/render2d.js`
11. `js/commlines.js`
12. `js/fx.js`
13. `js/world.js`
14. `js/real.js`
15. `js/clubnames.js`
16. `js/leagues.js`
17. `js/season.js`
18. `js/guard.js`
19. `js/diag.js`
20. `js/ads.js`
21. `js/timing.js`
22. `js/app.js?v=105`
23. `js/phone.js`
24. `js/phone2.js`
25. `js/films.js`
26. `js/poster.js`
27. `js/card.js`
28. `js/ceremonies.js`
29. `js/awardscene.js`
30. `js/polish.js`
31. `vendor/mp4-muxer.js`
32. `js/goalrec.js`
33. `js/pages2.js`
34. `js/events.js`
35. `js/qteam2.js?v=129`
36. `js/v35-polish.js?v=37`
37. `js/v36-polish.js?v=37`
38. `js/v37-polish.js?v=37`
39. `js/v38-polish.js?v=38`
40. `js/v39-goalkeeper.js?v=42`
41. `js/v40-gk-anticipation.js?v=42`
42. `js/v43-dribble-polish.js?v=43`
43. `js/v44-first-touch.js?v=44`
44. `js/v45-cross-marking.js?v=45`
45. `js/v46-through-ball-marking.js?v=46`
46. `js/v47-defensive-lane-screen.js?v=47`
47. `js/v48-defensive-line-cohesion.js?v=48`
48. `js/v49-goalkeeper-defense-coordination.js?v=49`
49. `js/v50-counterattack-transition.js?v=50`
50. `js/v51-wide-counterattack-support.js?v=51`
51. `js/v52-cutback-support.js?v=52`
52. `js/v53-box-decision.js?v=53`
53. `js/v54-ai-finishing.js?v=54`
54. `js/v55-goalkeeper-technique-read.js?v=55`
55. `js/v56-goalkeeper-rebound-recovery.js?v=56`
56. `js/v57-attacking-rebound-followup.js?v=57`
57. `js/v58-woodwork-rebound-support.js?v=58`
58. `js/v59-box-aerial-duels.js?v=59`
59. `js/v60-ground-duel-support.js?v=60`
60. `js/v61-shoulder-shielding.js?v=61`
61. `js/v62-running-duel-balance.js?v=62`
62. `js/v63-duel-contact-reaction.js?v=63`
63. `js/v64-dribble-pivot-footwork.js?v=64`
64. `js/v65-body-feint.js?v=65`
65. `js/v66-skill-dribble-moves.js?v=66`
66. `js/v67-dribble-touch-duel.js?v=67`
67. `js/v68-tight-space-carry.js?v=68`
68. `js/v69-reception-carry-transition.js?v=69`
69. `js/v70-reception-180-turn.js?v=70`
70. `js/v71-pressure-aware-receive-foot.js?v=71`
71. `js/v72-kickoff-pressure-aerial-reception.js?v=72`
72. `js/v73-kickoff-player-symmetry.js?v=73`
73. `js/v74-kickoff-pressure-handoff.js?v=74`
74. `js/v75-kickoff-symmetry-guard.js?v=75`
75. `js/v76-third-man-support-runs.js?v=76`
76. `js/v77-safe-through-pass.js?v=77`
77. `js/v78-goalkeeper-rebound-reset.js?v=78`
78. `js/v79-build-check.js?v=79`
79. `js/v80-collective-defensive-cover.js?v=80`
80. `js/v81-build-up-triangles.js?v=81`
81. `js/v82-wide-channel-runs.js?v=82`
82. `js/v83-clean-tackle-timing.js?v=83`
83. `js/v84-smart-ai-substitutions.js?v=84`
84. `js/v85-counterpress-transition.js?v=85`
85. `js/v86-touchline-pressing-trap.js?v=86`
86. `js/v87-goalkeeper-distribution.js?v=87`
87. `js/v88-corner-aerial-targeting.js?v=88`
88. `js/v89-throwin-third-outlet.js?v=89`
89. `js/v90-duel-shoulder-articulation.js?v=90`
90. `js/v91-pressure-aware-support-angle.js?v=91`
91. `js/v92-ai-carry-lane-choice.js?v=92`
92. `js/v93-first-touch-protection.js?v=93`
93. `js/v94-pass-support-intelligence.js?v=94`
94. `js/v109-build-tag.js?v=109`
95. `js/v107-match-shell.js?v=107`
96. `js/v108-score-bug.js?v=108`
97. `js/v109-match-ui.js?v=109`
98. `js/v110-online.js?v=110`
99. `js/v111-online-net.js?v=111`
100. `js/v112-create-fixes.js?v=112`
101. `js/v113-hud-stats.js?v=113`
102. `js/v114-match-ui.js?v=114`
103. `js/pes.js`
104. `js/cup.js`
105. `js/edit.js`
106. `js/records.js`
107. `js/coach.js?v=129`
108. `js/competitions.js`
109. `js/player-continental.js`
110. `js/v115-menu-grid.js?v=115`
111. `js/v116-menu-palette.js?v=116`
112. `js/v117-menu-wide.js?v=117`
113. `js/v118-menu-final.js?v=118`
114. `js/v119-train.js?v=119`
115. `js/v120-hud-pause.js?v=120`
116. `js/v121-pause-settings.js?v=121`
117. `js/v122-control-model.js?v=122`
118. `js/v123-pause-card.js?v=123`
119. `js/v124-match-mode.js?v=124`
120. `js/v125-match-analysis.js?v=125`
121. `js/v126-pause-premium.js?v=126`
122. `js/v127-pause-actions.js?v=127`
123. `js/v128-substitution-interaction.js?v=128`
124. `js/v130-live-tactics.js?v=130`
125. `js/v131-player-duties.js?v=131`
126. `js/v132-goalkeeper-role-awareness.js?v=132`
127. `js/v133-fullback-channel-cover.js?v=133`
128. `js/v134-team-management.js?v=134`
129. `js/v135-menu-compact.js?v=135`
130. `js/v136-quick-snapshot-compact.js?v=136`
131. `js/v137-pause-cleanup-side-switch.js?v=137`
132. `js/v138-pause-zoom-deduplicate.js?v=138`
133. `js/v139-pause-final-layout.js?v=139`
134. `js/v140-pause-content-height.js?v=140`
135. `js/v141-setpiece-human.js?v=141`
136. `js/v142-training-v2.js?v=142`
137. `js/v143-menu-hero.js?v=143`
138. `js/v145-career-control.js?v=145`
139. `js/v146-pose-guard.js?v=146`
140. `js/orientation.js`
141. `android-adaptive.js`

## Stylesheets
- `fonts/changa.css`
- `style.css`
- `gameplay.css`
- `polish.css`
- `awardscene.css`
- `pes.css?v=129`
- `android-adaptive.css?v=36`
- `menu-v143.css?v=143`
- `inner-v149.css?v=149`

## Core gameplay and career modules
- `js/core.js` (336,545 bytes)
- `js/app.js` (229,201 bytes)
- `js/render3d.js` (90,053 bytes)
- `js/render2d.js` (12,007 bytes)
- `js/rig.js` (3,766,397 bytes)
- `js/skel.js` (96,787 bytes)
- `js/stad3d.js` (2,849,969 bytes)
- `js/season.js` (30,729 bytes)
- `js/competitions.js` (49,807 bytes)
- `js/qteam2.js` (85,653 bytes)
- `js/coach.js` (71,975 bytes)
- `js/v128-substitution-interaction.js` (10,096 bytes)
- `js/v130-live-tactics.js` (18,028 bytes)
- `js/v131-player-duties.js` (20,894 bytes)
- `js/v134-team-management.js` (22,924 bytes)
- `js/v145-career-control.js` (3,219 bytes)

## Host/runtime considerations
- Original game uses browser APIs including WebGL/canvas, JavaScript, local storage and audio.
- Android/Cordova native hooks must be checked before replacing the Cordova host with a Unity Android WebView.
- Match, career, UI and asset loading must be validated in the embedded runtime before any native Unity rewrite is considered.
