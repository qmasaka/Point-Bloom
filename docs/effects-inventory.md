# Инвентарь эффектов (для переноса на WebGPU)

Сгенерировано `node dev/effects-inventory.mjs`. Не редактировать руками.

## Шейдеры (GLSL), строк

| Шейдер | Строк | Назначение |
|---|---:|---|
| common | 2033 | общий код: шум, смещения всех эффектов, зоны, руки, физика |
| vert | 3192 | вершинный шейдер точек (подключает common) |
| frag | 80 | фрагментный шейдер точек |
| lineVert | 2120 | вершинный шейдер линий «Связи» |
| lineFrag | 65 | фрагментный шейдер линий «Связи» |
| scopeVert | 2102 | вершинный шейдер линии «Осциллограф» |
| scopeFrag | 12 | фрагментный шейдер линии «Осциллограф» |

Значений кадра (uniform) всего: **204**; условий включения эффекта в шейдере: **59**.

## Эффекты

«Строк в vert» это размер защищённого блока шейдера, который работает только при включённом эффекте: грубая оценка веса эффекта при переносе. «Значения кадра» определены эвристически по `engine/loop.js` и могут быть неполными.

| Группа | Эффект (id) | Название | Строк в vert | Условия включения | Значения кадра (по loop.js) |
|---|---|---|---:|---|---|
| Видео | `depth` | Объём по глубине |  |  |  |
| Видео | `pixelsort` | Пиксельная сортировка |  |  |  |
| Видео | `frames` | Раскадровка |  |  |  |
| Видео | `chrono` | Шлейф движения |  |  |  |
| Видео | `slitscan` | Слит-скан |  |  |  |
| Видео | `tsplit` | Цветоделение |  |  |  |
| Видео | `mrelief` | Рельеф движения |  |  |  |
| Анимация | `trail` | Шлейф |  |  |  |
| Анимация | `temporalFabric` | Ткань движения |  |  |  |
| Генеративные | `attractor` | Аттрактор |  |  |  |
| Генеративные | `ferro` | Феррожидкость |  |  |  |
| Генеративные | `slime` | Слизевик |  |  |  |
| Генеративные | `octree` | Октодерево |  |  |  |
| Генеративные | `foam` | Пена |  |  |  |
| Генеративные | `peel` | Серпантин |  |  |  |
| Генеративные | `rutt` | Рутт-Этра |  |  |  |
| Генеративные | `arcs` | Разряды |  |  |  |
| Генеративные | `raster` | Растр |  |  |  |
| Генеративные | `liquid` | Жидкий след |  |  |  |
| Движение | `curl` | Вихри и течение | 31 | `uCurl.x>0.001` `uFlow.x>0.001` | `uCurl` `uCurlP` `uFlow` |
| Движение | `gravity` | Гравитация |  |  |  |
| Движение | `twist` | Деформация | 23 | `uTwist.x>0.001` | `uTwist` |
| Движение | `flow` | Течение | 7 | `uFlow.x>0.001` | `uFlow` |
| Движение | `jitter` | Дрожь | 3 | `uJitter.x>0.001` | `uJitter` |
| Звук и ритм | `spectrum` | Спектр | 14 | `uSpec.x>0.001` | `uSpec` `uSpecP` |
| Звук и ритм | `wave` | Волны | 24 | `uWave.x>0.001` | `uWave` |
| Звук и ритм | `blast` | Взрыв | 9 | `uBlast.x>0.001` | `uBlast` |
| Звук и ритм | `shoots` | Рост на ритме |  |  |  |
| Звук и ритм | `chladni` | Звуковой песок |  |  |  |
| Звук и ритм | `scope` | Осциллограф |  |  |  |
| Разрушение | `physics` | Распад |  |  |  |
| Разрушение | `explode` | Разбор на части |  |  |  |
| Разрушение | `dissolve` | Растворение |  |  | `uDisP` |
| Цифровые | `voxel` | Воксели | 26 | `uVoxel.x>0.01` | `uShape` `uVoxel` `uVoxelP` |
| Цифровые | `glitch` | Глитч | 51 | `uGlitch.x>0.001` | `uGlitch` `uGlitchP` |
| Цифровые | `datamosh` | Датамош |  |  |  |
| Графика | `shadow` | Тень на стене |  |  |  |
| Графика | `links` | Связи |  |  | `uLink` `uLinkW` |
| Графика | `slice` | Срез |  |  |  |
| Графика | `feedback` | Следы времени |  |  |  |
| Графика | `echo` | Эхо |  |  |  |
| Графика | `tracking` | Рамки слежения |  |  |  |
| Управление | `cursor` | Курсор |  |  | `uCursor` |
| Управление | `brush` | Кисть | 7 | `uPaintP.x>0.5` | `uPaintP` |
| Управление | `camTrack` | Руки (камера) |  |  |  |
| Эксперименты | `hyper` | Гиперпространство |  |  |  |
| Эксперименты | `vscreen` | Экран |  |  |  |
| Эксперименты | `inners` | Внутренности |  |  |  |
| Эксперименты | `autophagy` | Поглощение |  |  |  |
| Эксперименты | `reactionSkin` | Узор |  |  |  |
| Эксперименты | `impossible` | Ракурс |  |  |  |
| Эксперименты | `causalWounds` | Шрамы |  |  |  |
| Эксперименты | `phaseInterference` | Фаза |  |  |  |
| Эксперименты | `recursiveAnatomy` | Фрактал |  |  |  |

