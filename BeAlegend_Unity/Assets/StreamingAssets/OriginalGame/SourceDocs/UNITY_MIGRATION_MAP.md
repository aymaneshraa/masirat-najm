# Original game source map for Unity migration

The files below are preserved from the original archive, not recreated.
The initial Unity import stores the full original web runtime in StreamingAssets.
Unity runtime hosting is a separate integration step; copying assets alone does not claim the game is already running inside Unity.

- Source archive: porject1.zip
- Source folder: b143
- Imported files: 282
- Imported bytes: 22939020

## Runtime script load order
1. `js/i18n.js`
2. `js/v144-boot.js?v=144`
3. `js/data.js`
4. `js/flags.js`
5. `js/press2.js`
6. `js/kitpat.js`
7. `js/crest.js`
8. `js/core.js?v=129`
9. `js/render2d.js`
10. `js/commlines.js`
11. `js/fx.js`
12. `js/world.js`
13. `js/real.js`
14. `js/clubnames.js`
15. `js/leagues.js`
16. `js/season.js`
17. `js/guard.js`
18. `js/diag.js`
19. `js/ads.js`
20. `js/timing.js`
21. `js/app.js?v=105`
22. `js/phone.js`
23. `js/phone2.js`
24. `js/films.js`
25. `js/poster.js`
26. `js/card.js`
27. `js/ceremonies.js`
28. `js/awardscene.js`
29. `js/polish.js`
30. `vendor/mp4-muxer.js`
31. `js/goalrec.js`
32. `js/pages2.js`
33. `js/events.js`
34. `js/qteam2.js?v=129`
35. `js/v35-polish.js?v=37`
36. `js/v36-polish.js?v=37`
37. `js/v37-polish.js?v=37`
38. `js/v38-polish.js?v=38`
39. `js/v39-goalkeeper.js?v=42`
40. `js/v40-gk-anticipation.js?v=42`
41. `js/v43-dribble-polish.js?v=43`
42. `js/v44-first-touch.js?v=44`
43. `js/v45-cross-marking.js?v=45`
44. `js/v46-through-ball-marking.js?v=46`
45. `js/v47-defensive-lane-screen.js?v=47`
46. `js/v48-defensive-line-cohesion.js?v=48`
47. `js/v49-goalkeeper-defense-coordination.js?v=49`
48. `js/v50-counterattack-transition.js?v=50`
49. `js/v51-wide-counterattack-support.js?v=51`
50. `js/v52-cutback-support.js?v=52`
51. `js/v53-box-decision.js?v=53`
52. `js/v54-ai-finishing.js?v=54`
53. `js/v55-goalkeeper-technique-read.js?v=55`
54. `js/v56-goalkeeper-rebound-recovery.js?v=56`
55. `js/v57-attacking-rebound-followup.js?v=57`
56. `js/v58-woodwork-rebound-support.js?v=58`
57. `js/v59-box-aerial-duels.js?v=59`
58. `js/v60-ground-duel-support.js?v=60`
59. `js/v61-shoulder-shielding.js?v=61`
60. `js/v62-running-duel-balance.js?v=62`
61. `js/v63-duel-contact-reaction.js?v=63`
62. `js/v64-dribble-pivot-footwork.js?v=64`
63. `js/v65-body-feint.js?v=65`
64. `js/v66-skill-dribble-moves.js?v=66`
65. `js/v67-dribble-touch-duel.js?v=67`
66. `js/v68-tight-space-carry.js?v=68`
67. `js/v69-reception-carry-transition.js?v=69`
68. `js/v70-reception-180-turn.js?v=70`
69. `js/v71-pressure-aware-receive-foot.js?v=71`
70. `js/v72-kickoff-pressure-aerial-reception.js?v=72`
71. `js/v73-kickoff-player-symmetry.js?v=73`
72. `js/v74-kickoff-pressure-handoff.js?v=74`
73. `js/v75-kickoff-symmetry-guard.js?v=75`
74. `js/v76-third-man-support-runs.js?v=76`
75. `js/v77-safe-through-pass.js?v=77`
76. `js/v78-goalkeeper-rebound-reset.js?v=78`
77. `js/v79-build-check.js?v=79`
78. `js/v80-collective-defensive-cover.js?v=80`
79. `js/v81-build-up-triangles.js?v=81`
80. `js/v82-wide-channel-runs.js?v=82`
81. `js/v83-clean-tackle-timing.js?v=83`
82. `js/v84-smart-ai-substitutions.js?v=84`
83. `js/v85-counterpress-transition.js?v=85`
84. `js/v86-touchline-pressing-trap.js?v=86`
85. `js/v87-goalkeeper-distribution.js?v=87`
86. `js/v88-corner-aerial-targeting.js?v=88`
87. `js/v89-throwin-third-outlet.js?v=89`
88. `js/v90-duel-shoulder-articulation.js?v=90`
89. `js/v91-pressure-aware-support-angle.js?v=91`
90. `js/v92-ai-carry-lane-choice.js?v=92`
91. `js/v93-first-touch-protection.js?v=93`
92. `js/v94-pass-support-intelligence.js?v=94`
93. `js/v109-build-tag.js?v=109`
94. `js/v107-match-shell.js?v=107`
95. `js/v108-score-bug.js?v=108`
96. `js/v109-match-ui.js?v=109`
97. `js/v110-online.js?v=110`
98. `js/v111-online-net.js?v=111`
99. `js/v112-create-fixes.js?v=112`
100. `js/v113-hud-stats.js?v=113`
101. `js/v114-match-ui.js?v=114`
102. `js/pes.js`
103. `js/cup.js`
104. `js/edit.js`
105. `js/records.js`
106. `js/coach.js?v=129`
107. `js/competitions.js`
108. `js/player-continental.js`
109. `js/v115-menu-grid.js?v=115`
110. `js/v116-menu-palette.js?v=116`
111. `js/v117-menu-wide.js?v=117`
112. `js/v118-menu-final.js?v=118`
113. `js/v119-train.js?v=119`
114. `js/v120-hud-pause.js?v=120`
115. `js/v121-pause-settings.js?v=121`
116. `js/v122-control-model.js?v=122`
117. `js/v123-pause-card.js?v=123`
118. `js/v124-match-mode.js?v=124`
119. `js/v125-match-analysis.js?v=125`
120. `js/v126-pause-premium.js?v=126`
121. `js/v127-pause-actions.js?v=127`
122. `js/v128-substitution-interaction.js?v=128`
123. `js/v130-live-tactics.js?v=130`
124. `js/v131-player-duties.js?v=131`
125. `js/v132-goalkeeper-role-awareness.js?v=132`
126. `js/v133-fullback-channel-cover.js?v=133`
127. `js/v134-team-management.js?v=134`
128. `js/v135-menu-compact.js?v=135`
129. `js/v136-quick-snapshot-compact.js?v=136`
130. `js/v137-pause-cleanup-side-switch.js?v=137`
131. `js/v138-pause-zoom-deduplicate.js?v=138`
132. `js/v139-pause-final-layout.js?v=139`
133. `js/v140-pause-content-height.js?v=140`
134. `js/v141-setpiece-human.js?v=141`
135. `js/v142-training-v2.js?v=142`
136. `js/v143-menu-hero.js?v=143`
137. `js/v145-career-control.js?v=145`
138. `js/v146-pose-guard.js?v=146`
139. `js/orientation.js`
140. `android-adaptive.js`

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