## Все условия включения в шейдере

| Условие | Строк в vert | в line | в scope |
|---|---:|---:|---:|
| `uArc.x>0.001` | 45 | 45 | 45 |
| `uAttr.x>0.001` | 39 | 39 | 39 |
| `uBlast.x>0.001` | 9 | 9 | 9 |
| `uBrushParam.x>0.001` | 26 | 13 | 13 |
| `uCh.x>0.001` | 23 | 22 | 22 |
| `uChemistry.x>0.001` | 37 |  |  |
| `uContact.x>0.001` | 10 | 10 | 10 |
| `uCurl.x>0.001` | 24 | 24 | 24 |
| `uDepth.x>0.001` | 26 | 1 | 1 |
| `uDof.x>0.5` | 4 |  |  |
| `uExp.x>0.001` | 22 | 22 | 22 |
| `uExperimentSim.x>0.5` | 47 |  |  |
| `uFerro.x>0.001` | 41 | 41 | 41 |
| `uFlow.x>0.001` | 7 | 7 | 7 |
| `uFoam.x>0.001` | 73 | 73 | 73 |
| `uFr.x>0.5` | 132 | 6 | 6 |
| `uFr8.x>0.5` | 11 |  |  |
| `uGen.x>0.001` | 18 |  |  |
| `uGlitch.x>0.001` | 51 | 51 | 51 |
| `uGrav.x>0.001` | 93 | 93 | 93 |
| `uGrowP.z>0.5` | 8 | 7 | 7 |
| `uHandP.x>0.001` | 33 | 24 | 24 |
| `uHyp.x>0.001` | 13 | 8 | 8 |
| `uImpossible.x>0.001` | 44 |  |  |
| `uJelP.z>0.001` | 12 | 12 | 12 |
| `uJitter.x>0.001` | 3 | 3 | 3 |
| `uLookP2.x>0.001` | 3 |  |  |
| `uLookP2.y>0.001` | 4 |  |  |
| `uLookP3.x>0.001` | 4 |  |  |
| `uLookP4.w>0.001` | 4 |  |  |
| `uMark.x>3.5` | 5 | 5 | 5 |
| `uMask.x>0.5` | 18 | 17 | 17 |
| `uMorphO.w>0.5` | 276 | 276 | 276 |
| `uMrel.x>0.001` | 37 |  |  |
| `uOct.x>0.001` | 38 | 38 | 38 |
| `uPaintP.x>0.5` | 7 |  |  |
| `uPeel.x>0.001` | 55 | 55 | 55 |
| `uPhysics.x>0.001` | 104 | 104 | 104 |
| `uPulse.x>0.001` | 17 | 17 | 17 |
| `uRecursion.x>0.001` | 40 |  |  |
| `uRutt.x>0.001` | 35 | 35 | 35 |
| `uScope.x>0.001` | 22 |  |  |
| `uScr.x>0.001` | 58 |  |  |
| `uScrD.x>0.5` | 10 |  |  |
| `uScrQ.x>0.5` | 1 |  |  |
| `uScrQ.y>0.5` | 7 |  |  |
| `uShd.w>0.001` | 6 |  |  |
| `uShockP.x>0.001` | 9 | 9 | 9 |
| `uShoot.x>0.001` | 105 |  |  |
| `uSlice.x>0.001` | 16 |  |  |
| `uSlime.x>0.001` | 16 | 16 | 16 |
| `uSlit.x>0.001` | 26 |  |  |
| `uSort.x>0.001` | 14 |  |  |
| `uSpec.x>0.001` | 14 | 14 | 14 |
| `uSplat.x>0.5` | 41 |  |  |
| `uTsplit.x>0.001` | 27 |  |  |
| `uTwist.x>0.001` | 23 | 23 | 23 |
| `uVoxel.x>0.01` | 26 | 26 | 26 |
| `uWave.x>0.001` | 24 | 24 | 24 |

## Значения кадра

`uExperimentField`, `uExperimentShapes`, `uExperimentShapeInfo`, `uExperimentSim`, `uChemistry`, `uLive`, `uHist`, `uTsplit`, `uTsplit2`, `uMrel`, `uMrel2`, `uMrel3`, `uChemistryB`, `uExperimentTint`, `uImpossibleMix`, `uExperimentView`, `uImpossible`, `uRecursion`, `uImpossibleStyle`, `uRecursionStyle`, `uRecursionLook`, `uTime`, `uMorph`, `uMorphS`, `uMorphO`, `uMorphD`, `uSettle`, `uFr`, `uFr2`, `uFr3`, `uFr4`, `uFr5`, `uHero`, `uFr6`, `uFr7`, `uFr8`, `uFr9`, `uFrE`, `uHeroTex`, `uFrTex`, `uSize`, `uPR`, `uBeat`, `uColorBy`, `uBright`, `uGlow`, `uAdd`, `uDens`, `uP0`, `uP1`, `uP2`, `uYR`, `uShade`, `uGlyph`, `uAtlas`, `uMouse`, `uMouseOn`, `uSpecTex`, `uCurl`, `uSpec`, `uWave`, `uTwist`, `uPulse`, `uVoxel`, `uJitter`, `uCursor`, `uGlitch`, `uSlice`, `uSliceM`, `uSliceC`, `uMark`, `uMarkC`, `uLink`, `uLinkP`, `uContact`, `uShockP`, `uTrk`, `uImp`, `uShock`, `uMask`, `uMaskA`, `uMaskShow`, `uPhysics`, `uCollapseTime`, `uCrumble`, `uCrumbleT`, `uBrushHits`, `uBrushParam`, `uPaintP`, `uLookP2`, `uLookP3`, `uLookP4`, `uLookP5`, `uDof`, `uHyp`, `uHypP`, `uCh`, `uChA`, `uShoot`, `uShootP`, `uShootD`, `uShootE`, `uShootC`, `uShootS`, `uShootN`, `uShootB`, `uScr`, `uScrP`, `uScrTex`, `uScrD`, `uScrQ`, `uScrDep`, `uScrMTex`, `uScrMN`, `uSlit`, `uSlitP`, `uSlitG`, `uSlitTex`, `uSort`, `uSortP`, `uSortTex`, `uGen`, `uGenT`, `uGenU`, `uAttr`, `uAttrP`, `uAttrQ`, `uFerro`, `uFerroP`, `uFerroQ`, `uFerroM`, `uFerroN`, `uSlime`, `uSlimeP`, `uSlimeQ`, `uSlimeG`, `uSlimeD`, `uSlimeTex`, `uOct`, `uOctP`, `uOctQ`, `uFoam`, `uFoamP`, `uFoamQ`, `uPeel`, `uPeelP`, `uPeelQ`, `uRutt`, `uRuttP`, `uRuttQ`, `uArc`, `uArcP`, `uArcQ`, `uArcA`, `uArcB`, `uSplat`, `uSplatTex`, `uPx`, `uScopeC`, `uScopeW`, `uScopeLB`, `uDepth`, `uDepthP`, `uDepthQ`, `uFlat`, `uScope`, `uScopeP`, `uScopeQ`, `uShape`, `uCurlP`, `uSpecP`, `uWaveP`, `uWaveSrc`, `uPulseP`, `uVoxelP`, `uGlitchP`, `uBlast`, `uFlow`, `uDisP`, `uSolid`, `uAtt`, `uHand`, `uHandP`, `uGrav`, `uGravT`, `uPhysP`, `uAsm`, `uDis`, `uDisT`, `uAnimN`, `uCen`, `uExp`, `uExpP`, `uPieceTex`, `uGrow`, `uGrowP`, `uGrowSeed`, `uJel`, `uJelO`, `uJelP`, `uDisQ`, `uGravP`, `uRes`, `uLinkW`

