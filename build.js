// R24: byggeskjermen (DOM + three). Logikken ligger i build_logic.js. Verden fryses og dimmes; et sideriss (2D) tar over,
// og du styrer med direkte berøring: dra deler ut av brettet, de snapper, to fingre vrir/zoomer, store knapper nederst.
// Kobles inn fra main.js med createBuildMode(). R25: tape/ledd/tau-verktøy og PRØV (fysikk i build_phys.js, tegnet her).
import * as THREE from 'three';
import {
  PART_TYPES, partType, createBuild, inTray, addPart, place, rotate, remove, undo, reset, topHit, pickPad, raise, corners, serialize, restore,
  removeLink, topLink, linkEnds, twistRot, fitView, fitGoal, clampScale, toScreen, toWorld, canEnterBuild, nearestSite, initParts, partTypes, gotPartIds, stepParts, restoreParts, snapPoint, siteAnchors, ROT_STEP,
} from './build_logic.js';
import { ZOOM_STEP, gridForScale, anchorRadius, zoomAbout, zoomStep, freeCenter, isDoubleTap, dblTapView, zoomLabel } from './build_zoom.js';   // R44
import { capacityGen, capacity } from './build_capacity.js';
import { bendOf, captureRest, bendPose, weakest, showWeak, weakCss, BEND_DEF } from './build_bend_logic.js';   // R220: synlig bøyning og «Svakest her»
import { createSpringSound, SP_ROD, SP_WHEEL, springRodLinks, createLiveSound, createBendSound, bendLine, sndLog } from './audio_events_logic.js';   // R196: lyd på fjær, trinse, live-vekt
import { liveState, liveStep, liveLimit, liveLoad, antStanding, maxLoad, FIG_LOAD, CARRY_LOAD, DEFL_RATE, DEFL_MAX, stiffOf } from './build_live_logic.js';   // R49b: live-vekt i verdenen   // R49a1: «Tåler X»-måler
import { trussHelp, helpKey } from './build_truss.js';   // R49a2: ledd som kan svinge og slanke deler
import { sagBoxes } from './build_step3d_logic.js';
import { splitPass } from './build_beamsolid_logic.js';   // R326: bjelker og skråstag er faste for figuren i verdenen   // R321: jevn gange over skjøter i en bygd bro
import { SHORT, createSim2 as createSim, runSim, DT, siteBoxes, siteGoal, siteStart, FIG_R, settledPlaced, createSettler, STIFF, REST } from './build_phys.js';
import { stressCss, tint, loadMap, whyBroke, breakTempo, ringAt, BREAK_HOLD, BREAK_SLOW } from './build_stress.js';
import { KOLLAPS, softTempo, blankCtx, boardHidden, kollapsLog } from './build_kollaps_logic.js';   // R354: jevn kollaps
import { slowTempo, nextBreakAt, plankFloor, liftFeet, brkFlowLog } from './build_brkflow_logic.js';   // R337: jevnt når treet sprekker, tiny oppå plankene   // R45: lesbar svikt
import { createRide, rideLift, rideHold, sameDeck, rideLog } from './build_r388_logic.js';   // R388: tiny blir stående oppå dekket
import { drawToyDetail, drawToyChain } from './build_toys_view.js';   // R46: leker som materialer
import { isToy } from './build_toys.js';
import { starThresholds } from './build_budget.js';
import { starsFor, starText, betterBuild, bonusTypes, BONUS, bonusAt, unlockedBonus, nextBonus, partCost } from './build_budget.js';   // R47: kostnad, stjerner, smulebudsjett
import { getBuildStars, recordBuildStars, getBonusUnlocks, recordBonus } from './rewards.js';
import { afterPass } from './autoload_logic.js';   // R136
import { LOADS, DEFAULT_LOAD, offered, requiredLoads, afterWin, nextLoad, cleanPassed, loadParams } from './build_loads.js';   // R48: leker som testlast
import { drawLoad, drawCar, drawBits, drawSackFigure } from './build_loads_view.js';
import { createCineCam, cineOn, CINE2 } from './build_cine_logic.js';   // R300: filmatisk gange (prøve)
import { createCamTake, takeAllowed, isTakeMove, takeLine, againLine, tipOnce } from './build_camtake_logic.js';   // R338: spilleren tar over filmkameraet (dra/klyp under PRØV)
import { createTension, topLoad, matOfType, hushLine, comicLine, runLine } from './build_tension_logic.js';   // R341: spenningslyd på broen (knirk etter høyeste belastning, stille før brudd, komisk landing)
import { SACK, sackK, sackSize, sackNext, sackAsks, sackResult, saveSack, sackBest, sackPips, sackBreakInfo, sackFellText, sackBonus } from './build_sack_logic.js';
import { chJudge } from './challenge_logic.js';   // R409
import { drawBang, bangOf, createBangHold } from './build_bang_view.js';   // R406   // R277: figuren med sekk som vokser
import { createSway, pinEnds } from './build_sway_logic.js';   // R257: broen gynger litt etter lasten (bare tegningen)
import { createJuice, carPose, surfaceAt } from './build_juice_logic.js';
import { STRAIN, createStrain, strainSpots, strainLog } from './build_strain_logic.js';   // R340: belastningen synes uten fargeskift (sprekker, gnister, frynser)
import { drawStrain, drawStrainBits } from './build_strain_view.js';   // R257: risting, flis og bil med hjul (bare tegningen)
import { exportCode, importCode, applyImport } from './build_logic.js';   // R50: deling som kode
import { createRecorder, createReplay, ghostPose } from './build_replay.js';   // R50: replay og spøkelse
import { drawGhost } from './build_replay_view.js';
import { ghostChoice } from './build_ghost.js';   // R78
import { createLabHint, createLabSteps, createLabPieces, drawPieceGhost, drawPieceChecks, lhStepsCss, drawLabGhost, drawGridGhost, lhCss } from './labhint_view.js';   // R233: VIS LØSNING (Byggeskolen)
import { pieceState, nextPiece, addPiece, pieceAvailable, pieceLabel, costLine, doneLine, pieceLog, failKey, failOnce } from './labpieces_logic.js';   // R248: LEGG TIL NESTE BIT
import { createMatCourse, drawMcStep } from './matcourse_view.js';   // R444: «Slik bruker du materialene»
import { mcLack, mcStep } from './matcourse_logic.js';
import { createLabFails, hintAvailable, lhSpot, ghostBuildOf, gridGhostOf, solutionSteps, stepText, stepsLine, stepLog, nextStep, logLines as lhLog } from './labhint_logic.js';
import { givenCode } from './feedback_send.js';
import { submitBridge, bestBridges, bridgeLevel, netReady, standing } from './build_net.js';   // R50: beste bygg på nett
import { createBuildTex } from './build_tex.js';
import { R346, settlePace, jitWarmPace, r346Line } from './build_r346_logic.js';   // R346: jevn PRØV (forberedelsen av bygget i verden venter til tiny er i gang; skjult forvarming av broen i verden)   // R117: teksturer på bygde deler i verdenen
import { applyBuilt, clearBuilt, buildSeams, liftOut, builtCount, fulcrum, worldMeshDepth } from './build_world.js';   // R26: bygget flyttes ut i verdenen
import { trayIds, foundCount, withBonus, goalReached, dropIds, logLine, PB } from './partsbonus_logic.js';   // R120: delene er der fra start
import { isLab, labSitesOf, labFill, labRegister, labTrayItems, labStepSite, labInfoOf, labNameKey, labTaskKey, labFlagStep, labReachedSave, labReachedLoad, labHome, labFar } from './bygglab_logic.js';   // R67: Bygglab
import { labCss, labMarkup, labSync, LAB_TOP, LAB_TOP_LAND } from './bygglab_view.js';
import { nameInfo, reportLine } from './buildname_logic.js';   // R241: brunavn og stedsnummer øverst, ⚑ med navn
import { nameCss, nameBind } from './buildname_view.js';
import { parseRod, PENCIL, RUN_BEAM, TRUSS_MEMBER } from './build_materials.js';
import { spanOf, spanSite, spanLine, spanArrowTarget, spanGuideShould, KEY_SEEN as SPAN_KEY, SPAN } from './buildspan_logic.js';   // R118: FRA og TIL
import { createSpanView } from './buildspan_view.js';
import { createSay } from './buildsay_view.js';   // R395
import { createTrussHelp, trhCss, trhMarkup } from './grid_truss_view.js';   // R122: TREKANT, DIAGONAL og ? (forslag i rutenett-bygging)
import { trussOn } from './grid_truss_help.js';
import { createBraceMark } from './grid_brace_view.js';   // R238: løs støtte merkes
import { hasKinds, kindCost, wheelLack, wheelWorks, winchLack, settledRopes, ropeBits, isLoadId, WHEEL } from './grid_wheel_logic.js';   // R441: trinse og lodd
import { WINCH } from './grid_winch_logic.js';   // R443: vinsj og vindebro
import { wheelCss, wheelMarkup, createWheelUI, kindText, drawRopePath } from './grid_wheel_view.js';
import { createSwapUI, swCss, swMarkup } from './grid_swap_view.js';   // R128: BYTT TIL STÅL + pulserende svakeste stav etter feilet prøve
import { extraOf, layersOf, hasDouble, windFor, starGoalOf, wideFlag, spacingOf, braceLines, buildSolids25, PLANE_T } from './grid_25d.js';   // R123: dobbel bro (2,5D)
import { createDoubleView, D25_CSS, d25Markup } from './grid25d_view.js';
import { setTilt25, tilt25, depthVec } from './build_view25.js';
import { worldCam, viewKey, WORLD_CSS } from './build_world_logic.js';
import { transBegin, transAt, transLog, WTRANS } from './build_world_trans.js';   // R305: overgang inn og ut (kamerafart)
import { heroOn, setAshore, heroPos as c3HeroPos } from './build_hero3d_logic.js';
import { groundUnder, feetOn, floorLine } from './build_floor3d_logic.js';   // R350: tiny og bitene lander på gulvet i 3D (ikke gjennom)
import { cine3dOn, CINE3D, c3Load, wheelFeet, sightClear, coverFrac, inFrame } from './build_cine3d_logic.js';   // R327: 3D-filmkamera i PRØV (BETA 2 først)
import { createCine3dView, C3_CSS } from './build_cine3d_view.js';
import { NEWS, newsPhase, WIZ, wizPhase, wizTiny, starAt, wizLen, wizSpot, wizWide, wizLine, backOut } from './build_wizard_logic.js';   // R353: trollmannen sender tiny tilbake mellom sekkrundene
import { createWizardView, drawWizard2d } from './build_wizard_view.js';
import { createIp, ipStep } from './build_c3smooth_logic.js';   // R331   // R304: ekte 3D-tiny går over broen i PRØV (main.js plasserer figuren)   // R303: bygg i verden (gjennomsiktig byggeskjerm oppå 3D-verdenen)
import { REAL, realOn, matName as realMatName } from './bygg_real_logic.js';   // R251: Byggeskolen i virkeligheten (diorama og gjenstander som materialer)
import { createRealView } from './bygg_real_view.js';
import { VERSION } from './version.js';   // R256: versjonen vises også i byggeskjermen (Bygglab)
import { objOn, isObjMat, OBJ } from './bygg_obj_logic.js';   // R253: staver som gjenstander (blyant, jernlist, snor)
import { drawObjRod, drawObjRope } from './bygg_obj_view.js';
import { storyOf, storyOn, storyState, storyTask, storyKeys, storySpots } from './bygg_story_logic.js';   // R254: oppdrag med formål (figur og kort historie, alle Byggeskole-steder)
import { createStoryView } from './bygg_story_view.js';
import { goalPlan, FLAGV } from './build_flag_logic.js';   // R145: målflagget i byggeskjermen
import { drawGoalFlag } from './build_flag_view.js';   // R137: 2,5D-visning (skråkamera)
import { plate25, slab25, rodDepth25 } from './build_view25_view.js';
import { createGridUI, gridCss, gridMarkup } from './grid_view.js';   // R72: rutenett-bygging: knutepunkter og staver
import { GRID_PX } from './grid_view.js';
import { confettiStep, confettiAlpha } from './build_confetti_logic.js';   // R424
import { applySpec, ensurePlayGrid, isPlaySite, playLocked, firstPassed, playStore, codeMode, PLAY } from './grid_play.js';   // R82: rutenett i de vanlige byggebrettene
import { createGridGuide, guideMarkup } from './grid_guide_view.js';   // R75: «Så slik»-guide for rutenett
import { liteCss, liteMarkup, createLite } from './buildlite_view.js';   // R236: «Lite tekst»: bare ikoner, hjelpeordene bak (i)
import { setLiteOn, isLite, LITE } from './buildlite_logic.js';
import { supportsOf, spanOf as sagSpan, sagAmp, sagAt, boxU, loadCenter, sagState, sagStep, splitBox, sagLine } from './build_sag_logic.js';   // R421: broen bøyer seg som én bro i rommet
import { isCalmText } from './calmtext_logic.js';   // R419: instrukser bare når spilleren ber om dem
import { clearCss, clearMarkup, createClear } from './buildclear_view.js';   // R239: «Slett alt»
import { hasBuilt, clearLog } from './buildclear_logic.js';
import { WISH, carryGen, heavyBreak, heavyStage } from './wish_logic.js';   // R455: tung ting båret over broen
import { createAvis } from './avis_view.js'; import { headlines, pickHeadline, wantShot, clearance, shotCam, SHOT } from './avis_logic.js';   // R456
import { KUNDE, orderKey, orderStep, winReply, loseReply } from './kunde_logic.js';   // R454: roboten er kunden
import { kundeCss, createKundeView } from './kunde_view.js';
import { peakInfoCss, createPeakInfo } from './peakinfo_view.js';   // R230: (i)-knapp for «største belastning»
import { createViewportGuard } from './build_viewport_view.js';   // R231: synlig viewport + trykkdiagnose/-justering
import { cornersCss, cornersMarkup, createCorners } from './corners_view.js';
import { botCss, createBot } from './buildbot_view.js';   // R281: samlet oppsett for bunnen (stående)   // R221: faste hjørneknapper
import { createBuildUx, buxCss, buxMarkup, BUX_TOP, BUX_BOT, BUX_TOP_LAND, BUX_BOT_LAND } from './buildux_view.js';   // R92: forenklet byggeskjerm (prototype bak ⚙-valget buildux)
import { KEY_MODE, KEY_TIP } from './grid_guide_logic.js';
import { createLoupe, loupeCss, loupeMarkup } from './build_loupe_view.js';   // R106: hjørneglass (build_loupe_logic.js)
import { holdReached, partLine } from './build_loupe_logic.js';
import { blankRun, staleKeys, dirtyKeys, ghostVisible } from './build_runstate.js';
import { createBuildNext, bnCss, bnMarkup } from './buildnext_view.js';
import { evaluate as r2Eval, record as r2Record, readSite as r2Read, targetsOf as r2Targets, chips as r2Chips } from './stars2_logic.js';
import { siteMissing } from './missing_logic.js';   // R149   // R126: runde 2 (ekstra stjerner, beste-liste)
import { r2BarText } from './stars2_view.js';
import { createBuildLock, blkCss, blkMarkup } from './buildlock_view.js';   // R111: låste steder får det nye skallet (kort + GÅ TIL)
import { lockShown } from './buildlock_logic.js';   // R107: resultatkort og NESTE STED
import { seriesOf, phaseOf, topNext } from './buildnext_logic.js';
import { isTap, hitsAt, tapAction, trayPlace, capShown, capWait, createCapStats, TAP } from './build_tap_logic.js';   // R110: trykk på brikke/del, «Tåler» bare der måleren vises
import { buxSite, budgetOf } from './buildux_logic.js';
import { touchEvent, hanging, createWriteCounter, writeOnce } from './build_touch_logic.js';   // R109: berøringstilstand, tekstplassering, DOM-skrivinger
import { isExtra, isSpringRod, coilsOf } from './build_spring_logic.js';   // R51: fjær og trinse
import { drawSpring, drawPulley } from './build_spring_view.js';   // R96: samme nye skall for klassiske steder (Trapp, Vippe, ...)
import { createPeaks, loadsNow, peakSummary, stressCss as gStressCss, colorCss as gColorCss, widthK as gWidthK, isDanger as gDanger, shown as gShown, pct as gPct } from './grid_stress.js';   // R73: farge etter belastning, «største belastning»
import { createBuildHelp, bhCss } from './buildhelp_view.js';
import { HIT } from './grid_logic.js';
import { broTintAlpha } from './build_bridge.js';   // R255: kraftigere stressfarge i Bro
import { createVerk } from './verk_view.js';   // R439: VERKSTED, fri bygging
import { chBreaks, chActive } from './verk_logic.js';
import { createClip } from './clip_view.js';   // R447
import { clipAvail, CLIP } from './clip_logic.js';
import { famOpts, famModeFor, famOn, createFamRun, famSummary, famResultKey, famLogLine, famInfoLines, famPose, warnSound, warnMat, netLevelKey, netModeFor, famLike, FAM, isLabSite } from './build_family.js';   // R247: familiemodus (lette staver, nådetid, gulv styrket av støtte)
import { famCss, createFamBadge } from './build_family_view.js';
import { SOLID, solidPose, warnCss } from './build_solid.js';   // R250: solide staver (liten synlig bøy, varselfarge)
import { createSlowPre } from './slowpre_logic.js';   // R433: sakte film rett før et brudd
import { looseEnd } from './loose_end_logic.js';   // R431
import { loseKeyFor, flatRopes } from './ropeflat_logic.js';   // R246: tau i veien er ikke vei: tapsmelding
import { guideSpec, snapRadius, previewOf, anchorsNear, guideLine } from './buildguide_logic.js';   // R200: guidet plassering (festepunkter som lyser, store treffsoner, forhåndsvisning)
import { createHow, howCss } from './buildhow_view.js';   // R202: «vis meg hvordan» (eksempel og steg-for-steg)
import { howSteps } from './buildhow_logic.js';
import { createTemplates, tplCss } from './buildtpl_view.js';   // R201: MALER (ferdige maler du trykker inn)
import { createMyBridges, mybCss } from './mybridges_view.js';   // R370: skuffen MINE BROER
import { maxLenOf as gMaxLen } from './grid_logic.js';
import { dayKey } from './dagens_logic.js';
import { drawGlow, drawPreview } from './buildguide_view.js';   // R142: hint og VIS MEG etter feilforsøk på et påkrevd bygg
import { helpSpot, HELP, helpLevel, helpFor, refPartsReady, createFailBook, hintKey, showSpecOf, applyShowGrid, logLines as helpLog } from './buildhelp_logic.js';
import { createGhostWorldView } from './buildghostw_view.js';   // R132: spøkelsesbro i verden
import { ghostWorldVisible, ghostCard, cardCompact, cardMark, cardShow, cardOpacity, GHOST } from './buildghostw_logic.js';
import { squareTipShould } from './badebro_logic.js';   // R119: firkant uten diagonal
import { hasEff, effScore, effRecord } from './build_eff_logic.js';   // R237: poeng for effektiv bygging (Vanskelig-serien)
import { stageFree, starsFree, stageScaled, stageIn, stageSite, stageOf, hasStage, overBudget, stagesOf, stagePrev, stageLocked, stagePassMsg, stageMissN, stageLockText, stageLines, passRead, passRecord, passClear } from './grid_stage.js';   // R74: rutenett-oppdrag: mål, budsjett, tung last, låsing
import { ROLEOPT, ROLE_FLOOR, ROLE_BEAM, partRole, partCanSwitch, classicDef, roleLine, roleWarnings, classicRamps } from './build_roles.js';   // R157: roller (gulv / bjelke / tau)
import { createNoFloor, nofloorCss, nofloorMarkup, floorTargets } from './build_nofloor.js';   // R234
import { sackCapOn, sackCapText, sackCapLine } from './build_sackcap_logic.js';   // R351: si tidlig hvorfor tiny går runde på runde
import { createSackCapView } from './build_sackcap_view.js';
import { ROLE_BTN_W, createRoleUI, roleCss, roleMarkup, darken, darkenInt, narrowQuad, drawFloorEdge, drawGap, BEAM_NARROW } from './build_roles_view.js';
import { setRole } from './build_logic.js';
import { meshBounds as partBounds } from './build_world.js';
import { rodRole, rodCanSwitch, gSetRole, passAny, roleOfId, roleStats, floorRodIds, nodeOf as gNodeOf, rodLen as gRodLen, rodCostOf as gRodCostOf } from './grid_logic.js';
import { selbarCss, createSelBar } from './selbar_view.js';
import { chainEnds } from './build_chain_draw.js';   // R293 (fra tester: Rune)
import { createGait, gaitStep, gaitHop, gaitPose, gaitNews, gaitLog, treadAt, endParts } from './build_gait_logic.js';
import { SWING, swingAt, swingPose } from './brotype_logic.js';   // R453
import { createDeck, deckStep, deckHop, deckPose, deckNews, deckLog, deckSum } from './build_deckwalk_logic.js';   // R342: tiny går ekte på broen (hopper over sprekker, griper kanter)   // R320: går, går tungt, kryper eller drar seg opp etter bratthet
import { createWalker, onHop, feetV, leanOf, legT, stepTick, stepGain, stepSurf, partUnder, surfTop, boxTop, holdZone, holdK, maxStress, leapCrouch, restPose } from './build_walk_logic.js';   // R292: tiny går over broen (Byggeskolen)   // R276: fast valglinje for det valgte
import { setText, setStyle } from './dom_write.js';
import { bounceOn, createBounceWatch, bounceFeed, bounceTarget, hopPlan, hopStep as bHopStep, bounceLine } from './build_bounce_logic.js';   // R339: tiny hopper tilbake når broen ryker i verdenen   // R334: DOM bare når noe er endret (færre rykk i PRØV)
import { gSetKind, keepOldBridge, roadRodIds, gridAnchors, mainAnchors, roadAnchors, gridStep, isGrid, simDef as gridSimDef, simDefAuto as gridSimDefAuto, loadPass as gridLoadPass, gUndo, gReset, wipe as gridWipe, exportAny, importAny, gApplyImport, gridSave, gridLoad, gridStats } from './grid_logic.js';
import { dec } from './rest_text.js';

const css = `
#bld.inworld{transition:opacity .2s ease}#bld.wtrans{opacity:0}
${C3_CSS}
#bld{position:fixed;inset:0;z-index:7;display:none;background:linear-gradient(#26324bff,#141a2cff);touch-action:none;user-select:none;-webkit-user-select:none;color:#fff;font:600 14px system-ui}
body.building #bld{display:block}
body.building #guideEdge{display:none!important}   /* R145: veiledningspila i verden skinner ikke gjennom byggeskjermen (så ut som et ekstra, blekt flagg) */
body.building #panel{z-index:10}
#bld canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
#bld .bt{position:absolute;left:0;right:0;display:flex;flex-wrap:nowrap;gap:6px;justify-content:center;padding:0 8px;pointer-events:none}
#bld .bt.top{top:max(8px,env(safe-area-inset-top))}
body.flagscr #bld .bt.top{right:max(46px,calc(env(safe-area-inset-right) + 46px))}   /* R71: plass til ⚑ øverst til høyre */
#bld .bt.top button{font-size:13px;padding:0 3px;overflow:hidden;text-overflow:clip;flex:1 1 auto}   /* R76: fem knapper i toppraden; teksten får ikke stikke ut */
#bld .bt.top button[data-a="menu"]{border-color:#ffffff66;color:#ffd9a0;background:#121a2cb3}   /* R69/R76: Avslutt til meny står i toppraden (dekker ingenting) */
@media (max-width:380px){#bld .bt.top button{font-size:13px;padding:0 2px}}
#bld.sim .bmenu{display:none}
#bld .bt.bot{bottom:max(8px,env(safe-area-inset-bottom))}
#bld button{pointer-events:auto;flex:1 1 0;min-width:0;height:48px;padding:0 4px;border-radius:14px;border:2px solid #ffa940;background:#121a2ce6;color:#ffd9a0;font:700 14px system-ui;white-space:nowrap;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#bld button:active{background:#2a3350}
#bld .zoom{position:absolute;right:8px;top:calc(max(8px,env(safe-area-inset-top)) + 96px);display:flex;gap:6px;pointer-events:none}
#bld .zoom button{flex:0 0 auto;width:56px;height:42px;padding:0;font:800 24px system-ui;line-height:1}
#bld.sim .zoom{opacity:.4}
#bld button.go{background:#2a7f62;border-color:#3df0b0;color:#fff}
#bld button.on{background:#7a4a14}
#bld button[disabled]{opacity:.4}
#bld .tray{position:absolute;left:0;right:0;bottom:calc(max(8px,env(safe-area-inset-bottom)) + 56px);height:70px;display:flex;gap:10px;align-items:center;padding:6px 10px;background:#0b1020aa;border-top:2px solid #ffa94066;border-bottom:2px solid #ffa94066;overflow-x:auto;touch-action:pan-x}
#bld .chip{flex:0 0 auto;height:54px;min-width:70px;border:2px solid #fff6;border-radius:10px;background:#1d2433;display:flex;align-items:center;justify-content:center;touch-action:none;position:relative}
#bld .chip i{display:block;border-radius:3px;border:2px solid #0006}
#bld .chip.used{opacity:.3}
#bld .hint{position:absolute;left:0;right:0;top:calc(max(8px,env(safe-area-inset-top)) + 58px);box-sizing:border-box;width:fit-content;max-width:calc(100% - 24px);margin:0 auto;border-radius:11px;background:rgba(14,20,36,.88);text-align:center;color:#fff;font:700 13px system-ui;pointer-events:none;padding:5px 12px}   /* R357: hvit skrift på mørk bunn (gul skrift rett på lys bakgrunn var vanskelig å lese) */
#bld .hint:empty{display:none}
#bld .loads{position:absolute;left:0;right:0;bottom:calc(max(8px,env(safe-area-inset-bottom)) + 56px + 92px + 48px);display:flex;gap:6px;justify-content:center;padding:0 8px;pointer-events:none}
#bld .loads button{height:44px;flex:1 1 0;max-width:110px;font-size:13px}
#bld .loads button.on{background:#7a4a14;border-color:#fff}
#bld.sim .loads{display:none}
#bld .share{position:absolute;left:0;right:0;bottom:calc(max(8px,env(safe-area-inset-bottom)) + 56px + 92px + 48px);display:flex;gap:6px;justify-content:center;padding:0 8px;pointer-events:none}
#bld.hasloads .share{bottom:calc(max(8px,env(safe-area-inset-bottom)) + 56px + 92px + 96px)}
#bld.sim .share{bottom:calc(max(8px,env(safe-area-inset-bottom)) + 56px + 92px)}
#bld .share button{height:42px;flex:1 1 0;max-width:110px;font-size:13px;border-color:#6ab8ff;color:#cfe8ff}
#bld .share button[disabled]{opacity:.35}
#bld .modal{position:absolute;inset:0;z-index:5;background:#000b;display:none;align-items:center;justify-content:center;padding:12px}
#bld .modal.open{display:flex}
#bld .modal .box{background:#1d2433;border:2px solid #ffa940;border-radius:14px;padding:12px;width:100%;max-width:420px;max-height:86%;overflow:auto;display:flex;flex-direction:column;gap:8px}
#bld .modal .mt{color:#ffd9a0;font:700 14px system-ui}
#bld .modal textarea{width:100%;box-sizing:border-box;height:110px;border-radius:8px;border:2px solid #fff6;background:#0b1020;color:#fff;font:13px ui-monospace,monospace;padding:6px;user-select:text;-webkit-user-select:text;touch-action:auto}
#bld .modal .row{display:flex;gap:8px;align-items:center;color:#fff;font:600 13px system-ui}#bld .modal .row span{flex:1}#bld .modal .row button{flex:0 0 auto;height:40px;padding:0 10px}
#bld .modal .mb{display:flex;gap:8px}
#bld .tray>:first-child{margin-left:auto}#bld .tray>:last-child{margin-right:auto}   /* R26: midtstilt, men venstre kant kan rulles til når det er mange deler */
#bld .chip.bonus{outline:2px solid #ffd23f;outline-offset:1px}
body.building #qbtn{z-index:30!important;pointer-events:auto!important}   /* R109: ⚑ ligger over alt i byggeskjermen */
#bld.sim .tray{display:none}
#bld.sim button[data-a="undo"],#bld.sim button[data-a="reset"],#bld.sim button[data-a="rotl"],#bld.sim button[data-a="rotr"],#bld.sim button[data-a="snap"],#bld.sim button[data-a="del"]{opacity:.25;pointer-events:none}
#btnBuild{position:fixed;right:12px;top:calc(max(8px,env(safe-area-inset-top)) + 112px);z-index:4;height:50px;max-width:min(64vw,300px);padding:0 18px;border-radius:25px;border:2px solid #3df0b0;background:#2a7f62dd;color:#fff;font:800 16px system-ui;display:none;touch-action:manipulation;line-height:1.05}#btnBuild small{display:block;font:600 13px system-ui;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
body.tipup #btnBuild{top:max(calc(max(8px,env(safe-area-inset-top)) + 112px),var(--tipb))}body.tipup #btnBuildSpan,body.tipup #btnBuildCard{visibility:hidden}#btnBuildSpan{position:fixed;right:12px;top:calc(max(8px,env(safe-area-inset-top)) + 166px);z-index:4;max-width:min(64vw,300px);padding:4px 10px;border-radius:12px;background:#0b1020cc;color:#fff;font:700 13px system-ui;text-align:center;display:none;pointer-events:none;line-height:1.3}#btnBuildSpan b.f{color:#3df0b0}#btnBuildSpan b.t{color:#ffd23f}#btnBuildSpan span{display:block;font-weight:600;color:#cfe8ff}#btnBuildCard{position:fixed;right:12px;top:calc(max(8px,env(safe-area-inset-top)) + 166px);z-index:4;width:min(46vw,190px);padding:4px 8px;border-radius:12px;background:#0b1020d0;border:1.5px dashed #3df0b0;color:#fff;font:600 13px system-ui;line-height:1.25;display:none;pointer-events:none}#btnBuildCard b{display:inline;color:#ffd23f;font-weight:800;font-size:13px;letter-spacing:.06em;margin-right:5px}#btnBuildCard.small{padding:3px 9px;font-size:13px;border-width:1px;opacity:.85;width:auto;max-width:min(46vw,190px)}
@media (orientation:landscape) and (max-height:520px){#bld .share{bottom:calc(max(8px,env(safe-area-inset-bottom)) + 48px + 76px + 44px)}#bld.hasloads .share{bottom:calc(max(8px,env(safe-area-inset-bottom)) + 48px + 76px + 88px)}#bld.sim .share{bottom:calc(max(8px,env(safe-area-inset-bottom)) + 48px + 76px)}#bld .share button{height:34px}#bld .zoom{flex-direction:column;top:max(56px,calc(env(safe-area-inset-top) + 48px));gap:4px}#bld .zoom button{height:34px;width:48px;font-size:20px}#btnBuild{top:max(56px,calc(env(safe-area-inset-top) + 48px))}#btnBuildSpan{top:max(56px,calc(env(safe-area-inset-top) + 48px));right:250px;max-width:220px}#btnBuildCard{top:max(114px,calc(env(safe-area-inset-top) + 106px));right:12px;width:200px}#bld .tray{height:54px;bottom:calc(max(8px,env(safe-area-inset-bottom)) + 48px)}#bld .tools{bottom:calc(max(8px,env(safe-area-inset-bottom)) + 48px + 76px)}#bld .loads{bottom:calc(max(8px,env(safe-area-inset-bottom)) + 48px + 76px + 44px)}#bld .loads button{height:36px}#bld .tools button{height:34px}#bld .chip{height:40px}#bld button{height:40px}}
`;

export function createBuildMode({ getCostOff = () => false, canCostOff = () => false, setCostOff = () => {}, nextPart = null, lift = null, onHeavyBreak = null, getClipSrc = null, getAudio = () => null, verkOn = false, matOn = false, getCine = () => false, getCine3d = () => 'on', getSack = () => true, getSackAsk = () => false, getChallenge = () => null, getChShare = () => false, onChShare = null, getWheels = () => false, getPunch = () => true, onWin = null, getDblBtn = () => true, onSettings = null, onNameTap = null, getHelp = () => ({ on: false, site: null }), getStars2 = () => true, getMissing = () => true, getView25 = () => false, getReal = () => false, getObj = () => true, getStory = () => false, getDouble = () => true, getCable = () => true, getSpring = () => true, getHow = () => 'steps', getHelpLevel = () => 'some', getHelpSetting = () => 'auto', getGuide = () => true, getTpl = () => true, getMyBridges = () => true, getPrune = () => true, onGoLevel = () => {}, onMenu, onStat = () => {}, onOpen = () => {}, onClose = () => {}, onStagePass = () => {}, menuLabel = () => 'Avslutt til meny', scene, LEVEL, player, $, T, logEv, toast, isPlay, isMenu, isBoss, isWon, isOv, getSnap, setSnap, allParts, audio, buzz, onChange, TOUCH, getSlow = () => false, getStrength = () => 1, onSolved = () => {}, getWorld = () => true, getBuildTex = () => true, getTexLow = () => false, getSeeHint = () => true, getDbl = () => true, getFine = () => true, getStress = () => true, getBreakFx = () => true, getLego = () => true, store = null, levelId = '', getBudget = () => true, getBonus = () => true, getCrumbs = () => 0, getBonusStep = () => 1, getLoads = () => true, getAutoNextLoad = () => true, getShare = () => true, getGhost = () => true, getCap = () => true, getTruss = () => true, getAxial = () => 1, getVersion = () => '', getCode = () => '', netFetch = undefined, copyText = undefined, getLabFree = () => true, getGrid = () => true, getGridHint = () => true, getSquareTip = () => true, getGridGuide = () => true, getGridMax = () => 6.5, getGridStress = () => true, getGridPeak = () => true, getGridDeck = () => true, getGridGamma = () => 0.5, getGridSlow = () => 0.3, getStage = () => ({ on: false }), getPlayGrid = () => true, getPlayLock = () => true, getBuildUx = () => false, getLoupe = () => true, getLoupeZoom = () => 3, getLoupeSize = () => 100, getBuildNext = () => true, getBuxHelp = () => ({ labels: true, suggest: false }), getSpan = () => ({ on: true, expert: false, help: 'normal' }), getGhostW = () => true, getCard = () => true, getPartsStart = () => true, getMirror = () => true, getTruss2 = () => ({ mode: 'auto', expert: false }), getSwapSteel = () => true, getBrace = () => true, getLive = () => false, getLiveStiff = () => 1, getLiveAnts = () => ({ on: false, load: 0.15 }), getAnts = () => [], getBuildStyle = () => 'both', getBend = () => 2, getCorners = () => true, getTapAdj = () => 0, getLabHint = () => true, getLabPieces = () => true, getLite = () => true, getClear = () => true, getInWorld = () => false, getFov = () => 50, getWorldTrans = () => ({ on: false, dur: 0.7 }), getHero3d = () => true, getGait = () => true, getSettle = () => ({ on: true, k: 3 }), getCamTake = () => true, getTension = () => true, getBounce = () => ({ on: true, scope: 'lab' }), getSackCap = () => 'lab' }) {
  initParts(LEVEL);
  const xtra = (b, dbl = getDouble()) => { const d = dbl ? extraOf(b) : undefined; if (!hasKinds(b.rg) || !isGrid(b)) return d; const k = kindCost(b.rg); return { cost: k.cost + (d?.cost || 0), parts: k.parts + (d?.parts || 0) }; };   // R441: hjul og lodd koster
  const costOff = () => !verk && !!getCostOff();   // R468
  const sfor = (s, b) => { const r = starsFor(s, b.placed, b.links, xtra(b)); return costOff() ? starsFree(r) : r; };   // R123: kostnad og stjerner inkluderer dobbel bro (planenes kopi og tverrstag)
  const sites = LEVEL.buildSites, parts = LEVEL.buildParts; for (const q of sites || []) setAshore(q, LEVEL.boxes);   // R379: der hylla står lenger inn enn broen, svinger 3D-tiny inn på den
  const enabled = sites.length > 0;
  if (verkOn) { getSack = getSackAsk = getStars2 = getChShare = getMissing = getMyBridges = getAutoNextLoad = () => false; }   // R439: fri bygging: ingen sekk-stige, stjerner eller deling, og egne lagringsplasser
  if (matOn) { getSack = getSackAsk = getStars2 = getChShare = getMissing = getSquareTip = getBrace = () => false; }   // R444: materialstedene: én sekk og ett oppdrag om gangen, og ingen råd om diagonaler der stedet lærer bort noe annet
  let winMat = null, mcourse = null;   // R444: hva som mangler når broen holdt ('need' | 'whole')
  let verk = null; const sackSeen = () => sack.lv || (verk ? verk.lv : 0);   // sekken som tegnes: stigens, eller den du har valgt i Verkstedet
  if (!isLab(LEVEL)) { const pg = ensurePlayGrid(sites); if (pg.length) logEv('bygg', `rutenett åpent i vanlige brett: ${pg.join(', ')}`); }   // R82: steder med to ankre og dekk får MODUS-knappen (brettfilene er uendret)
  const labSites = isLab(LEVEL) ? labSitesOf(LEVEL) : [], lab = labSites.length ? { reached: new Set(), moved: false, home: null } : null;   // R67: Bygglab (bygglab_logic.js): stedene på rad, ◀ ▶, ubegrenset mengde, målflagg
  const st = document.createElement('style'); st.textContent = css + kundeCss() + selbarCss() + roleCss() + nofloorCss() + gridCss() + trhCss() + swCss() + wheelCss() + buxCss() + cornersCss() + botCss() + peakInfoCss() + famCss() + liteCss() + lhStepsCss() + clearCss() + tplCss() + mybCss() + howCss() + loupeCss() + bnCss() + bhCss() + lhCss() + blkCss() + D25_CSS + (lab ? labCss() : '') + nameCss() + WORLD_CSS; document.head.appendChild(st);
  const types = { ...partTypes(LEVEL), ...bonusTypes() };   // R47: ekstradelene (smulebudsjett) har egne id-er og bor i samme tabell
  const mem = new Map(), st0 = store || { get: (k, d) => (mem.has(k) ? mem.get(k) : d), set: (k, v) => mem.set(k, v) };   // uten lagring (tester) holdes alt i minnet
  const bonusOpen = () => (getBonus() ? [...new Set([...unlockedBonus(getCrumbs(), getBonusStep()).map((b) => b.id), ...getBonusUnlocks(st0, levelId, Object.keys(bonusTypes()))])] : []);
  const B0 = (site) => createBuild(site, types, bonusOpen());
  const builds = new Map();                  // stedets id -> byggetilstand
  const labOpts = () => ({ unlimited: getLabFree() || allParts() });
  const getB = (site) => { let b = builds.get(site.id); if (!b) { b = B0(site); builds.set(site.id, b); if (lab) labFill(b, types, labOpts()); } return b; };
  let cnr = null, bot = null;   // R221 (R281: bot = samlet oppsett for bunnen i stående): hjørneknapper (opprettes etter bux)
  const TOPPX = () => bux.on() ? bux.topPx() : (innerHeight <= 520 ? 100 : 130) + (lab ? (innerHeight <= 520 ? LAB_TOP_LAND : LAB_TOP) : 0), BOTPX = () => bux.on() ? (bot && bot.on ? bot.reserve() : Math.max(bux.botPx(), cnr && cnr.want() ? cnr.reserve() : 0)) : (grid.on() ? (innerHeight <= 520 ? 96 : 124) : (innerHeight <= 520 ? 110 : 160)) + (active && loadList().length > 1 ? (innerHeight <= 520 ? 40 : 48) : 0) + (active ? (innerHeight <= 520 ? 40 : 46) : 0);   // R50: delingsrad over lastknappene
  let active = null, view = null, sel = null, selLink = null, drag = null, W = 0, H = 0, hint = '';
  let lastTap = null, zoomMsg = '', zoomMsgT = 0;   // R44: dobbelttrykk og zoom-melding
  let bendSim = null, bendRest = null, weakSeen = false;   // R220: hvilestilling for forsterket bøyning, og om «svakest» er logget i denne prøven
  let effCache = null;   // R237: poeng for siste bestått prøve
  let gPeaks = null, gSum = null, gSpeed = 'play';   // R73: topp per stav, «største belastning» etter prøven, tempo (SLOW/PAUSE)
  let loadMore = null, loadAuto = false, loadCnt = { done: 0, total: 0 }, simLoad = DEFAULT_LOAD, sim = null, simAcc = 0, simMarks = [], simDone = false, simT0 = 0, confetti = [], simBreaks = [], simWhy = null, simHelp = null, breakAt = -9;   // R25: PRØV
  const solved = new Set(); let seeShown = false;
  const recs = new Map(); let recorder = null, ghostRec = null, replaying = false, winSolved = false;   // R50: siste prøve per sted (opptak), spøkelse, replay
  let winRes = null, starsCache = null, lastCrumbs = -1, lastBo = true, lastBonusKey = '';   // R47: siste vellykkede bygg (kostnad og stjerner), bufret stjernekart, bonus-sjekk
  const wonText = () => (getBudget() && winRes ? T('build.wonStars', { name: starText(winRes.stars), n: winRes.cost }) : T('build.won'));
  const starsMap = () => { if (!starsCache) { starsCache = {}; for (const [k, v] of Object.entries(getBuildStars(st0, levelId))) starsCache[k] = v.stars; } return starsCache; };
  // R47: ekstradeler som smulene har åpnet legges i brettet til alle byggestedene (og husk dem, så de ikke forsvinner om smulene nullstilles)
  function syncBonus(announce = true) {
    const open = bonusOpen(), key = open.join(',');
    if (key === lastBonusKey) return; lastBonusKey = key;
    const fresh = recordBonus(st0, levelId, open, Object.keys(bonusTypes()));
    for (const s of sites) { const b = getB(s); for (const id of open) if (!b.have.includes(id)) addPart(b, id); }
    if (announce) for (const id of fresh) { const b = BONUS.find((x) => x.id === id); logEv('bygg', `ekstradel ${id} (${b.type}) åpnet med ${getCrumbs()} smuler`); toast(T('build.bonusNew', { name: T('build.p.' + b.type) })); audio?.bhop?.(); }
    if (active) trayRender(); if (fresh.length) onChange?.();
  }
  const loadSel = new Map(), passedL = new Map();   // R48: valgt testlast per sted, og hvilke laster som har klart gjeldende bygg ({ sig, ids })
  // R74: oppdraget i rutenett-modus (grid_stage.js): egne laster (tyngre), budsjett og låsing; bare når byggingen står i rutenett-modus og innstillingen er på
  const stageCfg = () => getStage() || {};
  const stageHere = () => !!active && (!!verk || !!stageCfg().on) && hasStage(active);
  const stageNow = () => {
    const g0 = stageHere() && isGrid(getB(active)) ? withBonus(stageScaled(active, { massK: stageCfg().massK, budgetK: stageCfg().budgetK, fam: famOn(active) }), foundCount(parts), getPartsStart() && !lab) : null, g = costOff() ? stageFree(g0) : g0;
    const rg = active ? getB(active)?.rg : null; if (rg) { if (g && g.maxRods) rg.maxRods = g.maxRods; else if (rg.maxRods) delete rg.maxRods; }   // R237: stavbudsjettet gjelder bare mens oppdraget er på (fri bygging uten krav når det er av)
    return g;
  };   // R120: funnet del = +1 på budsjettet (bonus)
  const lsite = () => stageSite(active, stageNow());
  let gPassCache = null; const gPass = () => gPassCache || (gPassCache = passRead(st0, levelId));
  const playHere = () => !!active && isPlaySite(active);
  const pstore = playStore(st0), gstore = { get: (k, d) => (playHere() ? pstore : st0).get(k, d), set: (k, v) => (playHere() ? pstore : st0).set(k, v) };   
  let freeSite = null;   // R260: hurtiglenken (LAB 8) åpner stedet selv om det forrige ikke er bestått
  const playLockedFor = (site) => !!site && site.id !== freeSite && playLocked({ levelId, site, passed: firstPassed(getBuildStars(st0, PLAY.firstLevel)) || passRead(st0, PLAY.firstLevel).has(PLAY.firstSite), lockOn: getPlayLock() });
  const stageLockedFor = (site) => !!site && site.id !== freeSite && !!stageCfg().on && hasStage(site) && stageLocked(sites, gPass(), site.id, stageCfg().lock !== false);
  let winOver = false, winR2 = null;   // R126: runde 2 for siste bestått prøve ({ ev, rec })
  const loadsOn = () => (getLoads() || !!lab || requiredLoads(lsite()).length > 0);
  const loadList = () => offered(lsite(), getLoads() || !!lab);
  const curLoad = () => { const l = loadList(), v = loadSel.get(active.id); return l.includes(v) ? v : l.includes(DEFAULT_LOAD) ? DEFAULT_LOAD : l[0]; };
  const passedOf = (site) => { const b = builds.get(site.id), e = passedL.get(site.id); return e && b && e.sig === sigOf(b) ? e.ids : []; };
  const committed = new Map();               // R26: stedets id -> bygget (som tekst) som står i verdenen akkurat nå
  const worldPlaced = new Map();             // stedets id -> delene slik de ligger etter at de har satt seg
  const worldDbl = new Map();                // R123: dobbel bro i verden: stedets id -> { sp, road: Set, lines }
  const worldMeshes = new Map();             // stedets id -> three-gruppe med de ferdige delene
  const worldRoles = new Map();              // R157: stedets id -> Map(del-id -> rolle) slik bygget står i verdenen (bare gulv er faste flater)
  const cdef = (B) => classicDef(B.site, B.placed, B.links);   // R157: klassisk bygg til fysikken, med rollene (lasten går forbi bjelker)
  const sigOf = (B) => JSON.stringify(serialize(B).placed) + (isGrid(B) && B.rg.dbl ? JSON.stringify(B.rg.dbl) : '') + (isGrid(B) && hasKinds(B.rg) ? JSON.stringify(B.rg.nodes.filter((n) => n.kind).map((n) => [n.u, n.v, n.kind])) : '');   // R123: dobbel bro hører med til signaturen
  let btex = null;   // R117: delte teksturer/materialer for bygde deler (lages første gang de trengs)
  const worldTex = () => btex || (btex = createBuildTex(THREE, { make: (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, low: !!getTexLow?.() }));
  function showWorld(site) {                 // tegn bygget i verdenen (delene står i designposen; nedbøyningen under last kommer fra liveUpdate, R49b/R220)
    liveRestore(site); hideWorld(site.id); const g = new THREE.Group(), hd = worldMeshDepth(site), tx = getBuildTex?.() !== false ? worldTex() : null;   // R112: litt smalere enn sokkelen (ingen z-fighting)
    const dress = (m) => { if (tx) { m.castShadow = true; m.receiveShadow = true; } return m; };   // R117: som møblene (skyggebudsjettet i main.js begrenser kasterne)
    const D = worldDbl.get(site.id), WR = worldRoles.get(site.id);
    for (const p of worldPlaced.get(site.id) || []) {
      const t = partType(p.type);
      if (isLoadId(p.id)) { const sd = hd * 0.36, m = dress(tx ? new THREE.Mesh(tx.geometry(p.type, t.w, t.h, sd, p.id), tx.material(p.type, t.color)) : new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, sd), new THREE.MeshStandardMaterial({ color: t.color, roughness: 0.65, metalness: 0.5 }))); m.position.set(site.x + p.u, site.y + p.v, site.z + (hd - sd) / 2 - 0.04); m.rotation.z = p.rot || 0; g.add(m); continue; }   // R441: loddet henger i stripa til bjelkene, uten kollisjon
      if (tx && isSpringRod(p.type)) { const sd = hd * 0.36, sm = dress(new THREE.Mesh(tx.geometry(p.type, t.w, t.h, sd, p.id), tx.material(p.type, t.color))); sm.position.set(site.x + p.u, site.y + p.v, site.z + (hd - sd) / 2 - 0.04); sm.rotation.z = p.rot || 0; g.add(sm); continue; }   // R440: fjæren står i samme stripe som bjelkene
      if (!D && WR && WR.get(p.id) === ROLE_BEAM) {   // R157: bjelke i rommet: mørkere, smalere og litt bak veibanen (R326: fast i samme stripe, build_world.js; kan ikke gripes). Samme antall tegnekall som før.
        const bd = hd * 0.36, bm = dress(tx ? new THREE.Mesh(tx.geometry(p.type, t.w, t.h * BEAM_NARROW, bd, p.id + 'b'), tx.material(p.type, darken(t.color))) : new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h * BEAM_NARROW, bd), new THREE.MeshStandardMaterial({ color: darkenInt(parseInt(String(t.color).slice(1), 16) || 0xc98a45), roughness: 0.75 })));
        bm.position.set(site.x + p.u, site.y + p.v, site.z + (hd - bd) / 2 - 0.04); bm.rotation.z = p.rot || 0; bm.userData.role = ROLE_BEAM; g.add(bm); continue;
      }
      const m = dress(tx ? new THREE.Mesh(tx.geometry(p.type, t.w, t.h, hd, p.id), tx.material(p.type, t.color))
        : new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, hd), new THREE.MeshStandardMaterial({ color: t.color, roughness: 0.65, metalness: p.type === 'weight' ? 0.5 : 0 })));
      m.position.set(site.x + p.u, site.y + p.v, site.z); m.rotation.z = p.rot || 0; m.userData.partId = p.id;   // R49b
      if (D) {   // R123: dobbel bro: to plan (foran og bak) og dekk mellom dem; tverrstagene tegnes under
        const pd = PLANE_T - 0.04, mk = (dep, dz) => { const q = dress(tx ? new THREE.Mesh(tx.geometry(p.type, t.w, t.h, dep, p.id + dz), tx.material(p.type, t.color)) : new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, dep), new THREE.MeshStandardMaterial({ color: t.color, roughness: 0.65 }))); q.position.set(site.x + p.u, site.y + p.v, site.z + dz); q.rotation.z = p.rot || 0; g.add(q); };
        mk(pd, -D.sp / 2); mk(pd, D.sp / 2); if (D.road.has(p.id)) mk(D.sp - PLANE_T - 0.04, 0);
      } else g.add(m);
      if (t.pivot) { const f = fulcrum(site, p); if (f) { const fw = f.max[0] - f.min[0], fh = f.max[1] - f.min[1], fm = dress(tx ? new THREE.Mesh(tx.geometry('plank_s', fw, fh, hd, f.id), tx.material('plank_s', '#' + f.color.toString(16).padStart(6, '0'))) : new THREE.Mesh(new THREE.BoxGeometry(fw, fh, hd), new THREE.MeshStandardMaterial({ color: f.color, roughness: 0.7 }))); fm.position.set((f.min[0] + f.max[0]) / 2, (f.min[1] + f.max[1]) / 2, (f.min[2] + f.max[2]) / 2); g.add(fm); } }
    }
    for (const b of LEVEL.boxes) if (b.built === site.id && b.id.startsWith('byggskjot_')) { const w = b.max[0] - b.min[0], h = b.max[1] - b.min[1], m = dress(new THREE.Mesh(new THREE.BoxGeometry(w, h, hd), new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.7 }))); m.position.set((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, site.z); g.add(m); }   // R455: skjøten til den virkelige kanten
    if (D) {   // R123: tverrstagene: tynne tre-staver mellom planene
      const bm = new THREE.MeshStandardMaterial({ color: 0xb98a55, roughness: 0.7 }), up = new THREE.Vector3(1, 0, 0);
      for (const l of D.lines) { const a = new THREE.Vector3(l.a.x, l.a.y, l.a.z), b = new THREE.Vector3(l.b.x, l.b.y, l.b.z), len = a.distanceTo(b), q = new THREE.Mesh(new THREE.BoxGeometry(len, 0.22, 0.22), bm); q.position.copy(a).add(b).multiplyScalar(0.5); q.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); g.add(q); }
    }
    const WB = getB(site); if (isGrid(WB) && hasKinds(WB.rg)) {   // R441: tauene over hjul, og hjulene (bokser, så de følger broen når den gir etter)
      const rm = new THREE.MeshStandardMaterial({ color: 0xc79a5a, roughness: 0.9 }), wm = new THREE.MeshStandardMaterial({ color: 0x4a4a56, roughness: 0.5, metalness: 0.3 }), rz = site.z + hd / 2 - 0.02, bx = (u, v, a, l, h, d, mt) => { const m = dress(new THREE.Mesh(new THREE.BoxGeometry(l, h, d), mt)); m.position.set(site.x + u, site.y + v, rz); m.rotation.z = a; g.add(m); };
      for (const r of settledRopes(gridSimDef(WB), worldPlaced.get(site.id) || [])) { for (const q of ropeBits(r.pts, WHEEL.r, 3)) bx(q.u, q.v, q.a, q.len + 0.05, 0.14, 0.14, rm); for (const w of r.pts.slice(1, -1)) for (let i = 0; i < 4; i++) bx(w.u, w.v, i * Math.PI / 4, WHEEL.r * 1.85, WHEEL.r * 0.77, 0.2 + i * 0.002, wm); for (const i of r.winch || []) bx(r.pts[i].u, r.pts[i].v, 0, WINCH.r * 2.6, WINCH.r * 2, 0.5, rm); }
    }
    lift?.(g); scene.add(g); worldMeshes.set(site.id, g);
    if (tx && g.children.length) { const st = tx.stats(); logEv('bygg', `teksturer på bygde deler: ${site.id}, ${g.children.length} deler, ${st.materials} materialer, ${st.textures} teksturer, ${(st.bytes / 1024).toFixed(0)} KB`); }
  }
  const redrawWorld = () => { for (const id of [...worldMeshes.keys()]) { const s = sites.find((q) => q.id === id); if (s) showWorld(s); } };   // R117: ⚙-valget slått av/på midt i spillet
  const worldTex_shared = (m) => !!m?.userData?.buildTex;   // R117: delte materialer disponeres ikke per del
  let staleN = 0; const staleSync = (force) => {   // R445: er broen slettet eller endret etter en bestått prøve, skjules den gamle 3D-broen i rommet med en gang (den fjernes helt når du går ut). Settes den tilbake med ANGRE, vises den igjen.
    if (!active || sim || c3v.on || (!force && ++staleN % 6)) return; const g = worldMeshes.get(active.id); if (g) g.visible = committed.get(active.id) === sigOf(getB(active));
  };
  function hideWorld(id) { const g = worldMeshes.get(id); if (g) { scene.remove(g); g.traverse?.((o) => { o.geometry?.dispose?.(); if (!worldTex_shared(o.material)) o.material?.dispose?.(); }); worldMeshes.delete(id); } }
  // R49b: live-vekt i verdenen (build_live_logic.js). Av som standard: da gjør ingenting her noe.
  const bendK = () => bendOf(getBend?.() ?? BEND_DEF);   // R220: forsterkning av nedbøyning (1 = som før)
  const spSnd = createSpringSound(), whSnd = createSpringSound(SP_WHEEL), rodSnd = createSpringSound(SP_ROD), liveSnd = createLiveSound(), bendSnd = createBendSound(), bendLog = [], spLogged = new Set();   // R196: lyd på fjær, trinse og live-vekt
  const liveSt = new Map();                  // stedets id -> { st, cap, key, parts: Map(del-id -> { boxes, mesh, applied }), still }
  const livePid = (site, id) => (worldDbl.has(site.id) ? id.replace(/_[fbd]$/, '') : id);   // R421: dobbel bro har to plan og et dekk per del
  // R421: bygget som én bøyelinje: festene, og maskene med hjørnene delt langs broen. null = gammel måte (vippe, bygg uten to fester)
  function sagSite(site) {
    const B = getB(site), wp = worldPlaced.get(site.id) || []; if (!isGrid(B) || wp.some((p) => partType(p.type).pivot)) return null;
    const segs = wp.filter((p) => !isLoadId(p.id)).map((p) => { const h = partType(p.type).w / 2, c = Math.cos(p.rot || 0) * h, s = Math.sin(p.rot || 0) * h; return { a: { u: p.u - c, v: p.v - s }, b: { u: p.u + c, v: p.v + s } }; });
    const sup = supportsOf([...gridAnchors(site), ...(site.grid?.roadTo ? [site.grid.roadTo] : [])], segs)   /* R423: broen hviler på kanten uten feste */; if (sup.length < 2) return null;
    const ms = [], down = new THREE.Vector3(), v = new THREE.Vector3(), q = new THREE.Quaternion();
    worldMeshes.get(site.id)?.children.forEach((m) => {
      const g0 = m.geometry, w = g0?.parameters?.width ?? (g0?.boundingBox || (g0?.computeBoundingBox?.(), g0?.boundingBox))?.max.x * 2; if (!g0?.index || !(w > 0)) return;
      const at = {}; for (const [k, a] of Object.entries(g0.attributes)) at[k] = { size: a.itemSize, array: a.array };
      const r = splitBox(at, g0.index.array, w), g = new THREE.BufferGeometry(); for (const k of Object.keys(at)) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(r.attrs[k]), at[k].size)); g.setIndex(r.index);
      const pos = g.attributes.position, n = pos.count, us = new Float32Array(n); pos.setUsage?.(THREE.DynamicDrawUsage); m.updateMatrix();
      for (let i = 0; i < n; i++) us[i] = v.fromBufferAttribute(pos, i).applyMatrix4(m.matrix).x - site.x;
      down.set(0, -1, 0).applyQuaternion(q.copy(m.quaternion).invert()); g.computeBoundingSphere(); g.boundingSphere.radius += 1.5; g0.dispose?.(); m.geometry = g;
      ms.push({ pos, us, rest: pos.array.slice(), dx: down.x, dy: down.y, dz: down.z, m });
    });
    return { sup, ms, st: sagState(), u: 0 };
  }
  function sagDraw(e, site, amp, u0, up) {   // masker og kollisjonsbokser etter samme linje; figuren følger flaten han står på
    const G = e.sag, gone = new Set(e.falling.map((f) => f.m));
    for (const { pos, us, rest, dx, dy, dz, m } of G.ms) { if (gone.has(m)) continue; const A = pos.array; for (let i = 0, j = 0; i < us.length; i++, j += 3) { const d = sagAt(G.sup, us[i], u0, amp); A[j] = rest[j] + dx * d; A[j + 1] = rest[j + 1] + dy * d; A[j + 2] = rest[j + 2] + dz * d; } pos.needsUpdate = true; }
    for (const q of e.parts.values()) for (const b of q.boxes) sagBoxes([b], amp ? sagAt(G.sup, boxU(b.min[0] - site.x, b.max[0] - site.x, up), u0, amp) : 0, b.sag || 0, player);
  }
  function liveSite(site) {
    let e = liveSt.get(site.id); if (e) return e;
    const g = worldMeshes.get(site.id), parts = new Map(), pre = `bygg_${site.id}_`;
    for (const b of LEVEL.boxes || []) if (b.built === site.id && b.id.startsWith(pre)) { const id = livePid(site, b.id.slice(pre.length)); (parts.get(id) || parts.set(id, { boxes: [], mesh: null, applied: 0 }).get(id)).boxes.push(b); }
    g?.children.forEach((m) => { const q = parts.get(m.userData.partId); if (q && !q.mesh) q.mesh = m; });
    e = { st: liveState(), cap: null, parts, still: 0, falling: [], lastOn: false, sag: null }; e.sag = sagSite(site); liveSt.set(site.id, e); return e;
  }
  // R421: bæreevnen (ca. fem prøver i fysikken) ble regnet i bildet der tiny tok første steg ut på broen: et hakk på flere hundre ms, og på nytt hver gang en meny ble lukket.
  // Nå regnes den i små biter (CAP_MS per bilde) fra broen står i rommet, og huskes til bygget eller fysikkvalgene endres. Til den er klar: foreløpig tall, og broen kan ikke briste.
  const CAP_MS = 2, CAP_GUESS = { n: 8, max: 0, guess: true }, capMemo = new Map();   // stedets id -> { key, cap, gen }
  function capTick(site) {
    const key = `${committed.get(site.id)}|${getStrength()}|${JSON.stringify(famOpts(site))}`; let c = capMemo.get(site.id);
    if (!c || c.key !== key) { const B = getB(site); c = { key, cap: null, gen: null, ms: 0 }; capMemo.set(site.id, c); try { c.gen = capacityGen(isGrid(B) ? gridSimDef(B) : cdef(B), { strength: getStrength(), ...famOpts(site) }); } catch { c.cap = { n: 0, max: 0 }; } }
    if (c.cap) return c.cap; const t0 = performance.now(), until = t0 + CAP_MS;
    try { do { const r = c.gen.next(); if (r.done) { c.cap = r.value; c.gen = null; } } while (!c.cap && performance.now() < until); } catch { c.cap = { n: 0, max: 0 }; c.gen = null; }
    c.ms += performance.now() - t0; return c.cap;
  }
  function liveCap(site, e) {
    if (e.cap) return e.cap; e.cap = capTick(site); if (!e.cap) return CAP_GUESS;
    logEv('bygg', `live-vekt: grense ${site.id} tåler ca. ${e.cap.n} klosser (stivhet ${stiffOf(getLiveStiff())})`); return e.cap;
  }
  // R455: samme prøve som PRØV, med den tunge tingen: regnes i små biter fra tingen er tatt
  let hvy = null;   // { site, key, gen, r, u0 }
  function heavyTick(site) {
    const B = getB(site), key = `${site.id}|${committed.get(site.id)}|${getStrength()}|${JSON.stringify(famOpts(site))}`;
    if (!hvy || hvy.key !== key) { hvy = { site, key, gen: null, r: null, u0: NaN }; const st = stageIn(stageOf(site), famOn(site)); try { if (!isGrid(B) || !st) throw 0; hvy.gen = carryGen(gridSimDefAuto(B).def, { strength: getStrength(), load: st.loads[st.loads.length - 1], walk: true, axial: getAxial(), ...(getWheels() ? { wheels: true } : {}), ...(getPunch() ? {} : { punch: false }), massK: +(st.massK * (site.grid.stage0 ? 1 : WISH.heavy)).toFixed(2), ...famOpts(site) }); } catch { hvy.r = { ok: true, u: null }; } }
    if (hvy.r) return hvy.r; const until = performance.now() + CAP_MS;
    try { do { const q = hvy.gen.next(); if (q.done) { hvy.r = q.value; hvy.gen = null; } } while (!hvy.r && performance.now() < until); } catch { hvy.r = { ok: true, u: null }; }
    if (hvy.r) logEv('ønske', `broen ${site.id} med tung ting: ${hvy.r.ok ? 'holder' : `ryker ved u ${hvy.r.u.toFixed(1)}`}`); return hvy.r;
  }
  function liveMove(e, id, d) {              // flytt boksene og meshen til en del til nedbøyning d (enheter)
    const q = e.parts.get(id); if (!q) return; const dd = sagBoxes(q.boxes, d, q.applied, player); if (!dd) return;   // R321: boksene husker nedbøyningen (trinn mellom delene regnes fra designposen)
    if (q.mesh) q.mesh.position.y -= dd;
    q.applied = d;
  }
  function liveRestore(site) {               // alt tilbake til designposen (valget slått av, eller bygget fjernet)
    const e = liveSt.get(site.id); if (!e) return; for (const id of e.parts.keys()) liveMove(e, id, 0); if (e.sag) { const f = e.falling; e.falling = []; sagDraw(e, site, 0, 0, 0); e.falling = f; }
    for (const f of e.falling) f.m.visible = false; liveSt.delete(site.id);
    if (!liveSt.size) for (const t of getAnts() || []) { t.liveY = 0; t.liveVy = 0; t.livePart = null; t.liveFall = false; }   // R49c: mauras tegne-forskyvning tilbake
  }
  // R49c: maur som står på bygget. Bare tegningen flyttes (t.liveY); mauras bevegelse og kollisjon (ants.js) røres ikke.
  function liveAnts(site, e, dt, cfg) {
    const ants = getAnts() || [], solids = [];
    for (const [id, q] of e.parts) if (!e.st.broken.has(id)) for (const b of q.boxes) solids.push({ part: id, min: b.min, max: b.max });
    const st = cfg ? antStanding(ants, solids, cfg.load, undefined, undefined, DEFL_MAX * bendK()) : [];
    for (const t of ants) if (t.livePart && e.parts.has(t.livePart)) t.livePart = null;
    for (const s of st) s.ant.livePart = s.part;
    return st;
  }
  function liveAntsAnim(site, e, dt, brokeIds) {   // mauras forskyvning følger delens nedbøyning; på en del som brister faller de med den
    for (const t of getAnts() || []) {
      if (t.liveFall) { t.liveVy = (t.liveVy || 0) - 30 * dt; t.liveY = (t.liveY || 0) + t.liveVy * dt; if (t.liveY < -9) { t.liveFall = false; t.liveY = 0; t.liveVy = 0; t.alive = false; t.dead = 25; t.squash = 1; } continue; }
      if (t.livePart && brokeIds.includes(t.livePart)) { t.liveFall = true; t.liveVy = 0; continue; }
      const want = t.livePart ? -(e.st.defl.get(t.livePart) || 0) : 0, cur = t.liveY || 0;
      t.liveY = Math.abs(want - cur) <= DEFL_RATE * dt ? want : cur + Math.sign(want - cur) * DEFL_RATE * dt;
    }
  }
  function liveUpdate(dt, playing) {
    const on = !!getLive() && !!playing && !active && getWorld();
    for (const [sid, e] of [...liveSt]) if (!on || !committed.has(sid)) { const s = sites.find((q) => q.id === sid); if (s) liveRestore(s); else liveSt.delete(sid); }
    for (const e of liveSt.values()) for (const f of e.falling) { f.vy -= 30 * dt; f.m.position.y += f.vy * dt; f.m.rotation.z += f.w * dt; f.t += dt; if (f.t > 2.5) f.m.visible = false; }
    if (!on) return;
    for (const site of sites) {
      if (!committed.has(site.id)) continue; const heavy = !!player.carry?.heavy && worldPlaced.get(site.id)?.length ? { r: heavyTick(site) } : null;   // R455
      const wp = worldPlaced.get(site.id); if (!wp?.length) continue;
      if (!capMemo.get(site.id)?.cap) capTick(site);
      const gb = player.onGround ? player.groundBox : null, pre = `bygg_${site.id}_`, antCfg = getLiveAnts(), antsOn = !!antCfg?.on && (getAnts() || []).length > 0;
      let e = liveSt.get(site.id);
      const part = gb && gb.built === site.id && gb.id.startsWith(pre) ? livePid(site, gb.id.slice(pre.length)) : null;
      if (!e && !part && !antsOn) continue;
      e = e || liveSite(site); const standing = [];
      if (part) { e.still = 0.2; e.part = part; } else e.still = Math.max(0, e.still - dt);     // kort pause uten bakkekontakt (hopp, kant) holder lasten
      if (e.still > 0 && e.part) standing.push({ part: e.part, u: player.x - site.x, v: player.y - site.y, load: FIG_LOAD + (player.carry && !heavy && !player.carry.airy ? CARRY_LOAD : 0) });
      const antSt = antsOn ? liveAnts(site, e, dt, antCfg) : []; for (const a of antSt) standing.push({ part: a.part, u: a.ant.x - site.x, v: 0, load: a.load });
      if (!standing.length && !e.st.defl.size && !e.sag?.on && !(getAnts() || []).some((t) => t.liveY || t.liveFall)) continue;
      const dbl = worldDbl.has(site.id); if (dbl && !e.sag) continue;   // dobbel bro: bøyer seg (R421), men brister ikke i rommet (som før)
      const cap0 = liveCap(site, e), cap = liveLimit(cap0, getLiveStiff()) * (dbl ? 2 : 1), r = liveStep(e.st, wp, standing, dbl || cap0.guess ? 1e9 : cap, dt, { k: bendK() });
      if (heavy && part && !bnc) { const u = player.x - site.x; if (!e.st.broken.has(part) && heavyBreak(heavy.r, u, hvy.u0)) { e.st.broken.add(part); e.st.defl.delete(part); r.broke.push(part); heavyBroke = true; } hvy.u0 = u; } else if (hvy && !part) hvy.u0 = NaN;   // R455
      const brokeIds = r.broke.slice();
      if (e.sag) {
        const G = e.sag, c = loadCenter(standing), sp = c && sagSpan(G.sup, c.u), up = player.x - site.x, want = sp ? sagAmp(c.load + (heavy && part ? WISH.sag : 0), cap, sp.L, bendK()) : 0;
        const live = sagStep(G.st, want, sp ? c.u : null, dt), u0 = G.st.u0 ?? 0; e.st.defl.clear(); r.maxDefl = 0;
        if (live || G.on) { G.on = live; sagDraw(e, site, G.st.amp, u0, up); for (const p of wp) if (!e.st.broken.has(p.id)) { const d = Math.max(0, sagAt(G.sup, p.u, u0, G.st.amp)); if (d > 1e-5) { e.st.defl.set(p.id, d); r.maxDefl = Math.max(r.maxDefl, d); } } }
        e.st.max = Math.max(e.st.max, r.maxDefl); if (want > 0 && !G.logged) { G.logged = true; logEv('bygg', sagLine(site.id, G.sup, want, c.u)); } if (!live) G.logged = false;
      } else for (const id of e.st.defl.keys()) liveMove(e, id, e.st.defl.get(id));
      liveAntsAnim(site, e, dt, brokeIds);
      if (antSt.length) { const ml = maxLoad(liveLoad(wp, standing)); e.antPeak = Math.max(e.antPeak || 0, antSt.length); e.antMax = Math.max(e.antMax || 0, ml); e.antGone = 0; if (!e.antLogged) { e.antLogged = true; audio?.blive?.('ants'); logEv('bygg', `live-vekt maur: ${antSt.length} maur på ${site.id}, største last ${ml.toFixed(2)} av grensen ${cap.toFixed(2)}`); } }
      else if (e.antLogged && (e.antGone = (e.antGone || 0) + dt) > 1) { logEv('bygg', `live-vekt maur: ferdig ${site.id}, flest ${e.antPeak} maur, største last ${e.antMax.toFixed(2)}`); e.antLogged = false; e.antPeak = 0; e.antMax = 0; }
      for (const id of r.broke) {
        const q = e.parts.get(id); if (!q) continue;
        for (const b of q.boxes) { const i = LEVEL.boxes.indexOf(b); if (i >= 0) LEVEL.boxes.splice(i, 1); }
        if (q.mesh) e.falling.push({ m: q.mesh, vy: 0, w: (id.length % 2 ? 1 : -1) * 1.5, t: 0, id, y0: q.mesh.position.y, r0: q.mesh.rotation.z, a0: q.applied });   // R339: id og posen ved bruddet, så broen kan settes opp igjen
        const figOn = e.part === id; if (figOn) { player.onGround = false; player.groundBox = null; e.part = null; figBroke = true; }
        audio?.bbreak?.(); buzz?.([60, 30, 60]); if (!(figOn && bounceHere())) toast(T('build.live.break'));
        logEv('bygg', `live-vekt: brudd ${site.id}/${id}, last ${(liveLoad(wp, standing).get(id) ?? 0).toFixed(2)} over grensen ${cap.toFixed(2)}, maur ${antSt.filter((a) => a.part === id).length}, nedbøyning ${e.st.max.toFixed(2)}`);
      }
      if (figBroke && !bnc && bounceHere()) bounceStart(site, r.broke);   // R339: tiny hopper tilbake til kanten, broen settes opp igjen når han har landet
      figBroke = false; heavyBroke = false;
      if (e.sag && getTension() !== false && e.still > 0) {   // R422: knirk etter bøyningen der tiny står
        const G = e.sag, bs = bendSnd.step(site.id, sagAt(G.sup, G.st.u0 ?? 0, G.st.u0 ?? 0, G.st.amp) / bendK(), tNow, matOfType(wp.find((p) => p.id === e.part)?.type)); if (bs) { audio?.blive?.(bs.kind, bs.k, bs.pitch, bs.mat); if (bendLog.push(bs) > 20) bendLog.shift(); }
      } else if (e.sag && getTension() !== false) { const s = bendSnd.end(site.id); if (s) logEv('bygg', bendLine(site.id, s)); }
      else { const bs = liveSnd.bend(site.id, r.maxDefl / bendK()); if (bs) { audio?.blive?.(bs.kind, bs.k); logEv('bygg', sndLog('blive', 'bend', bs.k)); } }
      if (r.maxDefl > 0.05 && !e.lastOn) { e.lastOn = true; logEv('bygg', `live-vekt: nedbøyning ${site.id}, største ${r.maxDefl.toFixed(2)} enheter`); } else if (r.maxDefl < 0.01) e.lastOn = false;
    }
  }
  // R339: brudd i verdenen mens tiny går over: han hopper tilbake til kanten han kom fra (bounceWatch husker den), og broen settes opp igjen
  // (de falne delene og boksene tilbake der de var, uten ny fysikk eller nye mesher, så ingen hakk). R361: alle brobrett (getBounce().scope 'all').
  const bw = createBounceWatch(); let bnc = null, figBroke = false, heavyBroke = false;
  const bounceHere = () => { const o = getBounce() || {}; return bounceOn({ on: o.on !== false, lab: !!lab, scope: o.scope || 'all' }); };
  function bounceStart(site, ids) {
    const to = bounceTarget(bw, site, LEVEL.boxes), hop = to ? hopPlan({ x: player.x, y: player.y, z: player.z }, to) : null;
    if (!hop) { logEv('bygg', `R339 brudd i verden: ${site.id}, ingen kant å hoppe tilbake til (faller som før)`); toast(T('build.live.break')); return false; }
    bnc = { site, hop, ids: ids.slice() }; if (!heavyBroke) toast(T('build.live.bounce')); logEv('bygg', bounceLine(site.id, ids, hop)); if (heavyBroke) onHeavyBreak?.(site.id); return true;
  }
  function liveHeal(site) {   // alt som brast settes tilbake der det var, og nedbøyningen går tilbake til designposen
    const e = liveSt.get(site.id);
    if (!e) { if (committed.has(site.id)) { committed.delete(site.id); commitWorld(site, 'R339 satt opp igjen'); } return 0; }   // live-tilstanden er borte (menyen ble åpnet midt i hoppet): sett bygget i verden på nytt
    let n = 0;
    for (const f of e.falling) {
      if (!f.id) continue; const q = e.parts.get(f.id); if (!q) continue;
      for (const b of q.boxes) if (!LEVEL.boxes.includes(b)) LEVEL.boxes.push(b);
      f.m.position.y = f.y0 - ((q.applied || 0) - (f.a0 || 0)); f.m.rotation.z = f.r0; f.m.visible = true; n++;
    }
    e.falling = []; liveRestore(site); return n;
  }
  function hopTick(dt) {   // main.js: mens hoppet går, styrer det figuren (i stedet for fysikken)
    if (!bnc) return false;
    const h = bnc.hop, p = bHopStep(h, dt), dx = h.to.x - h.from.x, dz = h.to.z - h.from.z, l = Math.hypot(dx, dz);
    player.x = p.x; player.y = p.y; player.z = p.z; player.vx = player.vy = player.vz = 0; player.onGround = false; player.groundBox = null; player.state = 'air'; player.hang = null; player.climb = null;
    if (l > 1e-3) { player.fx = dx / l; player.fz = dz / l; }
    if (p.done) { const n = liveHeal(bnc.site); logEv('bygg', `R339 tiny landet på kanten (${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}), ${bnc.site.id} satt opp igjen (${n} deler)`); bnc = null; }
    return true;
  }
  // R334: hvor delene ender opp i verdenen (settledPlaced: 1,5 s fysikk) regnes i små biter mens PRØV går (settleTick i stepSim), ikke alt i bildet der broen holder (~90 ms hakk).
  // Nøkkelen er hele simuleringsoppsettet, så et ferdig resultat brukes bare når det er nøyaktig samme bygg; ellers regnes det som før.
  let settle = null;
  const settleDef = (B) => (isGrid(B) ? gridSimDef(B) : cdef(B));
  const settleOpts = (site, B) => ({ strength: getStrength(), ...(isGrid(B) ? famOpts(site) : {}) });   // R411 (BYGG-6): rommet regner med samme byggefysikk som PRØV; før falt en godkjent trapp sammen i rommet (enklere fysikk uten stive ledd)
  const settleKey = (site, def) => `${site.id}|${getStrength()}|${JSON.stringify(def)}`;
  function settlePrep(site, B) {
    settle = null; const so = getSettle(); if (!so.on || !getWorld() || !LEVEL.boxes || !site) return;
    try { const def = settleDef(B), mk = () => createSettler(def, settleOpts(site, B)); settle = { key: settleKey(site, def), s: R346.on ? null : mk(), mk, t0: tNow }; } catch { settle = null; }   // R346: settleren lages først når den trengs (ikke i bildet der PRØV starter)
  }
  const settleTick = () => {
    if (!settle || (settle.s && settle.s.done)) return;
    const pc = settlePace({ on: R346.on, t: sim ? sim.t : 0, made: !!settle.s, k: getSettle().k });   // R346: starter etter 0,75 s, ett steg per bilde
    if (pc.make) { try { settle.s = settle.mk(); } catch { settle = null; } return; }
    if (pc.steps && settle.s && settle.s.step(pc.steps) && R346.on && sim) logEv('bygg', r346Line(active?.id, `bygget i verden forberedt mens tiny går (${settle.s.steps} fysikksteg fra ${R346.settleAt} s, ferdig ved ${sim.t.toFixed(2)} s)`));
  };
  // R346: varm opp fysikkoden mens byggeskjermen står i ro (én gang per økt), så første PRØV ikke kjører kald kode i første bilde
  const jw = { idle: 0, s: null, done: false }; let simSkip = 0;
  function jitWarmTick(dt) {
    if (jw.done || !active || sim) { jw.idle = 0; return; }
    jw.idle += dt; const B = getB(active), pc = jitWarmPace({ on: R346.on, idle: jw.idle, made: !!jw.s, steps: jw.s ? jw.s.steps : 0, parts: B?.placed?.length || 0 });
    try {
      if (pc.make) { jw.s = createSettler(settleDef(B), { strength: getStrength() }); return; }
      if (pc.steps && jw.s) jw.s.step(pc.steps);
      if (pc.done && jw.s) { jw.done = true; logEv('bygg', r346Line(active.id, `fysikken varmet opp i byggeskjermen (${jw.s.steps} steg, kastes)`)); jw.s = null; }
    } catch { jw.done = true; jw.s = null; }
  }
  function settleFor(site, B) {
    const def = settleDef(B), key = settleKey(site, def), pre = settle && settle.key === key ? settle : null; settle = null;
    if (pre && !pre.s) { try { pre.s = pre.mk(); } catch { return settledPlaced(def, settleOpts(site, B)); } }   // R346: ikke laget ennå (svært rask seier)
    if (pre) { const left = pre.s.n - pre.s.steps; if (left > 0) logEv('ytelse', `R334 bygget i verden: ${left} av ${pre.s.n} fysikksteg igjen da broen holdt (regnes nå)`); return pre.s.result(); }
    return settledPlaced(def, settleOpts(site, B));
  }
  function commitWorld(site, why) {          // R26: flytt bygget ut i verdenen som solid
    if (!getWorld() || !LEVEL.boxes) return 0; const B = getB(site); liveRestore(site);
    const wp = settleFor(site, B); worldPlaced.set(site.id, wp);
    const pass = passAny(B); worldRoles.set(site.id, new Map(B.placed.map((p) => [p.id, ROLEOPT.pass ? roleOfId(B, p.id) : ROLE_FLOOR])));   // R157: bare gulv blir faste flater; bjelker og tau tegnes uten kollisjon   // delene der de ender opp (klosser har falt på plass)
    const dbl = isGrid(B) && getDouble() && hasDouble(B); let n;
    if (dbl) { const sp = spacingOf(B.rg.dbl), road = ROLEOPT.pass ? floorRodIds(B) : (roadRodIds(B) || new Set()); worldDbl.set(site.id, { sp, road, lines: braceLines(site, B) }); clearBuilt(LEVEL, site.id); const bx = buildSolids25(site, wp, road, sp); for (const b of bx) LEVEL.boxes.push(b); n = bx.length; logEv('bygg', `dobbel bro står i verdenen: ${site.id}, to plan ${sp} fra hverandre, ${worldDbl.get(site.id).lines.length} tverrstag, ${n} flater`); }
    else { worldDbl.delete(site.id); const sp = splitPass(pass, (id) => worldRoles.get(site.id).get(id)); n = applyBuilt(LEVEL, site, wp, sp); if (sp.beams) logEv('bygg', `R326 bjelker faste i verden: ${site.id}, ${sp.beams.size} bjelker/skråstag i stripa bak veibanen`); }   // R119/R157: gulvet er fast i hele dybden; R326: bjelker er faste i stripa der de tegnes, tau stopper ingenting (begge byggere)
    { const sm = buildSeams(LEVEL, site); LEVEL.boxes.push(...sm); if (sm.length) logEv('bygg', `skjøt til kanten: ${site.id}, ${sm.map((b) => (b.max[0] - b.min[0]).toFixed(1)).join(', ')}`); }   // R455
    capMemo.delete(site.id); liveSt.delete(site.id); committed.set(site.id, sigOf(B)); if (liftOut(LEVEL, player, site.id)) logEv('bygg', 'figuren løftet ut av bygget'); showWorld(site);
    logEv('bygg', `bygget står i verdenen (${why}): ${site.id}, ${B.placed.length} deler, ${n} flater, roller ${roleLine(roleStats(B))}`); return n;
  }
  function uncommitWorld(site, why) { if (bnc && bnc.site === site) bnc = null; if (!committed.has(site.id)) return; liveRestore(site); clearBuilt(LEVEL, site.id); hideWorld(site.id); committed.delete(site.id); worldPlaced.delete(site.id); worldDbl.delete(site.id); worldRoles.delete(site.id); logEv('bygg', `bygget fjernet fra verden (${why}): ${site.id}`); }
  const ptrs = new Map(); let gest = null;
  // R109: pointer capture settes bare på lerretet og frigis alltid (slipp, avbrudd, mistet capture, blur); drag/gest/ptrs nullstilles ved avbrutt berøring
  const capIds = new Set(), wc = createWriteCounter(), wcache = new WeakMap();
  function capture(e) { try { cv.setPointerCapture(e.pointerId); capIds.add(e.pointerId); } catch { /* ok */ } }
  function uncap(pid) { try { for (const id of (pid == null ? [...capIds] : [pid])) { capIds.delete(id); if (cv.hasPointerCapture?.(id)) cv.releasePointerCapture(id); } } catch { /* ok */ } }
  const wr = (el, key, val, apply) => writeOnce(wcache.get(el) || wcache.set(el, new Map()).get(el), key, val, apply, wc);   // skriv til DOM bare når verdien er endret
  const setDis = (b, v) => { v = !!v; wr(b, 'dis', v, (x) => { b.disabled = x; }); };
  const setHint = (t) => wr(hintEl, 'txt', t, (x) => { hintEl.textContent = x; });
  let hintBox = { sig: '', bottom: 0 };
  const hintBottom = () => { const t = hintEl.textContent; if (!t) return 0; const sig = `${t}|${innerWidth}|${innerHeight}`; if (hintBox.sig !== sig) { const r = hintEl.getBoundingClientRect(), o = root.getBoundingClientRect(); hintBox = { sig, bottom: r.height ? r.bottom - o.top : 0 }; } return hintBox.bottom; };
  let budgetBox = null, flagLogged = false;
  function touchReset(ev, e) {
    if (!active) return; const st = { drag, gest, ptrs: ptrs.size, capture: capIds.size > 0 }, r = touchEvent(ev, st, e ? e.pointerId : null);
    if (r.release) uncap(ev === 'up' || ev === 'cancel' ? e?.pointerId : null);
    if (r.reset) { drag = null; gest = null; ptrs.clear(); grid.cancel(); bux.cancel(); uncap(null); trayRender(); }
    if (r.log) logEv('bygg', r.log);
  }

  // ---- verden: deler som ligger og lyser, og byggestedet som en gylden ramme ----
  const partMeshes = parts.map((q) => {
    const t = partType(q.type), g = new THREE.Group();
    const m = nextPart?.(q.type, [t.w * 0.6, Math.max(0.35, t.h * 0.9), 0.9]) || new THREE.Mesh(new THREE.BoxGeometry(t.w * 0.6, Math.max(0.35, t.h * 0.9), 0.9), new THREE.MeshStandardMaterial({ color: t.color, roughness: 0.6, emissive: t.color, emissiveIntensity: 0.18 }));
    g.add(m); g.position.set(q.x, q.y, q.z); scene.add(g); return { q, g };
  });
  const SPAN_FRAME = !!SPAN.frame;
  const siteMeshes = sites.map((s) => {
    const g = new THREE.Group(), mat = new THREE.LineBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.85 });
    const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(s.w, s.h, 1.2)), mat); box.position.y = s.h / 2; if (SPAN_FRAME) g.add(box);   // R143: den gylne 1 px-rammen er av (løse, tynne streker i verdenen); FRA/TIL-markørene og spøkelsesbroen viser stedet
    g.position.set(s.x, s.y, s.z); scene.add(g); return { s, g, mat };
  });

  const spanLogged = new Set(); let spanV = null, marksOn = true; try { spanV = createSpanView({ scene, sites, getOn: () => getSpan().on && marksOn, isDone: (q) => solved.has(q.id) || gPass().has(q.id) }); } catch (e) { spanV = null; }   // R118: FRA/TIL-markører i verden (buildspan_view.js)

  let ghostWV = null; const ghostLogged = new Set(); try { ghostWV = createGhostWorldView({ scene, sites, getOn: () => getGhostW() }); } catch (e) { ghostWV = null; }   // R132: spøkelsesbro (buildghostw_view.js)

  // ---- DOM ----
  const ghostCardEl = document.createElement('div'); ghostCardEl.id = 'btnBuildCard'; document.body.appendChild(ghostCardEl);   // R132: oppdragskort ved BYGG-knappen
  const root = document.createElement('div'); root.id = 'bld';
  // R305: mens kameraet flyr inn eller ut kan ingenting på byggeskjermen trykkes ved et uhell (lytteren ligger først, i fangstfasen)
  let wtr = null, wtrWhy = '', wtrTimer = 0;
  for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'click', 'touchstart', 'touchend', 'dblclick', 'wheel']) root.addEventListener(ev, (e) => { if (wtr) { e.stopImmediatePropagation(); if (e.cancelable && ev !== 'pointermove') e.preventDefault(); } }, { capture: true, passive: false });
  root.innerHTML = `<canvas></canvas><div class="bt top"><button data-a="menu"></button><button data-a="back"></button><button data-a="undo"></button><button data-a="reset"></button><button data-a="try" class="go"></button></div>
  ${lab ? labMarkup() : ''}<div class="hint"></div>${liteMarkup()}${clearMarkup()}<div class="zoom"><button data-z="in" aria-label="+">+</button><button data-z="out" aria-label="−">−</button><button data-z="fit" aria-label="⤢">⤢</button></div><div class="loads"></div><div class="share"><button data-a="gguide" class="bguide"></button><button data-s="replay"></button><button data-s="copy"></button><button data-s="paste"></button><button data-s="best"></button></div><div class="modal"><div class="box"><div class="mt"></div><textarea spellcheck="false" autocapitalize="off" autocomplete="off"></textarea><div class="list"></div><div class="mb"><button data-m="use"></button><button data-m="close"></button></div></div></div><div class="tray"></div><div class="bt bot"><button data-a="rotl">↺</button><button data-a="rotr">↻</button><button data-a="snap"></button><button data-a="del"></button></div>${gridMarkup()}${cornersMarkup()}${guideMarkup()}${trhMarkup()}${swMarkup() + wheelMarkup()}${buxMarkup()}${loupeMarkup()}${bnMarkup()}${blkMarkup()}${d25Markup()}${roleMarkup()}${nofloorMarkup()}<div class="bver" style="position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 3px);font:600 13px system-ui,sans-serif;color:#fff;opacity:.5;pointer-events:none;z-index:2">v${VERSION}</div>`;   // R256: versjonen vises i byggeskjermen; R72: modusknapp og materialvalg (rutenett)
  if (lab) root.classList.add('lab');
  document.body.appendChild(root); const sayV = createSay({ root });
  const ctk = createCamTake(), camTakeOn = () => { try { return getCamTake() !== false; } catch { return true; } };   // R338: overtakelsen gjelder hele prøven (også sekkrundene), ny PRØV = filmen igjen
  function onCamTake(kind, which) {   // R338: logg («filmkamera tatt over») og en kort hjelpetekst første gang (nevner fingrene)
    ctk.take(kind); logEv('bygg', takeLine(active?.id, kind, which)); buzz?.(6);
    if (tipOnce(store)) toast(T('camtake.tip'));
  }
  const c3v = createCine3dView({ THREE, scene, logEv, root, canTake: camTakeOn, onTake: (kind) => onCamTake(kind, '3d'), texOn: () => getBuildTex?.() !== false, texLow: !!getTexLow?.() });   // R327: 3D-filmkamera (broen i 3D, kameraet, overtakelse)
  // R346: broen i verden (tekstur + hjørnefarger + skygge) får sitt eget shaderprogram. Før ble det kompilert første gang broen ble synlig, rett etter
  // 3D-filmen i PRØV (et hakk på iPhone). En skjult bit med samme materiale ligger i scenen fra start, så forvarmingen i main.js (som viser skjulte ting) kompilerer det.
  if (R346.on && sites && sites.length && getBuildTex?.() !== false) { try { const tx = worldTex(), wm = new THREE.Mesh(tx.geometry('plank_s', 0.01, 0.01, 0.01, 'r346'), tx.material('plank_s', '#c98a45')); wm.castShadow = true; wm.receiveShadow = true; lift?.(wm); wm.visible = false; wm.frustumCulled = false; wm.name = 'r346-forvarm'; wm.position.set(0, -9999, 0); scene.add(wm); logEv('bygg', r346Line(sites[0]?.id, 'broen i verden forvarmes skjult (1 materiale)')); } catch { /* bare forvarming */ } }
  const cv = root.querySelector('canvas'), g2Real = cv.getContext('2d'), tray = root.querySelector('.tray'), loadsEl = root.querySelector('.loads'), hintEl = root.querySelector('.hint'), modal = root.querySelector('.modal'), mTitle = modal.querySelector('.mt'), mText = modal.querySelector('textarea'), mList = modal.querySelector('.list'), sBtn = (k) => root.querySelector(`[data-s="${k}"]`);
  const btn = (a) => root.querySelector(`[data-a="${a}"]`);
  const spanRow = document.createElement('div'); spanRow.id = 'btnBuildSpan'; document.body.appendChild(spanRow);   // R118: «FRA ◀ … ▶ TIL» og gap under BYGG-knappen
  const enterBtn = document.createElement('button'); enterBtn.id = 'btnBuild'; document.body.appendChild(enterBtn);
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  const gguide = createGridGuide({ root, T, store: gstore, logEv, getOn: () => getGridGuide() && !bux.wanted(), getHint: () => getGridHint(), onClose: () => grid.sync() });   // R75 (R92: den forenklede skjermen har egen hånd-animasjon)
  const grid = createGridUI({   // R72: rutenett-bygging (grid_view.js, grid_logic.js)
    rodAgain: (id) => rodAgain(id), getDouble: () => getDouble(), getTilt: () => tilt25(), getWorld: () => inWorld(), getReal: () => realNow(), getObj: () => objNow(), getStyle: () => getBuildStyle(), root, T, toast, logEv, buzz, audio, onChange, store: gstore, guide: gguide, getGuideOn: () => getGridGuide(), getB: () => (active ? getB(active) : null), site: () => active, view: () => view, toWorld: (x, y) => toWorld(view, W, H, x, y), loc: (e) => loc(e), now: () => tNow, botY: () => H - BOTPX(), isSim: () => !!sim, trayRender: () => trayRender(),
    getOn: () => getGrid() && (!playHere() || getPlayGrid()), getHint: () => getGridHint(), getMaxLen: () => getGridMax(), getCable: () => getCable(), getPrune: () => getPrune(), getDeck: () => getGridDeck() && !verk && !stageHere() && !playHere(), stageOn: () => stageHere() || playHere(), locked: () => stageLockedFor(active) || playLockedFor(active), lockText: () => (stageLockedFor(active) ? stageLockText(sites, active.id, T) : T('gplay.locked')),
    startPan: (e, x, y) => { sel = null; gest = { kind: 'pan', x, y, cu: view.cu, cv: view.cv, t: e.timeStamp || performance.now(), tn: performance.now(), moved: false }; capture(e); },
  });
  const loupe = createLoupe({ root, cv, T, logEv, getOn: () => getLoupe(), getZoom: () => getLoupeZoom(), getSizePct: () => getLoupeSize?.(), dpr });   // R106
  const buxCtx = { rodAgain: (id) => rodAgain(id),   // R92: forenklet byggeskjerm (buildux_view.js, buildux_logic.js): bruker rutenett-koden over, men egne knapper og direkte bygging
    toggleCost: () => toggleCost(), root, T, toast, logEv, buzz, audio, grid, levelId, store: st0, onChange, getCable: () => getCable(), getOn: () => getBuildUx(), getDblBtn: () => getDblBtn(), getGuide: () => gspec(), height: () => H, getMirror: () => getMirror(), getHelp: () => getBuxHelp(), getCrumbs: () => getCrumbs(), budgetNow: () => { const g = stageNow(); return g ? g.budget : undefined; }, getHint: () => getGridHint(), squareTip: () => !!active && squareTipNow(getB(active)), getGuideOn: () => getGridGuide(), howOn: () => howSteps(getHow()), getDbl: () => getDbl(), getDouble: () => getDouble(), openDouble: () => d25.open(), hasDouble: () => !!active && hasDouble(getB(active)),
    site: () => active, getReal: () => realNow(), getObj: () => objNow(), getB: () => (active ? getB(active) : null), view: () => view, toWorld: (x, y) => toWorld(view, W, H, x, y), loc: (e) => loc(e), isSim: () => !!sim, width: () => W, topY: () => TOPPX(), trayRender: () => trayRender(),
    startPan: (e, x, y) => { sel = null; gest = { kind: 'pan', x, y, cu: view.cu, cv: view.cv, t: e.timeStamp || performance.now(), tn: performance.now(), moved: false }; capture(e); },
    fit: () => zoomAct.fit(), speed: (k) => { if (active && sim && grid.on() && !simDone) gSpeed = grid.setSpeed(k); },
    undo: () => { if (active && gUndo(getB(active))) { audio?.bpop?.(); grid.clearSel(); trayRender(); onChange?.(); } },
    act: { back: () => act.back(), undo: () => act.undo(), try: () => act.try(), menu: () => act.menu(), reset: () => act.reset(), settings: () => act.settings(), tpl: () => tpl.toggle(true) },   // R282: MALER fra ⋯ når noe er bygget
    info: () => { const b = getB(active), r = sfor(active, b), g = stageNow(), best = getBuildStars(st0, levelId)[active.id], li = lab ? labInfo() : null; return { sim: !!sim, done: !!sim && simDone, cost: r.cost, stars: r.stars, on: gridStats(b).rods > 0, best: best ? best.stars : 0, name: lab ? labNm(active) : (active.label || active.id), nOf: li && !verk ? { n: li.n, of: li.of } : null, tag: curName().short, lab: !!lab, stageBudget: g ? g.budget : null, free: !!verk || costOff(), noBudget: costOff() || !!verk && !(g && verk.ch.cost), costOff: costOff(), canFree: !verk && canCostOff(), maxRods: g && g.maxRods ? g.maxRods : 0, beat: chNow() ? chNow().cost : 0, rods: (gridStats(b) || {}).rods || 0 }; },
  };
  const d25 = createDoubleView({ root, T, logEv, toast, buzz, getB: () => (active ? getB(active) : null), site: () => active, isSim: () => !!sim, onChange: () => { onChange?.(); labels(); } });   // R123
  const inWorld = () => !!active && !!getInWorld();   // R303: byggeskjermen er gjennomsiktig oppå den ekte 3D-verdenen (ingen diorama, ingen 2,5D)
  let g2 = g2Real, g2Blank = null, blankN = 0, c3T0 = 0;   // R354: mens 3D-filmen dekker byggeskjermen, tegnes den ikke (g2 er da et tomt tegneobjekt)
  let wcam = null, wcamKey = '', worldLogged = '', heroFig = null;   // R304: figuren slik den tegnes, til 3D-tiny i main.js
  // R305: overgangen. Inn: kameraet flyr, så toner knappene inn. Ut: knappene toner ut, kameraet flyr tilbake, så lukkes byggeskjermen.
  const nowS = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
  const transOn = () => { try { return !!getWorldTrans()?.on; } catch { return false; } };
  const transDur = () => { try { return +getWorldTrans()?.dur || WTRANS.dur; } catch { return WTRANS.dur; } };
  function wtrStart(dir, why = '') {
    wtr = transBegin(dir, nowS(), transDur()); wtrWhy = why; root.classList.add('wtrans'); logEv('bygg', transLog(wtr, dir === 'out' ? why : (active?.id || '')));
    clearTimeout(wtrTimer); const t = wtr; wtrTimer = setTimeout(() => { if (wtr === t) wtrEnd('tidsfrist'); }, ((t.delay + t.dur) * WTRANS.slack + 1.2) * 1000);   // kan ikke henge: ferdig senest her, selv om ingen ramme tegnes
  }
  function wtrEnd(why = '') {
    if (!wtr) return; const t = wtr, r = wtrWhy; wtr = null; wtrWhy = ''; clearTimeout(wtrTimer);
    if (why) logEv('bygg', `R305 overgang ${t.dir === 'out' ? 'ut' : 'inn'} hoppet til slutten (${why})`);
    if (t.dir === 'in') { root.classList.remove('wtrans'); logEv('bygg', 'R305 overgang inn ferdig: knappene toner inn'); } else { logEv('bygg', 'R305 overgang ut ferdig'); close(r || 'tilbake', true); }
  }
  function wtrTick() { if (!wtr) return; if (!active) { wtr = null; clearTimeout(wtrTimer); root.classList.remove('wtrans'); return; } const a = transAt(wtr, nowS()); if (a.done) wtrEnd(a.why); }
  const wtrNow = () => { if (!wtr) return null; const a = transAt(wtr, nowS()); return { dir: wtr.dir, cam: a.cam, raw: a.raw }; };
  const worldCamNow = () => { if (!inWorld() || !view) return null; const f = getFov(), k = viewKey(active, view, W, H, f); if (k !== wcamKey) { wcamKey = k; wcam = worldCam(active, view, W, H, f); } return wcam; };   // settes på nytt bare når visningen (dra, klyp, tilpass, sted) eller skjermen endres
  const realNow = () => !!active && !inWorld() && realOn({ on: getReal(), site: active });   // R251: dioramaet og gjenstandsnavnene gjelder Byggeskole-stedene i REAL.keys (alle seksten, R296)
  const storyNow = () => !!active && storyOn({ on: getStory(), site: active });   // R254: oppdraget gjelder steder med historie i dataene (alle seksten Byggeskole-steder, R296)
  // R454: roboten bestiller når stedet åpnes og svarer etter PRØV. Egne opplegg (Verkstedet, materialstedene) og kjøring av opptak/klipp/ekstra sekk har ikke kunden.
  const kundeV = createKundeView({ root }), kunde = { id: '', left: 0, at: 0, reply: '' };
  const kundeNow = () => storyNow() && !verk && !mcourse;
  const kundeOpen = (id) => { kunde.id = id; kunde.left = KUNDE.orderMs; kunde.at = performance.now(); kunde.reply = ''; };
  const kundeTalks = () => kundeNow() && !!kunde.reply && !!sim && simDone && !replaying && !sack.lv && !sack.done;
  // R456: avisen når broen holdt (ikke når en tyngre sekk nettopp røk: da står det hva som røk, som før). Overskriften velges én gang per tur.
  const avis = createAvis({ root, T, logEv, buzz }), news = { run: null, key: '', last: '' };
  const newsOn = () => !!active && !!sim && simDone && !replaying && !clip && sim.state.state === 'won' && !sack.done?.broke;
  function newsNow() {
    if (!newsOn()) return null;
    if (news.run !== sim) { news.run = sim; news.key = news.last = pickHeadline(headlines({ more: !!loadMore, over: winOver, lack: !!winMat, lv: sack.done ? sack.done.best : verk ? verk.lv : 0, close: !!famSum?.close, type: verk?.type, pause: !!verk?.paused, stars: verk ? 0 : winRes?.stars || 0, how: getB(active).rg?.rods?.some((r) => r.mat === 'spring') ? 'spring' : winReply(getB(active)) }), news.last); }
    return { run: sim, title: T(news.key) };
  }
  // bildet: null, eller kameraet avisen vil ha for ett ekstra bilde før spillets eget tegnes (main.js). Bare når broen står i 3D-verdenen (filmkameraet), ellers vises avisen uten bilde.
  const shot = { run: null, best: -1 };
  function newsShot(aspect) {
    if (!active || !sim || simDone || replaying || clip || !inWorld() || !c3v.on || sim.state.state !== 'run') return null; if (shot.run !== sim) { shot.run = sim; shot.best = -1; }
    const [a, b] = mainAnchors(active), k = (sim.figure.x - a.u) / ((b.u - a.u) || 1); if (!wantShot(k, 9, shot.best)) return null;
    const P = sim.pose(), f = P.figure, segs = []; for (const p of P.parts) if (!simPass.has(p.id)) continue; else if (p.pts) for (let i = 1; i < p.pts.length; i++) segs.push([p.pts[i - 1].u, p.pts[i - 1].v, p.pts[i].u, p.pts[i].v]);
    const free = clearance(f.u, f.v - (f.r || 0) + SHOT.body, segs); if (!wantShot(k, free, shot.best)) return null;
    const c = shotCam({ a: a.u, b: b.u, x: f.u, v: Math.max(a.v, b.v), aspect }), X = (active.x || 0) + c.x, Y = (active.y || 0) + c.y, Z = active.z || 0; shot.best = free;
    return { fov: SHOT.fov, pos: [X, Y + c.d * SHOT.up, Z + wzCam() * c.d], look: [X, Y, Z], take: (src) => avis.shoot(sim, src) };
  }
  const newsInfo = () => [winMat || winOver ? simText0() : loadMore ? simText0() : wonText(), sackShort(), famText(), peakLine()].filter(Boolean).join('\n\n');
  function kundeDone() {
    if (!kundeNow() || sack.lv || replaying) return; const B = getB(active), won = sim.state.state === 'won';
    kunde.reply = won ? winReply(B, { more: !!loadMore, over: winOver }) : loseReply(B, { breaks: simBreaks, loose: !simBreaks.length && !!looseEnd(B)?.whole, mats: active.grid?.mats || null }); logEv('oppdrag', `R454 roboten svarer ${active.id}: ${kunde.reply}`);
  }
  function kundeFrame(sx) {
    const talks = kundeTalks(), order = !talks && !sim && kundeNow() && kunde.id === active.id && kunde.left > 0 && !lite.open;
    if (order) { const t = performance.now(); kunde.left = orderStep(kunde.left, t - kunde.at, !!document.getElementById?.('splash')?.isConnected); kunde.at = t; }
    const w = talks || order ? storySpots(active).wait : null; kundeV.show(talks ? T(kunde.reply) : order ? T(orderKey(active)) : '', w ? sx(w.u, w.v).x : null);
  }
  const storyV = createStoryView(), storyLog = { id: '', won: null };
  const objNow = () => objOn({ on: getObj(), real: realNow() });   // R253: stavene som gjenstander (bare der dioramaet er på)
  const realV = createRealView(), realLast = { on: null };
  const bux = createBuildUx(buxCtx);
  const pki = createPeakInfo({ root, T, logEv, buzz });   // R230
  // R247: familiemodus. famRun samler varsler og «holdt på nådetid» i prøven, famSum er oppsummeringen når prøven er ferdig; merket nederst sier hvilken fysikk som gjelder på stedet
  const famBadge = createFamBadge({ root, T, logEv }); let famRun = null, famSum = null, famMode = 'ingenior', famWarnLogged = 0;
  const famText = () => { const k = sim && simDone && !replaying ? famResultKey(famSum, sim.state.state === 'won') : ''; return k ? T(k) : ''; };
  const famInfo = () => (sim && simDone && !replaying ? famInfoLines(famMode, famSum).map((l) => T(l.key, l.vars)).join('\n') : '');
  const liteCount = () => { const B = active ? getB(active) : null; return !B ? 0 : isGrid(B) ? (B.rg ? B.rg.rods.filter((r) => !r.deck).length : 0) : B.placed.length; };
  const lite = createLite({ root, T, logEv, buzz, count: liteCount, texts: () => ({ task: isCalmText() && lab && active ? labLine().replace(/([.!?] )(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase()) : '', step: root.querySelector('.bhstep')?.textContent || '', hint: [hintEl.textContent || '', lhStepsText(), calmExtra()].filter(Boolean).join(' '), peak: '' }),
    progress: () => { const B = active ? getB(active) : null; return `${active?.id}|${liteCount()}|${B?.history?.length || 0}`; }, askOn: () => getGridHint(), more: () => (verk ? verk.typesInfo() : ''), onToggle: (open) => { if (open && mcourse) { lite.press(); mcourse.toggle(true); return; } if (open && isCalmText()) bux.replayHand(); } });
  const calmExtra = () => (!isCalmText() ? '' : [!liteCount() && grid.on() ? T('grid.roadGhost') + '.' : '', liteCount() && walkOn() ? T('walk.hold') : '', innerHeight > innerWidth ? T('buxl.banner') + '.' : ''].filter(Boolean).join('\n'));   // R419: det som før sto på skjermen   // R236: (i)-knappen for all hjelp
  const clr = createClear({ root, T, logEv, buzz, getOn: () => !!getClear() && !!active && bux.on(), hasBuilt: () => !!active && hasBuilt(getB(active)), isSim: () => !!sim, onClear: () => act.clearAll() });   // R239: SLETT ALT (søppelbøtte i hjørnet)
  const vpg = createViewportGuard({ root, getAdj: () => getTapAdj(), logEv, isActive: () => !!active });   // R231
  bot = createBot({ root, buxOn: () => bux.on() });
  cnr = createCorners({ root, T, logEv, buzz, getSetting: () => getCorners(), buxOn: () => bux.on(), gridOn: () => grid.on(), getDots: () => grid.dots, setDots: (v) => grid.setDots(v), getSnap: () => getSnap(), toggleSnap: () => act.snap(), isSim: () => !!sim, isLand: () => innerWidth > innerHeight, lang: () => T('cnr.gridOn') });   // R221
  const trh = createTrussHelp({   // R122: TREKANT / DIAGONAL / ? (grid_truss_view.js, grid_truss_help.js): delt kode for broene, Byggeskolen og den gamle rutenett-skjermen
    root, T, toast, logEv, buzz, audio, grid, store: st0, onChange, getB: () => (active ? getB(active) : null), site: () => active, view: () => view, isSim: () => !!sim, width: () => W, topY: () => TOPPX(), botY: () => H - BOTPX(), trayRender: () => trayRender(),
    toWorld: (x, y) => toWorld(view, W, H, x, y), insets: () => (bux.on() ? bux.insets() : { l: 0, r: 0 }), getCfg: () => { const need = !!(lsite()?.need === 'truss' && LEVEL.required?.site === lsite()?.id); return { on: trussOn({ ...getTruss2(), need }), need }; },
    getBudget: () => { const g = active ? stageNow() : null; if (!g) return null; const b = getB(active), r = starsFor(active, b.placed, b.links, xtra(b, false)); return budgetOf({ site: active, cost: r.cost, stageBudget: g.budget }); },   // bare et oppdragsbudsjett (Byggeskolen) er en grense; i Hyllebroen er «budsjettet» tersklen for to stjerner og hjelpen blir ikke stoppet av den
  });
  const swp = createSwapUI({   // R128: BYTT TIL STÅL (grid_swap_view.js, grid_swap.js): delt kode for broene, Byggeskolen og den gamle rutenett-skjermen
    root, T, toast, logEv, buzz, audio, grid, onChange, getB: () => (active ? getB(active) : null), site: () => active, view: () => view, isSim: () => !!sim, hideHint: () => lhOpen && lhAvail(), width: () => W, topY: () => TOPPX(), botY: () => H - BOTPX(), trayRender: () => trayRender(),
    getCfg: () => ({ on: !!getSwapSteel() }),
    getBudget: () => { const g = active ? stageNow() : null; if (!g) return null; const b = getB(active), r = starsFor(active, b.placed, b.links, xtra(b, false)); return budgetOf({ site: active, cost: r.cost, stageBudget: g.budget }); },   // samme regel som TREKANT: bare et oppdragsbudsjett (Byggeskolen) er en grense
  });
  const brm = createBraceMark({ T, toast, logEv, getB: () => (active ? getB(active) : null), site: () => active, isSim: () => !!sim, getCfg: () => ({ on: !!getBrace() }) });   // R238: lite symbol ved løs støtte (delt kode, R101)
  const how = createHow({   // R202: eksempel første gang og steg-linje (buildhow_view.js, buildhow_logic.js): delt av begge byggeskjermene (R101)
    root, T, logEv, store, getMode: () => getHow(), getB: () => (active ? getB(active) : null), siteId: () => active?.id || '', isSim: () => !!sim,
    screen: () => (!active ? null : bux.on() ? 'grid' : null), isDragging: () => bux.dragging,
    allowed: (k) => k === 'rod' || !isExtra(k) || getSpring(),
  });
  const myb = createMyBridges({   // R370: MINE BROER (mybridges_view.js, mybridges_logic.js): delt av Byggeskolen og alle brett
    root, T, toast, logEv, buzz, store: st0, levelId, getOn: () => getMyBridges(), getSite: () => active, getB: () => (active ? getB(active) : null), lang: () => T('build.back'), maxLen: (b) => gMaxLen(b),
    screenOn: () => !!active && bux.on(), isSim: () => !!sim,
    afterApply: () => { grid.reset(); sel = null; selLink = null; syncSnap(getB(active)); audio?.bpop?.(); trayRender(); labels(); onChange?.(); },
  });
  const tpl = createTemplates({   // R201: MALER (buildtpl_view.js, buildtpl_logic.js): delt av begge byggeskjermene, så Brobygger og Byggeskolen får den likt
    root, T, toast, logEv, buzz, getLevel: () => getHelpLevel(), getOn: () => getTpl(), getB: () => (active ? getB(active) : null), siteId: () => active?.id || '', lang: () => T('build.back'),
    screenOn: () => !!active && bux.on(), isSim: () => !!sim,
    kindOpen: (k) => !isExtra(k) || getSpring(),
    costOf: (b) => { const r = sfor(active, b), th = starThresholds(active); return { cost: r.cost, over: th.two.cost > 0 && r.cost > th.two.cost }; },
    afterApply: () => { sel = null; selLink = null; grid.clearSel(); audio?.bpop?.(); trayRender(); labels(); onChange?.(); },
  });
  // R409: «Klarer du bedre?»: resultatet som deles, og linja når spilleren kom hit fra en slik lenke
  const chMine = () => (winRes ? { cost: winRes.cost, sack: sack.done ? sack.done.best : 0, rods: (gridStats(getB(active)) || {}).rods || 0 } : null);
  const chNow = () => { const c = getChallenge(); return c && active && c.site === active.id ? c : null; };
  function chLine() { const c = chNow(), me = chMine(), j = chJudge(c, me); return j ? T('ch.' + j, { a: me.cost, b: c.cost, pack: c.sack ? sackName(c.sack) : '' }) : ''; }
  function chShare() { const me = chMine(); if (!me) return false; const name = lab ? labNm(active) : (active.label || active.id); logEv('bygg', `Klarer du bedre? delt fra ${active.id}: kostnad ${me.cost}, sekk ${me.sack}`); onChShare({ site: active.id, lab: !!lab, ...me, text: T(me.sack ? 'ch.textPack' : 'ch.text', { name, cost: me.cost, pack: me.sack ? sackName(me.sack) : '' }) }); return true; }
  // R107: resultatkort og NESTE STED (buildnext_view.js, buildnext_logic.js): felles for begge skall (broer/Byggeskolen og klassiske steder)
  if (verkOn && lab) verk = createVerk({ root, T, toast, logEv, buzz, store: st0, sites: labSites, getSite: () => active, getB: () => getB(active), goTo: (s) => siteGoTo(s), costOf: (b) => sfor(active, b), isSim: () => !!sim, stopSim: () => stopSim('verksted'),
    afterApply: () => { grid.reset(); sel = null; selLink = null; syncSnap(getB(active)); audio?.bpop?.(); trayRender(); labels(); onChange?.(); }, changed: () => { stageNow(); trayRender(); labels(); grid.sync(); onChange?.(); } });
  if (matOn && lab) mcourse = createMatCourse({ root, T, logEv, store: st0, sites: labSites, getSite: () => active, goTo: (s) => siteGoTo(s), passed: () => gPass(), isSim: () => !!sim, stopSim: () => stopSim('materialkort') });   // R444
  const verkBreaks = () => chBreaks(verk.ch, { rods: getB(active).rg?.rods || [], cost: winRes ? winRes.cost : 0 });
  const verkTitle = () => { if (verk.task) return verk.wonText(); const b = verkBreaks(); return b.length ? T('verk.heldBut', { why: b.map((k) => T('verk.why.' + k)).join(', ') }) : !chActive(verk.ch) && verk.typeText() ? verk.typeText() : T(chActive(verk.ch) ? 'verk.won' : 'verk.held', { name: verk.sackName(verk.lv) }); };
  const bnList = () => (lab ? labSites : sites), bnName = (s) => (lab ? labNm(s) : (s.label || s.id));
  const loseKeyNow = () => loseKeyFor(getB(active), active) || (storyNow() ? storyKeys(active.lab.story).lose : ''), kundeLose = () => { const k = loseKeyNow(); return k ? T(k) : ''; };
  function bnState() {
    if (!active || !getBuildNext()) return null;
    const skin = bux.on() ? 'on' : null; if (!skin) return null;
    const series = seriesOf(bnList(), active.id), nx = series && series.next, nextLocked = !!nx && stageLockedFor(nx), tn = topNext({ series, nextLocked });
    const phase = phaseOf({ sim: !!sim, done: !!sim && simDone, replaying });
    const r = phase === 'resultat' ? { clip: clipOk(), won: sim.state.state === 'won', loseKey: sim.state.state !== 'won' && !kundeTalks() /* R454: roboten sier det, forklaringen står bak ⓘ */ ? loseKeyNow() : '',   /* R290: ellers oppdragets forklaring ved tap */ solved: winSolved, over: winOver, loadMore: !!loadMore, nextLoadName: loadMore ? T('build.load.' + loadMore) : '', loadDone: loadCnt.done, loadTotal: loadCnt.total, stars: winRes ? winRes.stars : 0, nextStar: winRes ? winRes.next : null, round2: winSolved ? winR2 : null, bonus: winSolved && !avis.told ? sackBonus(sack.done) : null, heavier: winSolved && sackOffer() ? sackName(sack.offer) : '', share: winSolved && !costOff() && !!onChShare && getChShare(), duel: winSolved ? chLine() : '', sackMsg: winSolved && sack.done ? (sack.done.broke ? sackFell() : sackLine()) : '', noStars: costOff(), canFree: !verk && !costOff() && canCostOff(), missing: winSolved && !costOff() && getMissing() ? siteMissing({ stars: winRes ? winRes.stars : 0, next: winRes ? winRes.next : null, chips: winR2 && winR2.ev ? r2Chips(winR2.ev, (winR2.rec && winR2.rec.got) || []) : [] }) : null } : {};
    const prev = series && series.idx > 0 ? bnList()[series.idx - 1] : null;
    if (verk) return { skin, series: null, nextLocked: false, topState: 'verk', nextName: T('verk.top'), curName: bnName(active), prevName: '', phase, ...r, ...(winMat && r.won ? { over: true, note: matText() } : {}), stars: 0, nextStar: null, free: true, task: !!verk.task, title: r.won && !winMat ? verkTitle() : '' };
    if (winMat && r.won) { r.note = matText(); r.over = true; }
    return { skin, series, nextLocked, topState: tn ? tn.state : null, nextName: nx ? bnName(nx) : '', curName: bnName(active), prevName: prev ? bnName(prev) : '', phase, ...r, allDone: !!lab && stagesOf(sites).every((q) => gPass().has(q.id)) };
  }
  // R468: kostnader av eller på (⋯ på byggeskjermen, resultatkortet når broen holdt, men ble for dyr, og ⚙)
  function toggleCost(off = !costOff()) { if (verk || !canCostOff()) return; setCostOff(off); stageNow(); trayRender(); labels(); labUI(); toast(T(off ? 'bux.costOffMsg' : 'bux.costOnMsg')); }
  const bn = createBuildNext({ root, T, logEv, toast, state: bnState, goNext: (how) => { const s = bnState(), nx = s && s.series && s.series.next; return !!nx && !s.nextLocked && siteGoTo(nx); }, heavier: () => sackMore(), share: () => chShare(), clip: () => clipStart(), again: () => { if (sim) stopSim('resultatknapp'); }, free: () => { if (sim) stopSim('kostnader av'); toggleCost(true); }, verk: () => verk?.toggle(), save: () => { if (verk?.save()) stopSim('lagret'); }, back: () => { if (sim) stopSim('resultatknapp'); close('tilbake'); } });
  // R142: sikkerhetsnett på byggestedet: hint etter 3 feilforsøk, VIS MEG etter 5 (buildhelp_logic.js). Tellingen lagres per brett og sted. R313: alle steder på vanlige brett.
  const helpBook = createFailBook(store), helpLogged = new Set();
  // R313: hjelpen gjelder alle byggesteder på vanlige brett (helpFor); lyden for nødvendig bygg (R196) gjelder fortsatt bare det påkrevde stedet (reqSite)
  const reqSite = (s) => { const h = getHelp(); return !!(h && h.on && s && h.site === s.id); };
  const helpSite = (s) => { const h = getHelp(); return !!h && helpFor({ on: h.on, site: s, required: h.site, all: h.all !== false, lab: !!lab }); };
  const helpFails = (s) => (helpSite(s) ? helpBook.count(levelId, s.id) : 0);
  function helpState() {
    if (!active || sim || !helpSite(active)) return null;
    const n = helpFails(active), lv = helpLevel(n, true); if (!lv) return { level: 0 };
    const gOn = !!grid.on(), hint = T(hintKey(active, gOn)), can = lv >= 2 && !!showSpecOf(active, gOn), ready = can && refPartsReady(active, getB(active), gOn);   // R313: rutenett eller klassisk etter skjermen; klassisk VIS MEG først når delene er funnet
    return { level: lv, text: can && !ready ? `${hint} ${T('bh.parts')}` : hint, show: ready };
  }
  // R233: VIS LØSNING i Byggeskolen: etter et mislykket forsøk kan første løsning (lab.solutions[0]) vises som blek ghost over brettet; spillerens deler røres ikke
  const labFails = createLabFails(store); let lhOpen = false, lhHi = -1, lhPc = false;   // R243: lhHi = uthevet steg
  const lhAvail = () => !!active && hintAvailable({ on: getLabHint(), lab: !!lab, site: active, fails: mcourse || verk?.task ? 1 : labFails.count(active.id), sim: !!sim, grid: grid.on() });
  const lhView = createLabHint({ root, T, state: () => ({ avail: lhAvail(), open: lhOpen }), onToggle: () => { if (!lhAvail()) return; lhOpen = !lhOpen; lhHi = -1; lhPc = false; logEv('bygglab', lhOpen ? lhLog.shown(active.id, labFails.count(active.id)) : lhLog.hidden(active.id)); lhView.sync(); draw(); } });
  // R243: steg-linja (i fast sone, bygd av grid.solution) og uthevingen av ett steg; «Lite tekst» skjuler den lange teksten (den ligger da bak (i)), merkene på skissen blir
  const lhSteps = createLabSteps({ root, onPick: () => { const ss = solutionSteps(active); if (!ss.length) return; lhHi = lhHi >= ss.length - 1 ? -1 : nextStep(lhHi, ss.length); if (lhHi >= 0) logEv('bygg', stepLog(active.id, ss[lhHi])); draw(); } });
  // R248: LEGG TIL NESTE BIT: hvert trykk legger neste stav i løsningen på det ekte brettet (samme gAddNode/gAddRod som vanlig bygging); neste stav står blek med tall og navn
  const lhPcAble = () => !!active && lhOpen && lhAvail() && grid.on() && getLabPieces() && pieceAvailable(getB(active));
  const lhPcOn = () => lhPc && lhPcAble();
  const lhPcFail = { last: '' };   // R333: siste feil (bit:grunn:brett) så den ikke logges om og om igjen
  const lhPcView = createLabPieces({ root, T, state: () => ({ show: lhPcAble() && !pieceState(getB(active)).finished }), onAdd: () => {
    if (!lhPcAble()) return; const B = getB(active), st = pieceState(B), p = nextPiece(st); if (!p) return;
    const r = addPiece(B, p); if (!r.ok) { toast(T(failKey(r.why))); buzz?.(12); if (failOnce(lhPcFail, p, r.why, `${active.id}:${B.rg.rods.length}:${B.rg.nodes.length}`)) logEv('bygg', `vis løsning bit ${p.n} feilet: ${r.why} (${active.id}, ${B.rg.rods.filter((q) => !q.deck).length} staver)`); return; }   // R333: samme feil logges én gang
    lhPcFail.last = ''; lhPc = true; sel = null; selLink = null; grid.clearSel?.(); audio?.brod?.(p.mat); buzz?.(14); logEv('bygg', pieceLog(active.id, p, st.total) + ` kost ${pieceState(B).cost}` + (r.swapped ? `, byttet ${r.swapped}` : '') + (r.added > 1 ? `, ${r.added} ledd` : ''));
    resetRunState('bit'); labels(); trayRender(); draw(); lhPcView.sync(); onChange?.();
  } });
  const lhPcTexts = () => { const B = getB(active), st = pieceState(B), p = nextPiece(st); return [p ? pieceLabel(p, st.total, T) : doneLine(T), costLine(st, T)]; };
  // R289: VIS LØSNING-knappene flyttes dit de ikke dekker løsningen eller bygget (lhSpot): høyformat oppe under (i) eller nede til venstre; liggende nede (som før) eller oppe under tittelen.
  let lhSpotNow = '';
  function lhPlace(sx) {
    const show = !!active && !sim && (lhView.shown || lhPcView.el?.classList?.contains('on')), land = innerWidth > innerHeight;
    let k = '';
    if (show) {
      const pts = [], add = (a, b) => { for (let t = 0; t <= 1.001; t += 0.25) pts.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }); };
      const gg = grid.on() ? gridGhostOf(active) : null; if (gg) gg.rods.forEach((r) => add(sx(r.a.u, r.a.v), sx(r.b.u, r.b.v)));
      (grid.on() ? getB(active)?.rg?.nodes || [] : []).forEach((n) => pts.push(sx(n.u, n.v)));   // også ankrene (et feste nede i kløfta skal kunne trykkes)
      const t0 = root.querySelector?.('.bt.top')?.getBoundingClientRect?.().top || 8;
      if (land) { const x0 = (lhView.el?.getBoundingClientRect?.().left || 260) - 8, y0 = Math.max(t0 + 40, ...['.bxname', '.hint', '.lhsteps'].map((q) => { const e = root.querySelector?.(q), r = e?.getBoundingClientRect?.(); return r && r.height > 0 ? r.bottom : 0; })) + 6; root.style?.setProperty?.('--lhtop', Math.round(y0) + 'px'); k = lhSpot(pts, { top: { x0, y0, x1: x0 + 440, y1: y0 + 48 }, low: { x0, y0: H - 60, x1: x0 + 440, y1: H } }); }   // liggende: nede (som før) eller rett under navnet og hjelpelinja
      else { const top0 = t0 + 158, low1 = H - BOTPX() - 8; k = lhSpot(pts, { top: { x0: 0, y0: top0, x1: 300, y1: top0 + 104 }, low: { x0: 0, y0: low1 - 104, x1: 300, y1: low1 } }); }
    }
    setStyle(root, '--lhb', BOTPX() + 'px');
    if (k && land) k = k === 'top' ? 'top-l' : 'low-l';
    if (k !== lhSpotNow) { lhSpotNow = k; root.classList.toggle('lhlow', k === 'low'); root.classList.toggle('lhhigh', k === 'top-l'); if (k) logEv('bygg', `vis løsning: knappene ${k.startsWith('low') ? 'nede' : 'oppe'}${land ? ' (liggende)' : ''} (${active?.id})`); }
  }
  // R434: hjelpelinjen (hint og VIS MEG) flyttes ned når den ellers ville dekket et feste, en knute eller løsningen
  let bhSpotNow = 'top';
  function bhPlace(sx) {
    let k = 'top'; if (active && !sim && helpView.shown && innerHeight > innerWidth && grid.on()) {
      const r = helpView.el.getBoundingClientRect?.(); if (!r || !r.height) return; const c = cv.getBoundingClientRect?.() || { left: 0, top: 0 }, B = getB(active), sp = showSpecOf(active, true)?.spec, pts = [];
      (B.rg?.nodes || []).forEach((n) => pts.push({ ...sx(n.u, n.v), w: n.anchor ? 20 : 4 })); (active.grid?.anchors || []).forEach((n) => pts.push({ ...sx(n.u, n.v), w: 20 })); (sp?.nodes || []).forEach(([u, v]) => pts.push(sx(u, v)));
      if (bhSpotNow === 'top') bhTopY = r.top - c.top; k = helpSpot(pts, { x0: r.left - c.left, x1: r.right - c.left, topY: bhTopY, lowY: H - BOTPX() - 8, h: r.height });
    }
    if (k !== bhSpotNow) { bhSpotNow = k; root.classList.toggle('bhlow', k === 'low'); if (k === 'low') logEv('bygg', `hjelpelinjen nede (dekket et feste) ${active.id}`); }
  }
  let bhTopY = 200;
  const lhBtnRects = () => [lhView.el, lhPcView.el].filter((e) => e?.classList?.contains('on')).map((e) => { const r = e.getBoundingClientRect(), c = cv.getBoundingClientRect?.() || { left: 0, top: 0 }; return { x0: r.left - c.left, y0: r.top - c.top, x1: r.right - c.left, y1: r.bottom - c.top }; });
  const lhStepsOf = () => (lhOpen && lhAvail() && grid.on() && active ? solutionSteps(active) : []);
  const lhStepsText = () => { if (lhPcOn()) return lhPcTexts().join(' '); const ss = lhStepsOf(); return ss.length ? stepsLine(ss, T) : ''; };
  function lhStepsSync() {
    if (lhPcOn()) { if (isLite() && !lite.words) lhSteps.sync(null); else lhSteps.sync({ texts: lhPcTexts(), tail: '', hi: -1 }); return; }   // R248: bit for bit: bit n av m og kostnaden
    const ss = lhStepsOf(); if (!ss.length || (isLite() && !lite.words)) { lhSteps.sync(null); return; }   // «Lite tekst»: ordene vises til første stav er lagt, så ligger de bak (i)
    lhSteps.sync({ texts: ss.map((st) => stepText(st, T, ss.length > 2)), tail: T('lhstep.step.go', { go: T('build.try') }), hi: lhHi });
  }
  function lhAfterTry(won) {   // etter en ferdig prøve (ikke replay) i Byggeskolen
    if (!lab || !active) return; const id = active.id;
    if (won) { labFails.clear(id); lhOpen = false; lhHi = -1; lhPc = false; return; }
    const n = labFails.add(id); if (n === 1) logEv('bygglab', lhLog.avail(id, n));
  }
  const helpView = createBuildHelp({ root, T, logEv, state: helpState, onShow: () => showMe('knapp') });
  function showMe(how) {
    if (!active || sim || !helpSite(active)) return false; const B = getB(active), sp = showSpecOf(active, !!grid.on()); if (!sp) return false;
    const n = helpFails(active); let ok = false;
    if (sp.kind === 'grid') { ok = applyShowGrid(B, active).ok; if (ok) { sel = null; selLink = null; } } else ok = placeRefFn(active.id);
    if (!ok) { toast(T('bh.none')); return false; }
    logEv('bygg', helpLog.shown(active.id, n, how)); audio?.bhelp?.('show'); toast(T('bh.done')); buzz?.(12); resetRunState('vis meg'); labels(); trayRender(); draw(); helpView.sync(); onChange?.(); return true;
  }
  function helpAfterTry(won) {   // etter en ferdig prøve (ikke replay) på det påkrevde stedet
    if (!active || !helpSite(active)) return; const id = active.id;
    if (won) { if (!winSolved) return; helpBook.clear(levelId, id); return; }
    const n = helpBook.add(levelId, id);
    if (n === HELP.hintAt && !helpLogged.has(id + ':h')) { helpLogged.add(id + ':h'); logEv('bygg', helpLog.hint(id, n)); audio?.bhelp?.('hint'); }   // R196
    if (n === HELP.showAt && !helpLogged.has(id + ':s')) { helpLogged.add(id + ':s'); logEv('bygg', helpLog.show(id, n)); }
  }
  // R111: låste steder (rutenett-skallet, men stedet er låst): samme skall med kort og GÅ TIL i stedet for den gamle skjermen (buildlock_view.js, buildlock_logic.js)
  function blkState() {
    if (!active) return null;
    const stL = stageLockedFor(active), plL = playLockedFor(active);
    if (!lockShown({ on: getBuildUx(), wanted: bux.wanted(), gridOn: grid.on(), stageLocked: stL, playLocked: plL })) return null;
    const list = bnList(), series = seriesOf(list, active.id), prev = series && series.idx > 0 ? list[series.idx - 1] : null, nx = series && series.next;
    const cur = { id: active.id, name: bnName(active), n: lab ? labInfo().n : series ? series.n : 0, of: lab ? labSites.length : series ? series.of : 0 };
    const p = stL ? stagePrev(sites, active.id) : null;
    const miss = stL && p ? { id: p.id, name: bnName(p), ...stageMissN({ lab: !!lab, sites, prevId: p.id, labCount: labSites.length }) } : { name: T('blk.firstName'), level: PLAY.firstLevel };   // R311: vanlige brett teller sine egne oppdrag
    return { siteId: active.id, kind: stL && p ? 'stage' : 'play', cur, miss, series, prevName: prev ? bnName(prev) : '', nextName: nx ? bnName(nx) : '' };
  }
  const blk = createBuildLock({ root, T, logEv, toast, state: blkState, back: () => close('tilbake'), menu: () => act.menu(), settings: () => act.settings(), prev: () => { const s = blkState(), l = bnList(), i = s && s.series ? s.series.idx : -1; if (i > 0) siteGoTo(l[i - 1]); },
    go: (c) => { if (c.go.kind === 'level') { onGoLevel(c.go.id); return true; } const t = sites.find((q) => q.id === c.go.id); return !!t && siteGoTo(t); },
    onUnlock: () => { if (active) { buxEnter(); labels(); trayRender(); onChange?.(); } } });   // låsen forsvinner uten omstart: det vanlige skallet tilbake, bygget beholdt
  function cableEnter() {   // R127: Hengebro (kabel) finnes bare i Rutenett: stedet går rett dit (huskt MODUS-valg og -hint røres ikke). Valget `buildcable` av: som før (klassisk bro)
    if (!active || !getCable() || !active.grid?.cable || grid.on() || !grid.enabledHere() || stageLockedFor(active) || playLockedFor(active)) return false;
    const m0 = gstore.get(KEY_MODE, 'classic'), t0 = gstore.get(KEY_TIP, 0), ok = grid.toggleMode('kabel'); gstore.set(KEY_MODE, m0); gstore.set(KEY_TIP, t0);
    if (ok) { view = fitNow(); labels(); bux.layout(); logEv('bygg', `hengebro: rutenett åpnet av seg selv ${active.id}`); } return ok;
  }
  function buxEnter() {   // R92: stedet får den forenklede skjermen: rutenett er eneste modus der (huskt MODUS-valg og MODUS-hintet røres ikke)
    if (cableEnter()) return true;
    if (!active || !bux.wanted() || grid.on() || !grid.enabledHere() || stageLockedFor(active) || playLockedFor(active)) { bux.layout(); return false; }
    const m0 = gstore.get(KEY_MODE, 'classic'), t0 = gstore.get(KEY_TIP, 0), ok = grid.toggleMode('buildux'); gstore.set(KEY_MODE, m0); gstore.set(KEY_TIP, t0);
    if (ok) view = fitNow(); labels(); bux.layout(); return ok;
  }
  // R118: BYGG-knappen sier hvilket sted det gjelder, og raden under viser FRA, TIL og spennet (gap og høydeforskjell)
  function setEnter(s) {
    const base = TOUCH ? T('build.enter') : T('build.enterKey'), on = getSpan().on && s, key = s ? `${s.id}|${base}|${on}` : '';
    if (enterBtn.dataset.k === key) return; enterBtn.dataset.k = key; enterBtn.dataset.l = T('build.enter');
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    if (on) { enterBtn.innerHTML = `${esc(base)}<small>${esc(s.label || '')}</small>`; enterBtn.setAttribute?.('aria-label', `${base} · ${s.label || ''}`); } else enterBtn.textContent = base;
    if (on) { spanRow.innerHTML = `<span>${esc(spanLine(spanOf(s), T))}</span>`; spanRow.dataset.site = s.id; } else spanRow.dataset.site = '';
  }
  // R132: oppdragskortet (hva som skal bygges og over hva); krymper til én linje etter første BYGG
  const cardSecs = new Map(), cardLogged = new Set(); let dtCard = 0;
  function setCard(s, on) {
    const seenB = !!s && cardCompact(st0.get(GHOST.key, []), levelId + ':' + s.id), compact = true;   // R144: alltid én linje; borte etter noen sekunder og når BYGG er trykket
    if (s && on && cardShow({ on: getCard(), seen: seenB, shown: cardSecs.get(s.id) || 0 })) { cardSecs.set(s.id, (cardSecs.get(s.id) || 0) + dtCard); if (!cardLogged.has(s.id)) { cardLogged.add(s.id); logEv('bygg', `oppdragskort vist: ${s.id}`); } }
    else if (s && on && !seenB && getCard() && !cardLogged.has('x' + s.id)) { cardLogged.add('x' + s.id); logEv('bygg', `oppdragskort borte av seg selv: ${s.id}`); }
    const vis = !!s && on && cardShow({ on: getCard(), seen: seenB, shown: cardSecs.get(s.id) || 0 }), key = vis ? `${s.id}|${compact}|${TOUCH}|${T('build.enter')}` : '';
    if (vis) ghostCardEl.style.opacity = String(cardOpacity(cardSecs.get(s.id) || 0));
    if (ghostCardEl.dataset.k === key) return; ghostCardEl.dataset.k = key;
    if (!key) { ghostCardEl.dataset.site = ''; ghostCardEl.style.display = 'none'; spanRow.style.transform = ''; return; }
    const c = ghostCard(s, T, { touch: TOUCH }), esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
    ghostCardEl.className = compact ? 'small' : ''; ghostCardEl.dataset.site = s.id; ghostCardEl.dataset.kind = c.kind;
    ghostCardEl.innerHTML = compact ? `<span>${esc(c.icon)} ${esc(c.short)}</span>` : `<b>${esc(c.icon)} ${esc(c.title)}</b><span>${esc(c.full)} ${esc(c.tap)}</span>`;
    ghostCardEl.style.display = 'block';
    const land = typeof matchMedia === 'function' && matchMedia('(orientation:landscape) and (max-height:520px)').matches;   // stående: FRA/TIL-raden flyttes under kortet så kortet står rett under BYGG
    spanRow.style.transform = land ? '' : `translateY(${Math.ceil(ghostCardEl.offsetHeight || 0) + 6}px)`;
  }
  function labels() {
    btn('menu').textContent = T('build.menu'); btn('menu').setAttribute?.('aria-label', menuLabel()); btn('back').textContent = T('build.back'); btn('undo').textContent = T('build.undo'); btn('reset').textContent = T('build.reset'); btn('try').textContent = T('build.try');
    btn('snap').textContent = T(getSnap() ? 'build.snapOn' : 'build.snapOff'); btn('snap').classList.toggle('on', getSnap()); btn('del').textContent = T('build.del');
    if (sim) btn('try').textContent = T('build.stop');
    for (const k of ['replay', 'copy', 'paste', 'best']) sBtn(k).textContent = T('build.share.' + k); modal.querySelector('[data-m="use"]').textContent = T('build.share.use'); modal.querySelector('[data-m="close"]').textContent = T('build.share.close'); shareSync();
    enterBtn.dataset.k = ''; setEnter(near); labUI(); grid.sync();
  }
  function size() { const vb = vpg.sync(); W = vb.width || innerWidth; H = vb.height || innerHeight; const d = dpr(); if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } }

  // R292/R294: tiny går (alle brobrett): én «walker» per figur, nullstilles når en ny prøve (eller neste sekk) starter. holdZ: venstre/høyre fingerhold under prøven
  let walkers = [], walkSim = null, holdZ = null, holdId = null, holdLogged = false, walkLogged = false;
  const walkOn = () => !!active && !!sim && !replaying;   // R294: alle brobrett
  const walkerOf = (i) => { if (walkSim !== sim) { walkSim = sim; walkers = []; } return (walkers[i] ||= createWalker()); };
  const SACK_DRAW = true;   // R277: alle laster tegnes som figuren med sekk (drawLoad/drawCar brukes ikke lenger i prøven)
  function loadsRender() {   // R48: store knapper for testlast (ingen tastatur): ikon og kort navn, hake når lasten har klart dette bygget
    loadsEl.innerHTML = ''; root.classList.toggle('hasloads', !!active && loadList().length > 1); if (!active) return; const list = loadList(); if (list.length < 2) return; const cur = curLoad(), done = passedOf(active);
    for (const id of list) { const b = document.createElement('button'); b.dataset.l = id; b.className = id === cur ? 'on' : ''; b.textContent = `${LOADS[id].icon} ${T('build.load.' + id)}${done.includes(id) ? ' ✓' : ''}`; b.setAttribute?.('aria-pressed', id === cur ? 'true' : 'false'); loadsEl.appendChild(b); }
  }
  function trayRender() {
    loadsRender();
    const B = active && getB(active); tray.innerHTML = '';
    if (!B) return;
    const have = B.have;
    if (!have.length) { const e = document.createElement('div'); e.textContent = T('build.noParts'); e.style.cssText = 'color:#ffd9a0;font-size:13px;padding:0 8px;text-align:center'; tray.appendChild(e); return; }
    if (lab) labFill(B, types, labOpts());   // R67: Bygglab: alltid ubrukte deler av alle typer; én brikke per type, med ∞ (eller antall igjen)
    const items = lab ? labTrayItems(B) : have.map((id) => ({ id, type: B.types[id], used: B.placed.some((p) => p.id === id) }));
    for (const it of items) {
      const id = it.id, t = partType(it.type), used = !!it.used;
      const c = document.createElement('div'); c.className = 'chip' + (used ? ' used' : '') + (BONUS.some((b) => b.id === id) ? ' bonus' : ''); c.dataset.id = id; c.title = T('build.p.' + it.type);
      if (it.lab) { const bd = document.createElement('b'); bd.textContent = labOpts().unlimited ? '∞' : String(it.free); bd.style.cssText = 'position:absolute;right:3px;top:1px;font:800 13px system-ui;color:#ffe9a8;pointer-events:none'; c.appendChild(bd); }
      const i = document.createElement('i'); const k = 6; i.style.cssText = `width:${Math.min(66, t.w * k)}px;height:${Math.min(99, Math.max(t.icon ? 22 : 8, t.h * k))}px;background:${t.color}`; if (t.icon) { i.textContent = t.icon; i.style.cssText += ';display:flex;align-items:center;justify-content:center;font-size:14px;line-height:1;overflow:hidden'; } c.appendChild(i);
      c.addEventListener('pointerdown', (e) => { if (!used) startDrag(e, id, true); else { toast(T('build.usedHint')); } });
      tray.appendChild(c);
    }
    if (items.length && !sim && !isCalmText() && getGridHint() && !st0.get(TAP.hintKey, 0)) { st0.set(TAP.hintKey, 1); toast(T('tray.tap')); logEv('bygg', 'hjelp: trykk eller dra en del i delebrettet'); }   // R110: én gang, bort på Ekspert
  }

  // ---- R44: zoom ----
  const GOAL_TOP_PX = 165;   // R306: målpunktet minst så langt under toppen (⚙/i-raden er ca. 106–150 px, roboten står over punktet)
  // R343: på stående skjerm ligger (i) og søppelbøtta i en kolonne øverst til venstre, under TOPPX; den øverste knuten (ankeret) skal ligge under dem
  let safeProbe = null;
  const safeTopPx = () => { try { if (!safeProbe) { safeProbe = document.createElement('div'); safeProbe.style.cssText = 'position:fixed;top:0;left:0;width:0;visibility:hidden;pointer-events:none;height:max(8px,env(safe-area-inset-top))'; document.body.appendChild(safeProbe); } return safeProbe.getBoundingClientRect().height || 8; } catch (e) { return 8; } };
  const leftColBottom = () => bux.on() ? safeTopPx() + 100 + LITE.iBtn : 0;   // (i) og søppelbøtta: top max(8px, safe) + 100 px, høyde 48 (buildlite_view.js, buildclear_view.js)
  const clearTopCol = (v) => {
    if (!v || innerHeight <= 520) return v; const yb = leftColBottom(); if (!yb) return v;
    const an = (grid.on() ? gridAnchors(active) : siteAnchors(active)) || []; if (!an.length) return v; const hi = Math.max(...an.map((a) => a.v)), lo = Math.min(siteStart(active).v, ...an.map((a) => a.v));
    return fitGoal(v, H, { hiV: hi, loV: lo - 0.3, minY: yb + 10, maxY: H - BOTPX() - 8 });
  };
  const fitNow = () => clearTopCol(fitNow0());
  const fitNow0 = () => {   // R72: i rutenett-modus vises punktene minst 44 px fra hverandre (om stedet er bredt nok), midtstilt rundt dekket
    const sd = bux.on() ? bux.insets() : { l: 0, r: 0 };   // R93: sidepanelene i liggende format tar plass til siden (R96: også i klassisk skall)
    const v = fitView(active, W - sd.l - sd.r, H, 24, TOPPX(), BOTPX()); if (!grid.on()) return v;
    const an = active.grid?.roadTo ? roadAnchors(active) : mainAnchors(active), span = an.length === 2 ? Math.abs(an[1].u - an[0].u) + 2 : 0, fitSpan = span ? (W - sd.l - sd.r - 32) / span : Infinity;   // R296: et langt spenn (sted 16) skal ha begge ankrene på skjermen, selv om punktene da kommer litt tettere enn GRID_PX
    const sc = clampScale(Math.max(v.scale, Math.min(GRID_PX / gridStep(active), fitSpan))), free = (H - TOPPX() - BOTPX()) / sc;
    const fv = { ...v, scale: sc, cu: -(sd.l - sd.r) / (2 * sc), cv: Math.min(active.h / 2, Math.max(0.5, free / 2 - 1.2)), oy: (TOPPX() - BOTPX()) / 2 };
    const gl = siteGoal(active), lo = Math.min(siteStart(active).v, ...an.map((a) => a.v));   // R306: målet (flagg og robot) under ⚙/i-raden, uten at starten forsvinner nederst
    return fitGoal(fv, H, { hiV: gl.v, loV: lo - 0.3, minY: TOPPX() + GOAL_TOP_PX, maxY: H - Math.min(BOTPX(), 150) - 24 });   // BOTPX holder av plass til brettet; starten kan stå lavere enn det
  };
  const curGrid = () => gridForScale(view.scale, getFine());
  const gspec = () => guideSpec(getHelpLevel(), !!TOUCH, getGuide());   // R200: sonene og lyset følger byggehjelpen (R199) og innstillingen «Lysende festepunkter»
  const snapRn = () => snapRadius(view.scale, gspec());   // fangradius i enheter: samme tall i forhåndsvisning, glass og plassering
  let gKey = '';   // R200: siste fangede festepunkt (logges bare når det skifter)
  const syncSnap = (B) => { B.grid = curGrid(); B.snapR = snapRn(); B.lego = getLego(); };   // plassering er alltid et tall i enheter: samme verdi uansett zoom, bare rutenettets trinn følger zoomen
  const zoomTarget = () => { const B = getB(active), id = drag?.id || sel, p = id && (drag && drag.id === id ? drag.part : B.placed.find((z) => z.id === id)); return p ? { u: p.u, v: p.v } : null; };
  function setView(nv, why, x, y) {
    const old = view.scale; view = nv;
    if (drag) { const r = toWorld(view, W, H, drag.x, drag.y); drag.part.u = r.u + drag.ox; drag.part.v = r.v + drag.oy; }   // del i hånden følger fingeren mens det zoomes
    const f = zoomLabel(view, fitNow()), g = curGrid(); zoomMsg = T('build.zoomInfo', { z: f, g: dec(g) }); zoomMsgT = tNow + 1.8;
    if (Math.abs(view.scale - old) > 1e-6) logEv('bygg', `zoom ${why} ${f}, rutenett ${g}`);
  }
  const zoomAct = {
    in: () => setView(zoomStep(view, W, H, +1, zoomTarget()), '+'),
    out: () => setView(zoomStep(view, W, H, -1, zoomTarget()), '−'),
    fit: () => setView(fitNow(), 'tilpass'),
  };
  const zoomEl = root.querySelector('.zoom');
  zoomEl.addEventListener('pointerdown', (e) => {   // pointerdown (ikke click): virker også mens en annen finger holder en del
    const z = e.target.closest?.('button')?.dataset.z; if (!z || !active || sim) return; e.preventDefault(); e.stopPropagation(); zoomAct[z](); buzz?.(5);
  });

  // ---- tegning ----
  function draw() { drawBoard(); loupeStep(); }   // R106: glasset kopierer det ferdige bildet, så det tegnes sist
  let lastTilt25 = null;   // R137
  let flagPinned = false;   // R145
  const goalFlagPlan = (S, sx, t25) => { const gl = siteGoal(S); return goalPlan(sx(gl.u, gl.v), W, H, view.scale, t25 ? depthVec(FLAGV.depthTop) : undefined, undefined, bux.on() ? bux.insets() : null); };   // R145: delt av tegningen og lupa-avstanden
  function drawBoard() {
    if (!active) return; size(); const d = dpr(), B = getB(active), S = active; Object.assign(HIT, gspec().hit); /* R200: treffsonene følger hjelpenivået */ const t25 = !!getView25() && !inWorld(); setTilt25(t25); { const iw = inWorld(); root.classList.toggle('inworld', iw); document.body.classList.toggle('bldworld', iw); } if (t25 !== lastTilt25) { if (lastTilt25 != null) logEv('bygg', `visning 2,5D ${t25 ? 'på' : 'av'}`); lastTilt25 = t25; } bux.frame(); how.frame(); tpl.frame(); myb.frame(); bn.frame(); blk.frame(); trh.frame(); swp.frame();
    if (boardHidden({ on: c3v.on && !!sim, phase: c3v.phase, t: tNow - c3T0 })) { g2 = (g2Blank ||= blankCtx(g2Real)); blankN++; } else g2 = g2Real;   // R354
    g2.setTransform(d, 0, 0, d, 0, 0); g2.clearRect(0, 0, W, H);
    if (sim) { frameDt = Math.min(0.05, Math.max(0, tNow - juiceT)); juice.step(frameDt); juiceT = tNow; const o = juice.offset(); if (o.dx || o.dy) g2.translate(o.dx, o.dy); }   // R257: bildet rister kort når noe ryker
    const sx = (u, v) => toScreen(view, W, H, u, v);
    const real = realNow(); if (real !== realLast.on) { realLast.on = real; if (real) logEv('bygg', `R251: virkeligheten på ${S.id}: diorama og gjenstander som materialer`); }
    { const ob = objNow(); if (ob !== realLast.obj) { realLast.obj = ob; if (ob) logEv('bygg', `R253: staver som gjenstander på ${S.id}: blyant, jernlist, snor`); } }
    if (real) realV.back(g2, sx, S);   // R251: vegg og gulv bak byggeflaten
    if (t25) plate25(g2, [sx(-S.w / 2, S.h), sx(S.w / 2, S.h), sx(S.w / 2, 0), sx(-S.w / 2, 0)]);   // R137: rolig underlag
    // rutenett
    g2.lineWidth = 1; g2.strokeStyle = `rgba(255,255,255,${real ? REAL.gridLine : REAL.gridLineOff})`;   // R251: svak hjelpeflate i virkeligheten
    const a = sx(-S.w / 2, S.h), b = sx(S.w / 2, 0);
    for (let u = -S.w / 2; u <= S.w / 2 + 1e-6; u += 1) { const p = sx(u, 0), q = sx(u, S.h); g2.beginPath(); g2.moveTo(p.x, p.y); g2.lineTo(q.x, q.y); g2.stroke(); }
    for (let v = 0; v <= S.h + 1e-6; v += 1) { const p = sx(-S.w / 2, v), q = sx(S.w / 2, v); g2.beginPath(); g2.moveTo(p.x, p.y); g2.lineTo(q.x, q.y); g2.stroke(); }
    const gs = curGrid();
    if (gs < 0.5 && getSnap()) {   // R44: finere rutenett ved høy zoom (én sti, ett strøk)
      g2.strokeStyle = 'rgba(255,255,255,.05)'; g2.beginPath();
      const u0 = Math.max(-S.w / 2, toWorld(view, W, H, 0, 0).u), u1 = Math.min(S.w / 2, toWorld(view, W, H, W, 0).u), vT = Math.min(S.h, toWorld(view, W, H, 0, 0).v), vB = Math.max(0, toWorld(view, W, H, 0, H).v);
      for (let u = Math.ceil(u0 / gs) * gs; u <= u1 + 1e-6; u += gs) { const p = sx(u, 0), q = sx(u, S.h); g2.moveTo(p.x, p.y); g2.lineTo(q.x, q.y); }
      for (let v = Math.ceil(vB / gs) * gs; v <= vT + 1e-6; v += gs) { const p = sx(-S.w / 2, v), q = sx(S.w / 2, v); g2.moveTo(p.x, p.y); g2.lineTo(q.x, q.y); }
      g2.stroke();
    }
    g2.strokeStyle = '#ffd23f'; g2.lineWidth = 2; g2.setLineDash([8, 6]); if (t25) { g2.beginPath(); [[-S.w / 2, S.h], [S.w / 2, S.h], [S.w / 2, 0], [-S.w / 2, 0]].forEach(([u, v], i) => { const z = sx(u, v); if (i) g2.lineTo(z.x, z.y); else g2.moveTo(z.x, z.y); }); g2.closePath(); g2.stroke(); } else g2.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y); g2.setLineDash([]);
    // underlaget: stedets to sider (hyller/kanter) som klosser under v = 0
    g2.fillStyle = '#6b5d4a';
    for (const bx of siteBoxes(S)) {
      const p = sx(bx.x0, bx.y1), q = sx(bx.x1, bx.y0);
      if (t25) { const c = [sx(bx.x0, bx.y1), sx(bx.x1, bx.y1), sx(bx.x1, bx.y0), sx(bx.x0, bx.y0)]; slab25(g2, c, '#6b5d4a'); g2.fillStyle = '#6b5d4a'; g2.beginPath(); c.forEach((z, i) => (i ? g2.lineTo(z.x, z.y) : g2.moveTo(z.x, z.y))); g2.closePath(); g2.fill(); }   // R137: klossene får topp og side (samme hjørner som før)
      else if (inWorld()) continue;   // R303: de ekte hyllene i 3D-verdenen synes; byggeskjermens egne klosser tegnes ikke
      else g2.fillRect(Math.min(p.x, q.x), Math.min(p.y, q.y), Math.abs(q.x - p.x), Math.abs(q.y - p.y));
    }
    if (real) realV.props(g2, sx, S);   // R251: bøker, klosser, blyant og lampelys på hyllene
    if (storyNow()) { const won = !!sim && simDone && sim.state.state === 'won', mood = storyState({ sim: !!sim, done: !!sim && simDone, won }); storyV.draw(g2, sx, S, mood, tNow); if (storyLog.id !== S.id) { storyLog.id = S.id; logEv('oppdrag', `start: ${S.id} (${S.lab.story.fig}): ${T(storyKeys(S.lab.story).task)}`); } const k = mood === 'won' || mood === 'lost' ? mood : ''; if (k && storyLog.res !== sim) { storyLog.res = sim; logEv('oppdrag', `${k === 'won' ? 'i mål' : 'tapt'}: ${S.id}`); } }   // R254: figuren står på startkanten, i mål etter seieren, trist ved tap
    { const fp = goalFlagPlan(S, sx, t25); drawGoalFlag(g2, fp, tNow, { t25 }); if (fp.pinned !== flagPinned) { flagPinned = fp.pinned; if (fp.pinned) logEv('bygg', `R235: målet utenfor bildet: kantmarkør (${S.id}, side ${fp.side}/${fp.vside}, avstand ${fp.dist})`); } }   // R145: målflagg med kant, størrelse etter zoom, alltid innenfor skjermen
    // festepunkter
    for (const an of (isGrid(B) ? gridAnchors(S) : siteAnchors(S))) { const p = sx(an.u, an.v); g2.beginPath(); g2.arc(p.x, p.y, 7, 0, 7); g2.fillStyle = '#3df0b0'; g2.fill(); g2.strokeStyle = '#0b1020'; g2.lineWidth = 2; g2.stroke(); }
    // R230: FRA/TIL-merkene i byggeskjermen er fjernet (spennet vises i verden og på BYGG-knappen)
    setLiteOn(getLite()); lite.frame(); clr.sync(); lhStepsSync(); lhPlace(sx); bhPlace(sx);   // R236: «Lite tekst»
    bot.sync();   // R281
    kundeFrame(sx);   // R454
    famBadge.sync(active ? famModeFor(active) : null, active?.id, !!sim && simDone, !!famText());   // R247
    { const nw = newsOn(), pl = peakLine(), fi = pl || famSum ? famInfo() : '', kt = kundeTalks(), tx = (kt ? [simText(), sim.state.state === 'won' ? '' : kundeLose(), pl] : [pl, fi]).filter(Boolean).join(kt ? '\n\n' : '\n'); pki.sync({ done: !!sim && simDone && !replaying, enabled: getGridPeak(), text: nw ? newsInfo() : tx ? (isLite() && pl && !kt ? tx + '\n' + T('lite.legend') : tx) : '' }); }   // R230 (R236: med lite tekst ligger ikonforklaringen i samme (i))
    if (!sim && lhOpen && lhAvail() && !(grid.on() && gridGhostOf(S))) drawLabGhost(g2, ghostBuildOf(S), sx, view.scale, '');   // R233 (R240: løsningen i rutenett tegnes oppå bygget, se under)
    if (sim) { drawSim(S, sx); drawBudget(B); return; }
    if (grid.on()) {   // R72: rutenett-modus: prikker, knuter og staver i stedet for deler fra brettet
      grid.draw(sx, tNow, g2); if (lhPcOn()) { const st = pieceState(B); drawPieceChecks(g2, st, sx); drawPieceGhost(g2, nextPiece(st), sx, T); } else if (lhOpen && lhAvail()) { const gg = gridGhostOf(S); drawGridGhost(g2, gg, sx, gg ? { steps: solutionSteps(S), T, hi: lhHi, avoid: lhBtnRects().concat(grid.roadTag ? [grid.roadTag] : []) } : {}); } else if (mcourse && !grid.moving) { const st = mcStep(S.id, B.rg), sn = st?.kind && B.rg.nodes.find((n) => n.id === grid.selNode); drawMcStep(g2, st, sx, T, tNow, { w: W, mat: grid.mat, sel: !!sn && Math.abs(sn.u - st.a[0]) < 0.01 && Math.abs(sn.v - st.a[1]) < 0.01 }); }   /* R448 */ if (!grid.moving) drawRoleGaps(B, S, sx); if (bux.on()) bux.draw(sx, tNow, g2); else drawBudget(B); cnr.sync(); trh.draw(sx, tNow, g2); swp.draw(sx, tNow, g2); brm.draw(sx, tNow, g2);
      setHint((zoomMsg && tNow < zoomMsgT ? zoomMsg : '') || ((bux.on() ? bux.hint() : grid.hint()) + (grid.selRod && roleUI.shown ? ' ' + T('role.hint') : '')));   // R157: knappen GULV / BJELKE nevnes når en stav er valgt
      setDis(btn('del'), !(grid.selNode || grid.selRod)); setDis(btn('undo'), !B.history.length); setDis(btn('reset'), !gridStats(B).rods); return;
    }
    // deler
    const all = B.placed.filter((p) => !(drag && drag.id === p.id)).concat(drag && drag.part ? [drag.part] : []);
    for (const p of all) {
      const t = partType(p.type), pts = corners(p).map((c) => sx(c.u, c.v));
      const beam = ROLEOPT.pass && partRole(p) !== ROLE_FLOOR, dp = beam ? narrowQuad(pts, t.w >= t.h * 2 || t.h >= t.w * 2 ? BEAM_NARROW : 1) : pts;   // R157: bjelke = mørkere og smalere, uten lys kant
      g2.beginPath(); dp.forEach((q, i) => (i ? g2.lineTo(q.x, q.y) : g2.moveTo(q.x, q.y))); g2.closePath();
      g2.globalAlpha = p === (drag && drag.part) ? 0.8 : 1; g2.fillStyle = beam ? darken(t.color) : t.color; g2.fill(); g2.lineWidth = sel === p.id ? 4 : 2; g2.strokeStyle = sel === p.id ? '#fff' : '#2a1d10'; g2.stroke(); g2.globalAlpha = 1;
      if (!beam) drawToyDetail(g2, p, sx, view.scale);
      if (beam) { g2.save(); g2.strokeStyle = 'rgba(0,0,0,.35)'; g2.lineWidth = 1.5; g2.setLineDash([2, 5]); g2.beginPath(); g2.moveTo((dp[0].x + dp[3].x) / 2, (dp[0].y + dp[3].y) / 2); g2.lineTo((dp[1].x + dp[2].x) / 2, (dp[1].y + dp[2].y) / 2); g2.stroke(); g2.restore(); }   // prikket midtlinje: synes også uten farger
      else if (ROLEOPT.pass) drawFloorEdge(g2, pts, sel === p.id ? 4 : 3);   // R157: gulv = lys kant på oversiden (der føttene står)
      if (t.pivot) drawPivot(p, sx);
      if (p.anchored) { const c = sx(p.u, p.v); g2.beginPath(); g2.arc(c.x, c.y, 4, 0, 7); g2.fillStyle = '#3df0b0'; g2.fill(); }
    }
    if (bounce) { const q = (tNow - bounce.t) / TAP.bounceSecs, p0 = B.placed.find((z) => z.id === bounce.id); if (q >= 1 || q < 0 || !p0) bounce = null; else { const c = sx(p0.u, p0.v); g2.beginPath(); g2.arc(c.x, c.y, 16 + 36 * q, 0, 7); g2.strokeStyle = `rgba(255,233,168,${(1 - q).toFixed(2)})`; g2.lineWidth = 4; g2.stroke(); } }   // R110: sprett etter trykk-ut
    drawLinks(B, sx);
    if (!drag) drawRoleGaps(B, S, sx);   // R157: hull i gulvet
    if (!drag) drawHelp(helpOf(B), sx);
      // R96: første del markert, spøkelseslinje, hånd-hjelp, verktøylinje ved valgt del
    // snapforhåndsvisning
    if (drag && drag.part && getSnap()) {
      const gs = gspec();
      if (gs.glow === 'off') { const s = snapPoint(S, drag.part.u, drag.part.v, { snap: true, grid: curGrid(), snapR: snapRn() }), p = sx(s.u, s.v); g2.beginPath(); g2.arc(p.x, p.y, s.anchored ? 12 : 4, 0, 7); g2.strokeStyle = s.anchored ? '#3df0b0' : '#ffffff99'; g2.lineWidth = 2; g2.stroke(); }   // Ekspert: som før R200
      else guideDraw(S, sx, gs);
    }
    // dra-til-brettet-sone
    if (drag && drag.part) { const r = tray.getBoundingClientRect(); if (drag.y > r.top) { g2.fillStyle = 'rgba(255,80,80,.18)'; g2.fillRect(0, r.top, W, r.height); } }
    drawBudget(B);
    const left = inTray(B).length;
    setHint((zoomMsg && tNow < zoomMsgT ? zoomMsg : '') || hint || grid.modeTip() || (requiredLoads(lsite()).length && B.placed.length ? T('build.loadNeed', { list: requiredLoads(lsite()).filter((i) => !passedOf(active).includes(i)).map((i) => T('build.load.' + i)).join(', ') || T('build.loadAllDone') }) : '') || (sel && roleUI.shown ? T('role.hint') : lab ? labLine() : B.placed.length ? T('build.hintPlaced') : left ? T('build.hintEmpty') : B.have.length ? T('build.allUsed') : ''));
    setDis(btn('del'), !sel && !selLink); setDis(btn('rotl'), !sel); setDis(btn('rotr'), !sel); setDis(btn('undo'), !B.history.length); setDis(btn('reset'), !B.placed.length);
  }


  // ---- R157: roller: GULV / BJELKE-knappen ved det valgte, og varsler før prøven (build_roles.js, build_roles_view.js). Felles for broene, Byggeskolen og de gamle skjermene ----
  const roleUI = createRoleUI({ root, T });
  const sackCapV = createSackCapView({ root });   // R351: tekstlinja om sekkrundene (over byggeskjermen og 3D-filmen)
  const sackCapHere = () => { try { return sackCapOn({ scope: getSackCap(), lab: !!lab, sack: !!getSack(), grid: !!sack.grid, replay: replaying }); } catch { return false; } };
  const nofloor = createNoFloor({ root, T, onShow: () => logEv('bygg', `stoppmelding uten gulv vist ${active?.id}`), onFix: () => makeFloor() });   // R234: melding midt i skjermen med GJØR TIL GULV
  function makeFloor() {   // R234: valgte (ellers alle) deler blir GULV; kan angres med ANGRE
    if (!active || sim) return 0; const B = getB(active), g = isGrid(B);
    const list = g ? B.rg.rods.filter((r) => !r.deck).map((r) => ({ id: r.id, canSwitch: rodCanSwitch(r), role: rodRole(B, r) })) : B.placed.map((p) => ({ id: p.id, canSwitch: partCanSwitch(p), role: partRole(p) }));
    const ids = floorTargets(list, [g ? grid.selRod : sel].filter(Boolean)); let n = 0;
    for (const id of ids) if (g ? gSetRole(B, id, 'gulv') : setRole(B, id, 'gulv')) n++;
    logEv('bygg', `gjør til gulv ${active.id}: ${n} deler, nå ${roleLine(roleStats(B))}`); if (n) { toast(T('role.floored')); buzz?.(8); audio?.bpop?.(); trayRender(); onChange?.(); } return n;
  }
  function roleSel() {   // det valgte som kan bytte rolle: { id, u, v, role }, ellers null
    if (!active || sim || !ROLEOPT.pass || modal.classList.contains('open') || root.classList.contains('bxopen') || root.classList.contains('cxopen') || blk.on()) return null; const B = getB(active);
    if (isGrid(B)) { const r = grid.on() && grid.selRod ? B.rg.rods.find((q) => q.id === grid.selRod) : null; if (!r || !rodCanSwitch(r)) return null; const a = gNodeOf(B.rg, r.a), b = gNodeOf(B.rg, r.b); return a && b ? { id: r.id, u: (a.u + b.u) / 2, v: (a.v + b.v) / 2, role: rodRole(B, r) } : null; }
    if (drag) return null; const p = sel ? B.placed.find((q) => q.id === sel) : null; return p && partCanSwitch(p) ? { id: p.id, u: p.u, v: p.v, role: partRole(p) } : null;
  }
  const ROLE_AREA = { W: 0, top: 0, bottom: 0, insetL: 0, insetR: 0, center: true }, ROLE_AT = { role: '' };
  function roleStep() {
    const s = active && view ? roleSel() : null; if (!s) { roleUI.frame(null); return; }
    const skin = bux.on(), sd = bux.on() ? bux.insets() : null;   // fast plass øverst i byggeområdet: dekker aldri ✕, KOPIER, BYTT TIL STÅL eller TREKANT ved det valgte
    ROLE_AT.role = s.role; ROLE_AREA.W = W; ROLE_AREA.top = Math.max(TOPPX(), hintBottom()); ROLE_AREA.bottom = H - BOTPX(); ROLE_AREA.insetL = sd ? sd.l : 0; ROLE_AREA.insetR = sd ? sd.r : 0; ROLE_AREA.center = skin; ROLE_AREA.w = isLite() ? LITE.roleW : ROLE_BTN_W; roleUI.frame(ROLE_AT, ROLE_AREA);   // R236: bare ikoner = smal bryter
  }
  // R278 (fra Rune): trykk på den valgte staven en gang til bytter gulv <-> bjelke. Sann = trykket er brukt (byttet, eller sagt fra at den ikke kan bli gulv).
  function rodAgain(id) {
    if (!active || sim) return false; const B = getB(active), r = B.rg?.rods.find((q) => q.id === id); if (!r) return false;
    if (!rodCanSwitch(r)) { if (r.deck) return false; toast(r.mat === 'spring' ? T('role.cantSpring') : T('role.cantRope')); buzz?.(12); logEv('bygg', `trykk igjen på ${id} (${r.mat}): kan ikke bli gulv`); return true; }
    const ok = roleToggle(); if (ok) logEv('bygg', `rolle byttet ved å trykke staven en gang til (${id})`); return ok;
  }
  // R276: fast valglinje: knappene for det valgte samles over kostnadslinjen (selbar_view.js). Bare i den nye byggeskjermen i rutenett.
  const selBar = createSelBar({ root, T, logEv }), SEL_AT = { text: '' };
  const wheelUI = createWheelUI({ root, T, getB: () => (active ? getB(active) : null), on: () => !!active && !sim && bux.on() && grid.on(), selNode: () => grid.selNode, set: (k) => setKind(k) });   // R441
  function setKind(k) {
    const B = getB(active), id = grid.selNode, r = id && gSetKind(B, id, k); if (!r) return false; const lack = r === 'wheel' && !wheelWorks(B.rg, id) ? wheelLack(B.rg, id) || 'end' : r === 'winch' ? winchLack(B.rg, id) : null;
    logEv('bygg', `R441 knute ${id} på ${active.id}: ${r}${lack ? ` (mangler: ${lack})` : ''}`); if (root.classList.contains('bxland')) toast(kindText(T, B.rg, id) || T('selbar.node')); buzz?.(8); audio?.battach?.(r === 'none' ? 'tape' : 'hinge'); trayRender(); onChange?.(); return true;   // valglinjen sier hva knuten er, og hva som mangler
  }
  function selStep() {
    wheelUI.frame();
    const B = active && !sim && bux.on() && grid.on() ? getB(active) : null, G = B && B.rg; if (!G) { selBar.frame(null); return; }
    const r = grid.selRod ? G.rods.find((q) => q.id === grid.selRod) : null;
    if (r) SEL_AT.text = T('grid.rodInfo', { mat: realMatName(T, r.mat, realNow()), len: dec(+gRodLen(G, r).toFixed(2)), cost: gRodCostOf(G, r) }) + (r.mat === 'spring' ? '' : ' · ' + T('role.' + rodRole(B, r)));
    else if (grid.selNode) SEL_AT.text = kindText(T, G, grid.selNode) || T('selbar.node');
    else { selBar.frame(null); return; }
    selBar.frame(SEL_AT, bot.selArea());
  }
  function roleToggle(to) {   // ett trykk: gulv <-> bjelke for det valgte. Kan angres med ANGRE, og NULLSTILL tar det bort.
    const s = roleSel(); if (!s) return false; const B = getB(active), r = isGrid(B) ? gSetRole(B, s.id, to) : setRole(B, s.id, to); if (!r) return false;
    logEv('bygg', `rolle ${s.id} (${isGrid(B) ? 'stav ' + r.mat : 'del ' + r.type}): ${s.role} -> ${r.role}, sted ${active.id}, nå ${roleLine(roleStats(B))}`);
    toast(T('role.set.' + r.role)); buzz?.(8); audio?.bpop?.(); trayRender(); onChange?.(); return true;
  }
  // gulvdelenes utstrekning bortover, og hullene mellom start og mål (bufret per bygg: regnes bare om når noe er endret)
  let simRamp = false;   // R218: den pågående prøven har en bratt planke som er BJELKE (figuren går gjennom): hint-linjen sier det og nevner GULV
  let simPass = new Set();   // delene lasten går forbi i prøven som kjører
  const juice = createJuice(), sway = createSway(); let juiceT = 0, juiceLogged = false, frameDt = 0, swayLogged = false;   // R257
  const slowPre = createSlowPre();   // R433
  const strain = createStrain(), bangHold = createBangHold(); let bangNow = [], strainNow = [];   // R340: stavene nær grensen akkurat nå (byggeskjermen og 3D-filmen)
  const strainPrev = new Set();   // R345: stavene som vises nå holder seg (ingen blinking mellom staver)
  const strainIds = new Set(); let strainTop = 0;   // R345: til logEv etter prøven (hvor mange staver viste merker, høyst hvor mange samtidig)
  let roleWarnKey = '', roleWarnRes = { none: false, gaps: [] };
  function roleWarn(B, S = B.site) {
    let sum = 0; for (const p of B.placed) sum += p.u * 1.37 + p.v * 3.11 + (p.rot || 0) * 7.3 + (p.role === ROLE_BEAM ? 0.5 : p.role === ROLE_FLOOR ? 0.25 : 0);
    const key = `${S.id}|${isGrid(B) ? 'g' : 'k'}|${B.history.length}|${B.placed.length}|${ROLEOPT.pass}|${ROLEOPT.gap}|${sum.toFixed(4)}`; if (key === roleWarnKey) return roleWarnRes; roleWarnKey = key;
    const pass = new Set(passAny(B)), spans = B.placed.filter((p) => !pass.has(p.id)).map((p) => partBounds(p));
    return (roleWarnRes = roleWarnings({ parts: B.placed.length, floorSpans: spans, ground: siteBoxes(S).map((b) => ({ u0: b.x0, u1: b.x1 })), from: siteStart(S).u, to: siteGoal(S).u }));
  }
  function drawRoleGaps(B, S, sx) {
    if (!ROLEOPT.pass || !B.placed.length) return; const w = roleWarn(B, S); if (!w.gaps.length) return;
    const a = siteStart(S), b = siteGoal(S), vAt = (u) => a.v + (b.v - a.v) * (Math.abs(b.u - a.u) < 1e-6 ? 0 : (u - a.u) / (b.u - a.u));
    for (const g of w.gaps) drawGap(g2, sx(g.u0, vAt(g.u0)), sx(g.u1, vAt(g.u1)), T('role.gap'));
  }

  // ---- R200: guidet plassering: festepunktene lyser mens en del dras, den nærmeste fanger fingeren, og forhåndsvisningen viser hvor delen havner ----
  function guideDraw(S, sx, gs) {
    const tr = tray.getBoundingClientRect(), over = drag.y > tr.top, an = anchorsNear(S, drag.part.u, drag.part.v, view.scale, gs), near = an[0] && an[0].inZone ? an[0] : null;
    const pv = previewOf(S, drag.part.u, drag.part.v, { scale: view.scale, spec: gs, snap: true, grid: curGrid(), overTray: over }), land = sx(pv.u, pv.v);
    const key = pv.anchored && near ? 'festepunkt ' + near.i : ''; if (key !== gKey) { gKey = key; if (key) logEv('bygg', guideLine('fanget', key)); }
    if (!over) drawGlow(g2, an.map((a) => { const p = sx(a.u, a.v); return { x: p.x, y: p.y, near: !!near && a.i === near.i }; }), tNow, gs, { W, H, label: near ? T('bg.here') : '', zone: near ? Math.min(gs.snapPx, snapRn() * view.scale) : 0 });
    drawPreview(g2, { x: drag.x, y: drag.y }, land, { ok: pv.ok, anchored: pv.anchored, msg: pv.ok ? '' : T('bg.cant', { why: T(WHY_T[pv.why] || 'bg.why.out') }), W });
  }
  const WHY_T = { tray: 'bg.why.tray', out: 'bg.why.out' };
  function guideDrop(S, over) {   // R200: logg når en del slippes der den ikke kan festes
    if (!drag || !drag.part || !getSnap() || gspec().glow === 'off') return;
    const pv = previewOf(S, drag.part.u, drag.part.v, { scale: view.scale, spec: gspec(), snap: true, grid: curGrid(), overTray: over }); gKey = '';
    if (!pv.ok && pv.why === 'out') { logEv('bygg', guideLine('ikke festet', 'utenfor stedet')); toast(T('bg.cant', { why: T('bg.why.out') })); }
  }

  // ---- R106: hjørneglass: hva fingeren gjør akkurat nå (info) og hvor glasset kan stå (layout). Gjenbrukte objekter: ingen allokering per bilde ----
  const LI = { placing: false, fingers: 0, x: 0, y: 0, tx: null, ty: null, ok: true, text: '', kind: '' }, LT = { x: 0, y: 0, tu: null, tv: null, ok: true, text: '', kind: '' };
  const LAY = { W: 0, H: 0, top: 0, bottom: 0, insetL: 0, insetR: 0, sim: false, avoid: [{ x: 0, y: 0, w: 0, h: 0 }] }, LAV = LAY.avoid;
  function loupeStep() { loupeFrame(); if (active && !sim && bux.on()) bux.drawLate(g2); }   // R449
  function loupeFrame() {
    if (!active) { loupe.reset(); return; }
    LAY.sim = !!sim; if (sim || !getLoupe()) { LI.placing = false; loupe.frame(LI, LAY); return; }
    const fingers = ptrs.size + (drag && !ptrs.has(drag.pid) ? 1 : 0); let ok = false; LI.tx = LI.ty = null; LI.ok = true; LI.text = '';
    if (fingers === 1) {
      if (drag && drag.part) {   // klassisk: drar en del (fra delebrettet eller en plassert)
        const tr = tray.getBoundingClientRect();
        if (!(drag.y > tr.top - root.getBoundingClientRect().top)) {
          ok = true; LI.x = drag.x; LI.y = drag.y; LI.kind = 'del'; LI.own = false;
          let s = null; if (getSnap()) { s = snapPoint(active, drag.part.u, drag.part.v, { snap: true, grid: curGrid(), snapR: snapRn() }); const q = toScreen(view, W, H, s.u, s.v); LI.tx = q.x; LI.ty = q.y; }
          LI.text = partLine(T, s, s ? s.u : drag.part.u, s ? s.v : drag.part.v);
        }
      } else if (grid.on()) {
        let got = false;
        if (bux.on() && bux.touchInto(LT)) got = true; else if (grid.touchInto(LT)) got = true;
        else if (gest && gest.kind === 'pan' && !gest.moved && ptrs.size === 1 && holdReached(gest.tn, performance.now()) && grid.holdInto(LT, gest.x, gest.y)) got = true;
        if (got) { ok = true; LI.x = LT.x; LI.y = LT.y; LI.kind = LT.kind; LI.ok = LT.ok; LI.own = LT.kind === 'spøkelsesstav'; LI.text = LI.own ? '' : LT.text; /* R449: staven har sin egen ring og lapp */ if (LT.tu != null) { const q = toScreen(view, W, H, LT.tu, LT.tv); LI.tx = q.x; LI.ty = q.y; } }
      }
    }
    LI.fingers = ok ? 1 : fingers; LI.placing = ok;
    if (!ok && !loupe.visible) return;
    const sd = bux.on() ? bux.insets() : null;
    LAY.W = W; LAY.H = H; LAY.top = TOPPX(); LAY.bottom = H - BOTPX(); LAY.insetL = sd ? sd.l : 0; LAY.insetR = sd ? sd.r : 0;
    const fp = goalFlagPlan(active, (u, v) => toScreen(view, W, H, u, v), tilt25()), fg = LAV[0]; if (fp.marker) { fg.x = fp.x - 26; fg.y = fp.y - 26; fg.w = 52; fg.h = 52; } else { fg.x = fp.x - 8; fg.y = fp.y - fp.h - 6; fg.w = fp.len + 16; fg.h = fp.h + 10; }   // målflagget (R145: samme plassering som tegningen)
    if (!loupe.visible) {   // knappene (og ⚑) som glasset ikke skal dekke: leses én gang når glasset skal vises (zoomknapper, delingsrad, lastknapper i gamle skjermen)
      let n = 1; const q = (e) => { if (!e || !e.offsetWidth) return; const r = e.getBoundingClientRect(); const o = LAV[n] || (LAV[n] = { x: 0, y: 0, w: 0, h: 0 }); o.x = r.left; o.y = r.top; o.w = r.width; o.h = r.height; n++; };
      for (const e of root.querySelectorAll('button')) q(e); q(document.getElementById('qbtn')); LAV.length = n;
    }
    loupe.frame(LI, LAY);
  }

  // R47: kostnad og stjerner (og smuler) nede til høyre over brettet. Vanlige canvas-kall, ingen nye tegnejobber utover én avrundet boks og noen tekstlinjer.
  // R49a1: «Tåler ca. N klosser» (build_capacity.js): regnes ut litt etter at du slipper en del (ikke mens du drar), og bufres per bygg
  let capKey = '', capRes = null, capTimer = 0; const capCache = new Map();
  const capStats = createCapStats();
  const capOn = () => capShown({ lab: !!lab, labCap: !!active?.lab?.cap, gridOn: grid.on(), setting: getCap(), bridge: !!active && buxSite({ levelId, site: active }) });   // R67: Bygglab: «Tåler X»-stedet viser alltid måleren. R110: ellers bare på bro-steder (ikke Trapp/Vippe m.fl.)
  function capUpdate(B) {
    if (!capOn() || !B.placed.length) { capRes = null; capKey = ''; return; }
    if (drag) { capKey = ''; return; }
    const key = `${active.id}|${sigOf(B)}|${JSON.stringify(B.links)}|${getStrength()}|${famModeFor(active)}|${FAM.mass}|${FAM.grace}|${FAM.hard}|${FAM.floor}`; if (key === capKey) return;   // R247: måleren regner i samme byggefysikk som PRØV
    capKey = key;
    if (capCache.has(key)) { capRes = capCache.get(key); return; }
    capRes = null; clearTimeout(capTimer);   // R110: ny endring avbryter ventende beregning (debounce)
    capTimer = setTimeout(() => {
      if (capKey !== key || !active) return; const t0 = performance.now();
      const r = capacity(isGrid(B) && hasKinds(B.rg) ? gridSimDef(B) : { site: active, placed: B.placed.map((p) => ({ id: p.id, type: p.type, u: p.u, v: p.v, rot: p.rot, ...(p.k > 1 ? { k: p.k } : {}) })), links: B.links }, { strength: getStrength(), ...famOpts(active) }); r.ms = Math.round(performance.now() - t0); capCache.set(key, r); capStats.add(r.ms);
      if (capKey === key) { capRes = r; logEv('bygg', `tåler ca. ${r.n}${r.capped ? '+' : ''} klosser midt på spennet (${r.ms} ms, ${r.sims} sim)`); }
    }, capWait({ shown: true }));
  }
  // R49a2: hjelp som viser ledd som kan svinge og slanke deler (build_truss.js). Algebra uten simulering, bufret per bygg.
  let helpKeyStr = '', helpRes = null;
  function helpOf(B) {
    if (!getTruss() || !active || grid.on()) return null;
    const key = `${active.id}|${sigOf(B)}|${JSON.stringify(B.links)}|${getStrength() * getAxial()}`; if (key === helpKeyStr) return helpRes;
    helpKeyStr = key; helpRes = B.placed.length ? trussHelp({ placed: B.placed.map((p) => ({ id: p.id, type: p.type, u: p.u, v: p.v, rot: p.rot, ...(p.k > 1 ? { k: p.k } : {}) })), links: B.links }, { strength: getStrength() * getAxial() }) : null;
    if (helpRes && (helpRes.joints.length || helpRes.slender.length)) logEv('bygg', `hjelp: ${helpRes.joints.length} ledd kan svinge, ${helpRes.slender.length} slanke deler${helpRes.suggest ? ', diagonal foreslått' : ''}`);
    return helpRes;
  }
  function drawHelp(h, sx, pulse, posOf) {
    if (!h) return;
    for (const j of h.joints) { const q = posOf ? posOf(j) : sx(j.u, j.v); if (!q) continue; g2.beginPath(); g2.arc(q.x, q.y, 13 + 2.5 * Math.sin(tNow * 5), 0, 7); g2.strokeStyle = '#ffa940'; g2.lineWidth = 3; g2.stroke(); }
    if (h.suggest && h.joints.length) { const a = sx(h.suggest.a.u, h.suggest.a.v), b = sx(h.suggest.b.u, h.suggest.b.v); g2.save(); g2.setLineDash([8, 6]); g2.lineDashOffset = -tNow * 14; g2.strokeStyle = '#ffd23f'; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(a.x, a.y); g2.lineTo(b.x, b.y); g2.stroke(); g2.restore(); }
    for (const s of h.slender) { const q = sx(s.u, s.v); g2.font = '800 12px system-ui'; g2.textAlign = 'center'; const t = '⚠ ' + s.blocks; const w = g2.measureText(t).width + 10; g2.fillStyle = 'rgba(14,20,36,.85)'; g2.fillRect(q.x - w / 2, q.y - 22, w, 18); g2.fillStyle = '#ffa940'; g2.fillText(t, q.x, q.y - 9); g2.textAlign = 'start'; }
  }
  function drawBudget(B) {
    if (bux.on()) return;   // R92: budsjettlinjen ligger i DOM-skjermen
    capUpdate(B); const gstate = stageState(B); budgetBox = null;
    if (!gstate && !getBudget() && !getBonus() && !capOn() && !getTruss()) return;
    const lines = [];
    if (gstate) for (const l of stageLines(gstate, T)) lines.push({ ...l, wrap: true });   // R74: mål, budsjett og vurdering (erstatter vanlig stjernelinje)
    if (capOn() && B.placed.length) lines.push({ t: capRes ? (!capRes.n ? T('build.capNone') : capRes.capped ? T('build.capMax', { n: capRes.n }) : T('build.cap', { n: capRes.n })) : T('build.capWait'), c: '#9fe3ff', b: true });
    if (getBudget() && !gstate) {   // R96: i det nye skallet ligger stjerner og kostnad i DOM-plata
      const r = sfor(active, B), best = getBuildStars(st0, levelId)[active.id], on = B.placed.length > 0;
      lines.push({ t: `${on ? starText(r.stars) : '☆☆☆'}  ${T('build.cost', { n: r.cost })} · ${(r.parts === 1 ? T('build.partOne') : T('build.partsN', { n: r.parts }))}`, c: '#ffe9a8', b: true });
      lines.push({ t: !on ? '' : r.next ? T('build.nextStar', { n: r.next.cost, total: r.next.parts }) : T('build.threeStars'), c: '#ffd9a0' });
      if (best) lines.push({ t: T('build.record', { name: starText(best.stars) }), c: '#bde8cf' });
    }
    { const h = !sim && !drag ? helpOf(B) : null, k = h && helpKey(h); if (k) lines.push({ t: T(k, { n: h.slender[0]?.blocks ?? 0 }), c: '#ffa940', b: true }); }
    if (getBonus()) { const n = getCrumbs(), nb = nextBonus(n, getBonusStep()); lines.push({ t: nb ? T('build.crumbsNext', { n, total: bonusAt(nb, getBonusStep()) }) : T('build.crumbsAll', { n }), c: '#ffd23f' }); }
    const land = innerHeight <= 520, maxW = land ? 230 : Math.max(120, W - 214);   // til venstre, under teksten og ved siden av zoomknappene (ingen kollisjon med verktøy, brett eller flagg)
    g2.textAlign = 'left'; const ls = [];
    for (const l of lines) {   // R74: lange tekster (oppdraget) brytes i stedet for å presses sammen
      if (!l.t) continue; if (!l.wrap) { ls.push(l); continue; }
      g2.font = `${l.b ? 800 : 600} 12px system-ui`; let cur = ''; for (const wd of l.t.split(' ')) { const t = cur ? cur + ' ' + wd : wd; if (cur && g2.measureText(t).width > maxW) { ls.push({ ...l, t: cur }); cur = wd; } else cur = t; } if (cur) ls.push({ ...l, t: cur });
    }
    if (!ls.length) { budgetBox = null; return; } let w = 0; for (const l of ls) { g2.font = `${l.b ? 800 : 600} 12px system-ui`; w = Math.max(w, g2.measureText(l.t).width); }
    w = Math.min(w, maxW); const lh = 16, bh = ls.length * lh + 8, x0 = 10, y0 = TOPPX() - (land ? 14 : 14);   // R96: under hint-linjen
    budgetBox = { x: x0, y: y0, r: x0 + w + 14, b: y0 + bh };
    g2.fillStyle = 'rgba(14,20,36,.78)'; g2.beginPath(); g2.roundRect ? g2.roundRect(x0, y0, w + 14, bh, 9) : g2.rect(x0, y0, w + 14, bh); g2.fill();
    ls.forEach((l, i) => { g2.font = `${l.b ? 800 : 600} 12px system-ui`; g2.fillStyle = l.c; g2.fillText(l.t, x0 + 7, y0 + 8 + lh * i + 11, w); });
    g2.textAlign = 'start';
  }
  const LINK_COL = { tape: '#f3e36b', hinge: '#ffffff', rope: '#c79a5a', band: '#ff7a8a', spring: '#7fe0c0', pulley: '#a98bff' };
  const ropey = (l) => l.kind === 'rope' || l.kind === 'band';      // tau og gummistrikk er «snorer»: kan gå over avstand
  function drawPivot(c, sx) {            // R30: støtta under dreiepunktet til en vippe (trekant) og selve dreiepunktet
    const q = sx(c.u, c.v), h = Math.max(14, view.scale * 1.6), w = Math.max(9, view.scale * 0.7);
    g2.beginPath(); g2.moveTo(q.x, q.y); g2.lineTo(q.x - w, q.y + h); g2.lineTo(q.x + w, q.y + h); g2.closePath(); g2.fillStyle = '#2d6f67'; g2.fill(); g2.lineWidth = 2; g2.strokeStyle = '#0d2f2b'; g2.stroke();
    g2.beginPath(); g2.arc(q.x, q.y, 5, 0, 7); g2.fillStyle = '#fff'; g2.fill(); g2.strokeStyle = '#0d2f2b'; g2.stroke();
  }
  function drawLinks(B, sx) {
    for (const l of B.links) {
      const e = linkEnds(B, l); if (!e) continue; const a = sx(e[0].u, e[0].v), b = sx(e[1].u, e[1].v), isSel = selLink === l.id;
      if (l.kind === 'spring') { drawSpring(g2, a, b, { sel: isSel, scale: view.scale }); continue; }   // R51: fjær som sikksakk
      if (l.kind === 'pulley' && l.g) { drawPulley(g2, a, sx(l.g.u, l.g.v), b, { sel: isSel, scale: view.scale }); continue; }   // R51: trinse som hjul med tau over
      g2.lineCap = 'round'; g2.strokeStyle = isSel ? '#fff' : '#1a1208'; g2.lineWidth = (l.kind === 'tape' ? 9 : ropey(l) ? 6 : 3) + (isSel ? 4 : 2);
      if (l.kind !== 'hinge') { g2.beginPath(); g2.moveTo(a.x, a.y); if (ropey(l)) g2.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + 10, b.x, b.y); else g2.lineTo(b.x, b.y); g2.stroke(); }
      g2.strokeStyle = LINK_COL[l.kind]; g2.lineWidth = l.kind === 'tape' ? 6 : ropey(l) ? 3 : 2;
      if (l.kind === 'tape') g2.setLineDash([5, 4]);
      if (l.kind !== 'hinge') { g2.beginPath(); g2.moveTo(a.x, a.y); if (ropey(l)) g2.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + 10, b.x, b.y); else g2.lineTo(b.x, b.y); g2.stroke(); }
      g2.setLineDash([]);
      for (const q of l.kind === 'hinge' ? [a] : [a, b]) { g2.beginPath(); g2.arc(q.x, q.y, l.kind === 'hinge' ? 7 : 4, 0, 7); g2.fillStyle = l.kind === 'hinge' ? '#444' : LINK_COL[l.kind]; g2.fill(); g2.strokeStyle = l.kind === 'hinge' ? '#fff' : '#1a1208'; g2.lineWidth = 2; g2.stroke(); }
      if (!l.b && !ropey(l)) { g2.fillStyle = '#6b5d4a'; g2.fillRect(b.x - 8, b.y + 2, 16, 4); }
    }
  }
  const mixCol = (hex, k) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return `rgb(${Math.round(r + (230 - r) * k)},${Math.round(g * (1 - k * 0.8))},${Math.round(b * (1 - k * 0.8))})`; };
  function drawSim(S, sx) {
    const solid = !!sim.fam && SOLID.maxDeg > 0, realPose = sim.pose(), swPose = simBreaks.length ? realPose : sway.apply(realPose, frameDt, { hold: !!sim.state.hoist?.on }),   /* R262: ingen gynging etter et brudd (fallende deler skal ikke henge etter) */ rawPose = simDone ? swPose : famPose(swPose, tNow), bk = solid ? 1 : bendK();   // R250: i Familie tegnes stavene solide (ingen overdrevet bøy)   // R247: deler i varsel rister og siger litt (bare tegningen)
    if (bendSim !== sim) { bendSim = sim; bendRest = captureRest(rawPose); weakSeen = false; if (bk > 1) logEv('bygg', `bøyning forsterket ${bk}× i prøven`); }
    const pose0 = bendPose(rawPose, bendRest, bk), pose1 = solid ? pinEnds(solidPose(pose0, SOLID.maxDeg), swPose) : pose0 /* R458 */, pose = swing?.on ? swingPose(pose1, swingAt(swing.t)) : pose1; c3Pose = c3v.on ? pose1 : null; if (c3Pose) { c3PoseIp.n = simIp.n; c3PoseIp.a = simIp.a; } const sc = view.scale, stressOn = getStress(), lm = loadMap(pose);   // R220: tegnet bøyning = hvile + forsterkning × virkelig forskyvning (fysikken er uendret)
    const gOn = !!gPeaks && !replaying && (getGridStress() || !!sim.bro) && isGrid(getB(active)), gamma = getGridGamma(), gLive = gOn && !simDone && sim.axial ? loadsNow(sim.axial()) : null;   // R73: farge etter belastning i rutenett-modus (nå under prøven, toppen etter)
    const gR = (id) => (gOn ? (simDone ? gPeaks.peaks.get(id) : gLive?.get(id)) : null);
    if (ghostVisible({ ghostRec, replaying, simDone, sim, on: getGhost() })) drawGhost(g2, ghostPose(ghostRec, Math.round(sim.t / DT)), sx, sc);   // R50: forrige prøve som spøkelse
    const wk = !simDone && !replaying ? weakest(gLive || (sim.axial ? loadsNow(sim.axial()) : null)) : null, wkOn = showWeak(wk);   // R220: mest belastede stang under prøven
    if (wkOn) {
      const wp = pose.parts.find((q) => q.id === wk.id);
      if (wp?.segs) { const wt = partType(wp.type), col = weakCss(wk.r); g2.save(); g2.lineCap = 'round'; g2.lineJoin = 'round'; g2.globalAlpha = 0.85; g2.strokeStyle = col; g2.lineWidth = wt.h * view.scale + 12; for (const seg of wp.segs) { if (!seg.length) continue; g2.beginPath(); seg.forEach((q, i) => { const c = sx(q.u, q.v); if (i) g2.lineTo(c.x, c.y); else g2.moveTo(c.x, c.y); }); if (seg.length === 1) { const c = sx(seg[0].u, seg[0].v); g2.lineTo(c.x + 0.1, c.y); } g2.stroke(); } g2.restore(); }
      if (!weakSeen) { weakSeen = true; logEv('bygg', `svakest her: ${wk.id}, belastning ${Math.round(Math.min(1, wk.r) * 100)} %`); }
    }
    const objSim = objNow(), deckIds = objSim ? new Set((getB(active)?.rg?.rods || []).filter((r) => r.deck).map((r) => r.id)) : null;   // R253: veibanen (dekket) tegnes som vei, ikke som blyanter
    for (const p of pose.parts) {
      const t = partType(p.type);
      if (t.pivot) { const m = p.pts[(p.pts.length - 1) / 2]; drawPivot({ u: m.u, v: m.v }, sx); }
      if (p.kind === 'chain') {
        for (const seg of p.segs) {
          if (!seg.length) continue; const pts = chainEnds(seg, p.pts).map((q) => sx(q.u, q.v));   // R293: staven tegnes helt ut til endene (kulene sitter en halv avstand inn), så det ikke ser ut som et hull ved knuten
          if (isSpringRod(p.type)) { drawSpring(g2, pts[0], pts[pts.length - 1], { base: t.color, scale: sc, coils: coilsOf(parseRod(p.type).len) }); continue; }   // R440
          const gx = gR(p.id), gk = gx ? gWidthK(gx.kind) : 1;   // R73: strekk tynnere, trykk tykkere
          if (tilt25()) rodDepth25(g2, pts[0], pts[pts.length - 1], t.h * sc * gk, t.color, () => { g2.beginPath(); pts.forEach((q, i) => (i ? g2.lineTo(q.x, q.y) : g2.moveTo(q.x, q.y))); if (pts.length === 1) g2.lineTo(pts[0].x + 0.1, pts[0].y); }, false, !!(objSim && isObjMat(parseRod(p.type)?.mat) && !deckIds.has(p.id)));   // R137: dybde og skygge også under prøven og i replay. R279: gjenstander får bare skygge
          if (simPass.has(p.id)) g2.globalAlpha = 0.62;   // R157: bjelker og tau ligger bak veibanen: lasten går foran dem
          const bodyCol = solid && SOLID.tint && p.warn > 0 ? warnCss(t.color, p.warn) : gx ? gStressCss(gx.r, gamma) : stressOn ? tint(t.color, lm.parts.get(p.id), 0.8) : mixCol(t.color, Math.min(1, Math.max(0, (p.stress - 0.35) / 0.65)));
          const objW = t.h * sc * (OBJ.stripe ? 1 : gk), a0 = pts[0], a1 = pts[pts.length - 1], dev = pts.length > 2 ? Math.max(...pts.map((q) => Math.abs((q.x - a0.x) * (a1.y - a0.y) - (q.y - a0.y) * (a1.x - a0.x)) / (Math.hypot(a1.x - a0.x, a1.y - a0.y) || 1))) : 0;
          const objMat = objSim ? parseRod(p.type)?.mat : null;
          if (objMat && isObjMat(objMat) && (OBJ.stripe || !deckIds.has(p.id)) && pts.length > 1 && dev <= Math.max(2, objW * OBJ.bendTol)) {   // R253: gjenstanden tegnes over den samme linjen; belastnings-/varselfargen (R250) legges over som fargetone og omriss
            const warnOn = solid && SOLID.tint && p.warn > 0, ta = warnOn ? OBJ.tintAlpha + 0.1 : gx ? (sim.bro ? broTintAlpha(gx.r) : 0.12 + 0.4 * Math.min(1, gx.r)) : stressOn ? 0.12 + 0.4 * Math.min(1, Math.max(0, (p.stress - 0.2) / 0.8)) : 0;   // R250/R73: varsel og belastning synes som fargetone, sterkere jo nærmere brudd; i ro ser gjenstanden ut som seg selv
            const ob = { tint: ta > 0 ? bodyCol : null, tintA: ta, r: gx ? gx.r : warnOn ? Math.min(1, p.warn) : stressOn ? p.stress : 0 };   // R280: r styrer stripen
            if (objMat === 'rope') drawObjRope(g2, a0, a1, objW, () => { g2.beginPath(); pts.forEach((q, i) => (i ? g2.lineTo(q.x, q.y) : g2.moveTo(q.x, q.y))); }, ob);
            else drawObjRod(g2, a0, a1, objW, objMat, ob);
            if (OBJ.stripe && deckIds.has(p.id)) { g2.save(); g2.setLineDash([7, 6]); g2.strokeStyle = 'rgba(255,210,63,.9)'; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(a0.x, a0.y); g2.lineTo(a1.x, a1.y); g2.stroke(); g2.restore(); }   // R280: veien er den samme gjenstanden som når du bygger, med gul stiplet midtlinje
          } else
          for (const [w, col] of [[t.h * sc * gk + 4, '#2a1d10'], [t.h * sc * gk, bodyCol]]) {
            g2.lineCap = 'round'; g2.lineJoin = 'round'; g2.lineWidth = w; g2.strokeStyle = col; g2.beginPath(); pts.forEach((q, i) => (i ? g2.lineTo(q.x, q.y) : g2.moveTo(q.x, q.y))); if (pts.length === 1) g2.lineTo(pts[0].x + 0.1, pts[0].y); g2.stroke();
          }
          if (gx && gDanger(gx.r, gamma)) { g2.save(); g2.setLineDash([6, 6]); g2.lineDashOffset = -tNow * 18; g2.strokeStyle = 'rgba(255,255,255,.9)'; g2.lineWidth = Math.max(2, t.h * sc * gk * 0.22); g2.beginPath(); pts.forEach((q, i) => (i ? g2.lineTo(q.x, q.y) : g2.moveTo(q.x, q.y))); g2.stroke(); g2.restore(); }   // varselstrek (også uten farger)
          g2.globalAlpha = 1; drawToyChain(g2, p.type, pts, sc);
        }
      } else {
        const pts = corners(p).map((c) => sx(c.u, c.v)); g2.beginPath(); pts.forEach((q, i) => (i ? g2.lineTo(q.x, q.y) : g2.moveTo(q.x, q.y))); g2.closePath(); if (p.broken) g2.globalAlpha = 0.35; else if (simPass.has(p.id)) g2.globalAlpha = 0.62; g2.fillStyle = stressOn ? tint(t.color, lm.parts.get(p.id), 0.8) : t.color; g2.fill(); g2.lineWidth = 2; g2.strokeStyle = '#2a1d10'; g2.stroke(); g2.globalAlpha = 1;   // R49a2: knust del vises svakt
        drawToyDetail(g2, p, sx, sc);
        if (p.type === 'weight') { const c = sx(p.u, p.v); g2.fillStyle = '#fff'; g2.font = `700 ${Math.max(9, sc * 0.5)}px system-ui`; g2.textAlign = 'center'; g2.fillText('kg', c.x, c.y + sc * 0.18); }
      }
    }
    strainNow = !simDone && STRAIN.on ? strainSpots(pose.parts, STRAIN, strainPrev) : []; strainPrev.clear(); for (const q of strainNow) { strainPrev.add(q.id); strainIds.add(q.id); } if (strainNow.length > strainTop) strainTop = strainNow.length; for (const sp of strain.step(frameDt, strainNow)) logEv('bygg', strainLog(sp));   // R345: høyst 3, nær brudd   // R340: sprekker og fliser (tre), gnister (stål), frynser (tau) like før brudd; ingen ny farge på staven
    if (strainNow.length && !c3v.active) { drawStrain(g2, strainNow, sx, sc, tNow); }
    bangNow = simDone ? [] : bangHold.step(sim.t, strainNow); if (bangNow.length && !c3v.active) drawBang(g2, bangNow, sx);   // R461: ett rolig merke   // under 3D-filmen er byggeskjermen skjult: merkene tegnes bare i 3D
    for (const l of pose.links) {
      if (l.broken) continue; if (l.path) { drawRopePath(g2, l.path.map((q) => sx(q.u, q.v)), { stress: l.stress, scale: sc, winch: l.winch }); continue; }   // R441
      const a = sx(l.a.u, l.a.v), b = sx(l.b.u, l.b.v);
      if (l.kind === 'spring') { drawSpring(g2, a, b, { stress: l.stress, scale: sc }); continue; }   // R51
      if (l.kind === 'pulley' && l.w) { drawPulley(g2, a, sx(l.w.u, l.w.v), b, { stress: l.stress, scale: sc }); continue; }
      g2.lineCap = 'round'; g2.strokeStyle = stressOn ? stressCss(lm.links.get(l.id)) : l.stress > 0.6 ? '#ff6a5a' : LINK_COL[l.kind]; g2.lineWidth = l.kind === 'tape' ? 5 : ropey(l) ? 3 : 2;
      if (l.kind === 'tape' && document.body.classList.contains('cinema')) {   // kinomodus (trailer): tapen tegnes tykkere med mørk kant så den synes
        const col = g2.strokeStyle; g2.beginPath(); g2.moveTo(a.x, a.y); g2.lineTo(b.x, b.y); g2.lineWidth = 13; g2.strokeStyle = '#2a1d10'; g2.stroke(); g2.lineWidth = 8; g2.strokeStyle = col; g2.stroke();
      } else
      if (l.kind !== 'hinge') { g2.beginPath(); g2.moveTo(a.x, a.y); g2.lineTo(b.x, b.y); g2.stroke(); }
      g2.beginPath(); g2.arc(a.x, a.y, l.kind === 'hinge' ? 6 : 3.5, 0, 7); g2.fillStyle = l.kind === 'hinge' ? '#444' : LINK_COL[l.kind]; g2.fill(); g2.strokeStyle = '#fff'; g2.lineWidth = 1.5; g2.stroke();
    }
    // testfiguren: en rund fyr som ser fremover
    c3Cars.length = 0; if (!c3v.on && heroFig?.car) heroFig = null;   /* R327: tiny på bilen bare i 3D-filmen */
    { const bx = siteBoxes(S); for (const [fi, f] of (pose.figures || [pose.figure]).entries()) { const sz = sackSize(loadParams(f.load).mass * simMassK, sackSeen());   // R277: lasten er figuren med sekk; sekken er vekten
      if (f.load === 'car' || f.load === 'convoy') { const cp = carPose(f, bx, pose.parts, simPass), a = sx(cp.wheels[0].u, cp.wheels[0].v), b = sx(cp.wheels[1].u, cp.wheels[1].v), rr = Math.max(13, f.r * sc * 1.05); const wk = walkFig(f, fi, sz, c3v.on && fi === 0); drawFig(g2, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + cp.wr * sc - rr - wk.dy * sc }, rr, { size: sz, t: wk.t, lean: Math.max(-0.5, Math.min(0.5, Math.atan2(b.y - a.y, b.x - a.x))) + wk.lean, ...camFace(sz, pose.parts) }); if (c3v.on) c3Car(f, fi, cp, sz, pose.parts, wk); }   // R327/R328: i 3D-filmen går 3D-tiny med sekken på dekket (Tung sekk er tiny, ikke en bil)
      else if (fi === 0 && heroOn({ world: inWorld(), on: getHero3d(), load: f.load })) { const un = f.v - f.r + 0.7, y1 = surfaceAt(f.u, un, [], pose.parts, simPass), y0 = surfaceAt(f.u, un, [], realPose.parts, simPass), lift = y1 !== null && y0 !== null ? Math.max(-0.4, Math.min(0.4, y1 - y0)) : 0, wk = walkFig(f, fi, sz), cf = camFace(sz, pose.parts); heroFig = { sim, u: f.u + c3Ip.du, v: f.v + lift + wk.dy + c3Ip.dv, r: f.r, lean: wk.lean, t: wk.t, supported: !!f.supported || !!wk.gait?.onPlank, gait: wk.gait || null, vx: f.vx || 0, vy: f.vy || 0, size: sz, state: sim.state.state, done: simDone, face: wk.face || cf.face || '', simT: sim.t }; }   // R304: 3D-tiny i stedet for 2D-figuren (samme fot-høyde, R292/R298)
      else if (SACK_DRAW) { const un = f.v - f.r + 0.7, y1 = surfaceAt(f.u, un, [], pose.parts, simPass), y0 = surfaceAt(f.u, un, [], realPose.parts, simPass), lift = y1 !== null && y0 !== null ? Math.max(-0.4, Math.min(0.4, y1 - y0)) : 0, wk = walkFig(f, fi, sz), c = sx(f.u, f.v + lift + wk.dy), rr = Math.max(13, f.r * sc * 1.05); drawFig(g2, { x: c.x, y: c.y + f.r * sc - rr }, rr, { size: sz, t: wk.t, lean: wk.lean, gait: wk.gait, ...camFace(sz, pose.parts), ...(wk.face ? { face: wk.face, k: wk.faceK } : {}) }); }   // R342: ansiktet etter det som skjer på dekket (spent, sjokkert, jubel)
      else { const un = f.v - f.r + 0.7, y1 = surfaceAt(f.u, un, [], pose.parts, simPass), y0 = surfaceAt(f.u, un, [], realPose.parts, simPass), lift = y1 !== null && y0 !== null ? Math.max(-0.4, Math.min(0.4, y1 - y0)) : 0; drawLoad(g2, f, sx(f.u, f.v + lift), sc); } } }
    floorFig(S);   // R350: 3D-tiny lander på gulvet (fysikken regner ham som falt først 6 enheter under dekket)
    wzDraw();   // R353
    if (!wz) drawHold(g2);
    if (!swayLogged && sway.peak > 0.1) { swayLogged = true; logEv('bygg', `broen gynger etter lasten (bare tegningen) på ${active.id}`); }   // R48: testlasten (figur, ball, bil eller robot). R257: bilen har hjul som står på veibanen, og kolonnen tegner alle
    drawBits(g2, juice.bits(), sx, sc);   // R257: flis og vanndråper
    if (strain.count && !c3v.active) drawStrainBits(g2, strain.bits(), sx, sc);   // R340: støv, gnister og fibre
    // brudd: rødt kryss der noe røk
    for (const m of simMarks) { const q = sx(m.u, m.v), k = 9 + 3 * Math.sin(tNow * 8); g2.strokeStyle = '#ff3b30'; g2.lineWidth = 4; g2.lineCap = 'round'; g2.beginPath(); g2.moveTo(q.x - k, q.y - k); g2.lineTo(q.x + k, q.y + k); g2.moveTo(q.x + k, q.y - k); g2.lineTo(q.x - k, q.y + k); g2.stroke(); }
    for (const m of simMarks) { const ring = ringAt(tNow - m.t0); if (!ring) continue; const q = sx(m.u, m.v); g2.beginPath(); g2.arc(q.x, q.y, ring.r, 0, 7); g2.strokeStyle = `rgba(255,59,48,${ring.a.toFixed(2)})`; g2.lineWidth = 4; g2.stroke(); }   // R45: ring der det røk
    if (simWhy && simDone) { const q = sx(simWhy.u, simWhy.v), k = 20 + 3 * Math.sin(tNow * 6); g2.beginPath(); g2.arc(q.x, q.y, k, 0, 7); g2.strokeStyle = '#ffd23f'; g2.lineWidth = 3; g2.setLineDash([6, 5]); g2.stroke(); g2.setLineDash([]); }   // R45: gul ring rundt svakeste punkt
    if (stressOn || gOn) { const lx = 12, ly = H - BOTPX() - 22 + (bux.on() ? -6 : isGrid(getB(active)) ? 30 : 0), lw = Math.min(150, W * 0.4), gr = g2.createLinearGradient(lx, 0, lx + lw, 0); if (gOn) for (const q of [0, 0.4, 0.68, 1]) gr.addColorStop(q, gColorCss(q)); else { gr.addColorStop(0, stressCss(0)); gr.addColorStop(0.5, stressCss(0.5)); gr.addColorStop(1, stressCss(1)); } g2.fillStyle = gr; g2.fillRect(lx, ly, lw, 7); g2.strokeStyle = '#2a1d10'; g2.lineWidth = 1; g2.strokeRect(lx, ly, lw, 7); g2.fillStyle = '#fff'; g2.font = '600 10px system-ui'; g2.textAlign = 'left'; g2.fillText(T('build.legend'), lx, ly - 3); g2.textAlign = 'right'; g2.fillText(T('build.legend2'), lx + lw, ly - 3); g2.textAlign = 'left'; }   // R45: forklaring på fargene. R309: i den nye byggeskjermen står den over panelet (lå oppå «Kostnad … av …»)
    if (simDone && sim.state.state === 'lost' && getTruss() && simHelp) {      // R49a2: etter en feilet prøve: ledd som kan svinge (ringer ved leddene slik de ligger nå) og deler nær knekking
      const at = new Map(pose.links.map((l) => [l.id, l.a])); drawHelp({ joints: simHelp.joints, suggest: null, slender: [] }, sx, true, (j) => { const a = at.get(j.id); return a ? sx(a.u, a.v) : null; });
      for (const a of sim.axial()) { const r = a.nc / Math.min(a.pcr, a.ccap); if (a.broken || r < 0.6) continue; const part = pose.parts.find((p) => p.id === a.id); if (!part) continue; const m = part.pts[part.pts.length >> 1], q = sx(m.u, m.v); g2.font = '800 12px system-ui'; g2.textAlign = 'center'; g2.fillStyle = '#ffa940'; g2.fillText('⚠ ' + Math.round(r * 100) + '%', q.x, q.y - 12); g2.textAlign = 'start'; }
    }
    // R230: «største belastning» ligger bak (i)-knappen (peakinfo_view.js), ikke som boble over broen; ringen rundt staven beholdes
    if (gSum && simDone && getGridPeak()) { const hl = gSum.first || gSum.top, pr = hl && pose.parts.find((p) => p.id === hl.id); if (pr) { const m = pr.pts[pr.pts.length >> 1], q = sx(m.u, m.v); g2.beginPath(); g2.arc(q.x, q.y, 16, 0, 7); g2.strokeStyle = gSum.first ? '#ff6a5a' : '#ffd23f'; g2.lineWidth = 3; g2.stroke(); } }
    if (wkOn) {   // R220: «Svakest her» ved den mest belastede staven
      const wp = pose.parts.find((q) => q.id === wk.id), m = wp?.segs?.length ? wp.segs.flat()[wp.segs.flat().length >> 1] : null;
      if (m) { const q = sx(m.u, m.v), txt = T('build.weak'), col = weakCss(wk.r); g2.font = '800 12px system-ui'; const w = Math.min(W - 16, g2.measureText(txt).width + 18), x0 = Math.max(8, Math.min(W - 8 - w, q.x - w / 2)), y0 = Math.max(TOPPX(), q.y - 44); g2.fillStyle = 'rgba(14,20,36,.92)'; g2.beginPath(); g2.roundRect ? g2.roundRect(x0, y0, w, 22, 8) : g2.rect(x0, y0, w, 22); g2.fill(); g2.strokeStyle = col; g2.lineWidth = 2; g2.stroke(); g2.fillStyle = '#fff'; g2.textAlign = 'center'; g2.fillText(txt, x0 + w / 2, y0 + 15, w - 8); g2.textAlign = 'start'; g2.beginPath(); g2.moveTo(q.x - 5, y0 + 22); g2.lineTo(q.x + 5, y0 + 22); g2.lineTo(q.x, y0 + 30); g2.closePath(); g2.fillStyle = col; g2.fill(); }
    }
    for (const q of confetti) { const p = sx(q.u, q.v); g2.globalAlpha = confettiAlpha(q); g2.fillStyle = q.c; g2.fillRect(p.x, p.y, 5, 8); } g2.globalAlpha = 1;
    const st = sim.state;
    { const ft = famText(); avis.frame(mgWait() ? null : newsNow(), mgRect()); setHint(kundeTalks() || avis.told || mgWait() ? '' : ft ? simText() + ' ' + ft : simText()); }   // R247: «på hengende håret» / «støtten gjorde gulvet sterkere»
    setText(btn('try'), T('build.stop')); for (const k of ['del', 'rotl', 'rotr', 'undo', 'reset']) setDis(btn(k), true);   // R334: hvert bilde i PRØV, så bare når noe er endret
  }

  // ---- dra og trykk ----
  const loc = (e) => { setTilt25(!!active && getView25() && !inWorld()); const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top + vpg.adjY(e) }; };   // R231: trykkjustering
  let bounce = null;
  function trayTap(B, id) {   // R110: trykk på brikke i delebrettet: legg delen ut på et fornuftig sted, velg den og gi et lite sprett
    const type = B.types[id], tp = trayPlace({ B, id, type, view }), p = place(B, id, tp.u, tp.v, tp.rot);
    if (!p) { logEv('bygg', 'trykk på del uten effekt: delen kunne ikke legges ut'); return; }
    sel = id; selLink = null; bounce = { id, t: tNow };
    logEv('bygg', `trykk på del i delebrettet legger ut ${id} (${type}) ${tp.why}${tp.why === 'full' ? ' (brettet er fullt)' : ''}`); buzz?.(10); audio?.bplace?.(type); onChange?.();
  }
  function startDrag(e, id, fromTray) {
    e.preventDefault(); e.stopPropagation(); const B = getB(active); const { x, y } = loc(e);
    const w = toWorld(view, W, H, x, y), ex = B.placed.find((p) => p.id === id);
    drag = { id, fromTray, pid: e.pointerId, x, y, x0: x, y0: y, hits: hitsAt(B, w.u, w.v, pickPad(view.scale)), wasSel: sel, part: { id, type: B.types[id], u: w.u, v: w.v, rot: ex?.rot || 0 }, ox: ex ? ex.u - w.u : 0, oy: ex ? ex.v - w.v : 0 };
    sel = id; if (ex) { raise(B, id); }
    capture(e);   // R109: capture på lerretet (ikke på roten), og bare mens fingeren er nede
  }
  const onCanvasDown = (e) => {
    if (!active) return; e.preventDefault(); const { x, y } = loc(e), B = getB(active); ptrs.set(e.pointerId, { x, y });   // R96
    if (sim && c3v.active && c3v.down(e.pointerId, x, y, { hold: walkOn() && !simDone && !!holdZone(x, W), fig: c3Fig() })) { ptrs.delete(e.pointerId); return; }   // R327: to fingre i 3D-filmkameraet = klyp (spilleren tar over)
    if (ptrs.size === 2) { drag = drag && drag.fromTray ? drag : null; grid.cancel(); bux.cancel(); startGesture(); return; }
    const w = toWorld(view, W, H, x, y), hit = topHit(B, w.u, w.v, pickPad(view.scale));
    if (sim) { if (walkOn() && !simDone && holdZone(x, W)) ptrs.delete(e.pointerId); else if (cam2Touch()) { gest = { kind: 'pan', x, y, cu: view.cu, cv: view.cv, t: e.timeStamp || performance.now(), moved: false, sim: true }; capture(e); return; }   /* R338: dra = ta over filmkameraet */ ptrs.delete(e.pointerId); if (walkOn() && !simDone) { const z = holdZone(x, W); if (z) { holdZ = z; holdId = e.pointerId; if (!holdLogged) { holdLogged = true; logEv('bygg', `holder ${z === 'slow' ? 'venstre (saktere)' : 'høyre (fortere)'} under prøven på ${active.id} (R292)`); } return; } } if (hit) logEv('bygg', tapAction({ sim: true }).log); return; }
    if (trh.tapAt(x, y)) { ptrs.delete(e.pointerId); return; }   // R122: trykk på et trekantforslag eller en «gir etter»-prikk
    if (bux.on()) { bux.down(e, x, y); return; }   // R92
    if (grid.on()) { grid.down(e, x, y); return; }   // R72: rutenett-modus tolker trykket selv (knute, stav, flytt eller panorering)
    const cur = { t: e.timeStamp || performance.now(), x, y };
    if (getDbl() && !drag && !hit && isDoubleTap(lastTap, cur)) { lastTap = null; ptrs.delete(e.pointerId); setView(dblTapView(view, fitNow(), W, H, x, y), 'dobbelttrykk'); return; }   // R44
    const lk = !hit && topLink(B, w.u, w.v);
    if (lk) { selLink = lk.id; sel = null; ptrs.delete(e.pointerId); return; }
    selLink = null;
    if (hit) { const before = hit.rot; startDrag(e, hit.id, false); drag.before = { u: hit.u, v: hit.v, rot: before }; }
    else { sel = null; gest = { kind: 'pan', x, y, cu: view.cu, cv: view.cv, t: cur.t, moved: false }; capture(e); }
  };
  cv.addEventListener('pointerdown', onCanvasDown);
  // R70: delene ligger ofte rett ved bakken, der knapperaden (TAPE/LEDD/last/del) ligger like under: nettleserens berøringsjustering flytter da trykket over på knappen, og delen lar seg ikke gripe.
  // Treffer fingeren en del, men ikke selve knappen, går trykket til delen, og klikket som følger svelges.
  let swallowClick = 0;
  root.addEventListener('pointerdown', (e) => {
    if (!active || sim) return; const bt = e.target.closest?.('.share button,.loads button'); if (!bt) return;
    const r = bt.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return;
    const { x, y } = loc(e), w = toWorld(view, W, H, x, y); if (!topHit(getB(active), w.u, w.v, 0.1)) return;
    swallowClick = performance.now(); logEv('bygg', 'grep del bak knapp'); e.stopPropagation(); onCanvasDown(e);
  }, true);
  root.addEventListener('click', (e) => { if (swallowClick && performance.now() - swallowClick < 900 && e.target.closest?.('.share button,.loads button')) { swallowClick = 0; e.stopPropagation(); e.preventDefault(); } }, true);
  function startGesture() {
    const [p, q] = [...ptrs.values()], B = getB(active);
    gest = { kind: 'two', d: Math.hypot(q.x - p.x, q.y - p.y) || 1, a: Math.atan2(q.y - p.y, q.x - p.x), sc: view.scale, mx: (p.x + q.x) / 2, my: (p.y + q.y) / 2, cu: view.cu, cv: view.cv, rot: sel ? B.placed.find((z) => z.id === sel)?.rot : null, twisted: false };
    if (gest.rot != null) { /* vri: hent historikk bare én gang når vrien faktisk starter */ }
  }
  addEventListener('pointermove', (e) => {
    if (!active) return;
    if (c3v.on) { const r3 = loc(e); if (c3v.move(e.pointerId, r3.x, r3.y, c3Fig())) return; }   // R327: dra = bue rundt tiny, klyp = avstand (filmkameraet stopper)
    if (ptrs.has(e.pointerId)) { const r = loc(e); ptrs.set(e.pointerId, r); }
    if (ptrs.size >= 2 && gest?.kind === 'two') {
      if (sim && cam && !cam.taken) { if (!cam2Touch()) return; cam2Take('klyp'); startGesture(); return; }   // R338: klyp tar over filmkameraet; klypet starter fra bildet slik det er nå (ingen hopp)
      const [p, q] = [...ptrs.values()], B = getB(active), d = Math.hypot(q.x - p.x, q.y - p.y) || 1, a = Math.atan2(q.y - p.y, q.x - p.x);
      const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;   // R44: klyp zoomer mot midten mellom fingrene, og følger fingrene sideveis
      const nv = zoomAbout({ scale: gest.sc, cu: gest.cu, cv: gest.cv, oy: view.oy }, W, H, gest.mx, gest.my, gest.sc * d / gest.d);
      view.scale = nv.scale; view.cu = nv.cu - (mx - gest.mx) / nv.scale; view.cv = nv.cv + (my - gest.my) / nv.scale;
      const part = sel && B.placed.find((z) => z.id === sel);
      if (part && gest.rot != null) { const da = a - gest.a; if (Math.abs(da) > 0.12 || gest.twisted) { if (!gest.twisted) { gest.twisted = true; gest.hist = true; } part.rot = twistRot(gest.rot, gest.a, a); } }
      return;
    }
    if (bux.on() && bux.move(e)) return;
    if (grid.on() && grid.move(e)) return;
    if (drag && e.pointerId === drag.pid) {
      const r = loc(e), w = toWorld(view, W, H, r.x, r.y); drag.x = r.x; drag.y = r.y; drag.part.u = w.u + drag.ox; drag.part.v = w.v + drag.oy;
    } else if (gest?.kind === 'pan' && ptrs.has(e.pointerId) && ptrs.size === 1) {
      const r = loc(e);
      if (gest.sim && cam && !cam.taken) { if (!isTakeMove(r.x - gest.x, r.y - gest.y)) return; cam2Take('dra'); gest.x = r.x; gest.y = r.y; gest.cu = view.cu; gest.cv = view.cv; gest.moved = true; return; }   // R338: draget tar over filmkameraet fra bildet slik det er nå (ingen hopp)
      if (Math.hypot(r.x - gest.x, r.y - gest.y) > 8) gest.moved = true; view.cu = gest.cu - (r.x - gest.x) / view.scale; view.cv = gest.cv + (r.y - gest.y) / view.scale;
    }
  });
  function up(e) {
    if (!active) return; uncap(e.pointerId); ptrs.delete(e.pointerId); c3v.up(e.pointerId); syncSnap(getB(active));
    if (bux.on() && bux.up(e)) return;
    if (grid.on() && grid.up(e)) return;
    if (gest?.kind === 'two' && ptrs.size < 2) {
      if (gest.twisted) { const B = getB(active), p = B.placed.find((z) => z.id === sel); if (p) { const r = p.rot; p.rot = gest.rot; place(B, p.id, p.u, p.v, r); logEv('bygg', `vri ${p.id}`); onChange?.(); } }
      gest = null;
    }
    if (drag && e.pointerId === drag.pid) {
      const B = getB(active), tr = tray.getBoundingClientRect(), over = drag.y > tr.top - root.getBoundingClientRect().top;
      const ex = B.placed.find((p) => p.id === drag.id), tapped = isTap(drag.x0, drag.y0, drag.x, drag.y);
      if (drag.fromTray && !ex && tapped && !sim) { trayTap(B, drag.id); drag = null; trayRender(); return; }   // R110: kort trykk på brikke i delebrettet legger delen ut og velger den
      guideDrop(active, over);
      if (over) { if (ex) { remove(B, drag.id); logEv('bygg', `tilbake i brettet ${drag.id}`); onChange?.(); } sel = null; }
      else {
        const moved = ex ? !tapped && Math.hypot(drag.part.u - drag.before.u, drag.part.v - drag.before.v) > 0.05 : true;
        if (ex && tapped) { const ta = tapAction({ sel: drag.wasSel, hits: drag.hits }); if (ta.kind === 'select') { sel = ta.id; selLink = null; if (ta.id !== drag.id) raise(B, ta.id); if (ta.log) logEv('bygg', ta.log); buzz?.(5); } }   // R110: trykk på del velger den (igjen: delen under)
        if (ex && !moved && getDbl()) lastTap = { t: e.timeStamp || performance.now(), x: drag.x, y: drag.y };   // R44: trykk på en del teller som første trykk i et dobbelttrykk
        if (moved) { const p = place(B, drag.id, drag.part.u, drag.part.v, drag.part.rot); logEv('bygg', `${drag.fromTray ? 'plasser' : 'flytt'} ${drag.id} (${p.type}) ${p.snapTo ? 'lego-klikk mot ' + p.snapTo : p.anchored ? 'festet' : 'rutenett'}`); buzz?.(p.snapTo ? 14 : 8); audio?.bplace?.(p.type); if (isToy(p.type) && (drag.fromTray || p.snapTo)) toast(T('build.snd.' + p.type)); if (drag.fromTray && partType(p.type).pivot && getSeeHint() && !seeShown) { seeShown = true; toast(T('build.seesawHint')); } onChange?.(); }
      }
      drag = null; trayRender();
    }
    if (ptrs.size === 0 && gest?.kind === 'pan') { if (bux.on() && !sim) { if (!gest.moved) bux.tap(gest.x, gest.y, e.timeStamp || performance.now()); grid.release(); } else if (grid.on() && !sim) { if (!gest.moved) grid.tapPoint(gest.x, gest.y); grid.release(); } else if (!gest.moved && getDbl()) lastTap = { t: e.timeStamp || performance.now(), x: gest.x, y: gest.y }; gest = null; }
  }
  addEventListener('pointerup', up);
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, (e) => { if (e.pointerId === holdId) { holdZ = null; holdId = null; } });   // R292: slipp = vanlig fart
  addEventListener('blur', () => { holdZ = null; holdId = null; });
  // R109: avbrutt berøring (iOS sender pointercancel/touchcancel ved systemgester), mistet capture og blur: delen plasseres ikke, ingenting henger, valgt del beholdes
  addEventListener('pointercancel', (e) => { if (!active) return; ptrs.delete(e.pointerId); c3v.up(e.pointerId); touchReset('cancel', e); });
  addEventListener('touchcancel', () => touchReset('cancel', null), { passive: true });
  addEventListener('lostpointercapture', (e) => { if (!active || e.target !== cv) return; capIds.delete(e.pointerId); if ((drag && drag.pid === e.pointerId) || (gest && ptrs.size <= 1 && gest.kind === 'two')) touchReset('lost', e); });
  addEventListener('blur', () => touchReset('blur', null));
  // R154: hengende berøring: når alle fingre er løftet (touchend uten flere touches) og noe likevel henger (stav-dra, pointer capture, to-finger-gest), nullstilles det, så ⚑, ←, ⋯ og PRØV alltid svarer
  const staleNow = () => [...hanging({ drag, gest, ptrs: ptrs.size, capture: capIds.size > 0 }), ...(bux.dragging || grid.moving ? ['rutenett'] : [])];
  const heal = (why) => { const h = staleNow(); if (!active || !h.length) return false; touchReset('blur', null); bux.cancel(); grid.cancel(); uncap(null); logEv('bygg', `R154: hengende berøring ryddet (${why}: ${h.join(', ')})`); return true; };
  let touchesNow = 0;   // fingre som faktisk er nede (touch-hendelsene er fasit); en ny berøring som har startet siden touchend skal aldri ryddes bort
  for (const ev of ['touchstart', 'touchmove']) addEventListener(ev, (e) => { touchesNow = e.touches ? e.touches.length : 0; }, { passive: true, capture: true });
  addEventListener('touchend', (e) => { touchesNow = e.touches ? e.touches.length : 0; if (touchesNow) return; setTimeout(() => { if (!touchesNow) heal('touchend'); }, 150); }, { passive: true });
  root.addEventListener('pointerdown', (e) => { if (e.target.closest?.('button') && staleNow().length && ptrs.size <= 1 && !ptrs.has(e.pointerId)) heal('knapp'); }, true);   // en knapp trykkes mens en gammel berøring henger: ryddes først
  document.addEventListener?.('visibilitychange', () => { if (document.hidden) touchReset('blur', null); });
  { const qb = document.getElementById?.('qbtn');   // R109: ⚑ avbryter alltid pågående dra, og virker også om nettleseren ikke sender klikk etter et trykk (iOS)
    if (qb) {
      let qClick = 0; qb.addEventListener('click', () => { qClick = performance.now(); }, true);
      qb.addEventListener('pointerdown', () => { if (!active) return; touchReset('flag', null); if (!flagLogged) { flagLogged = true; logEv('bygg', '⚑ trykket i byggeskjermen'); } }, true);
      qb.addEventListener('pointerup', () => { if (!active) return; const t0 = performance.now(); setTimeout(() => { if (active && qClick < t0) { logEv('bygg', '⚑ klikk uteble, åpnet via slipp'); qb.click(); } }, 350); }, true);
    } }
  cv.addEventListener('wheel', (e) => { if (!active) return; e.preventDefault(); const r = loc(e); view = zoomAbout(view, W, H, r.x, r.y, view.scale * (e.deltaY < 0 ? 1.12 : 1 / 1.12)); }, { passive: false });

  // ---- R67: Bygglab: velg sted (◀ ▶), nullstill sted/alle, oppgavetekst, målflagg ----
  nameBind(root, () => { if (!active) return; const n = curName(); logEv('bygg', `navnemerke trykket: ${n.line}`); if (onNameTap) onNameTap(n); });   // R241: trykk på navnet åpner ⚑ MELD med navnet
  const labInfo = () => labInfoOf(active, labSites);
  function curName() {   // R241: «8/15 Materialer» for stedet som er oppe (Bygglab: sted n av 15; vanlige brett: stedets plass i brettet og navnet fra brettet)
    if (!active) return nameInfo({});
    const li = lab ? labInfo() : null;
    return nameInfo({ n: verk ? 0 : li ? li.n : sites.indexOf(active) + 1, of: li ? li.of : sites.length, name: (verk?.pauseOn ? '☕ ' : '') + (verk?.task ? verk.taskName() : lab ? labNm(active) : (active.label || active.id)), id: active.id, levelId });
  }
  function labNm(s) { return T(labNameKey(s)); }
  function labLine() {   // oppgaven for stedet som hint-tekst: «Sted 3/8: Fagverk — bygg en bro av trekanter» (✓ når «Tåler X»-målet er nådd)
    const i = labInfo(), ok = i.cap && capRes && capRes.n >= i.cap ? ' ✓' : '';
    if (verk) return verk.task ? verk.taskSay() : T('verk.line', { gap: labNm(active) });
    return T('lab.line', { n: i.n, of: i.of, name: labNm(active), task: (storyNow() ? storyTask(T, active.lab.story, T(labTaskKey(active), { n: i.cap })) : T(labTaskKey(active), { n: i.cap })) }) + ok;
  }
  // R126: runde 2: når oppdraget er bestått i rutenett-modus: ekstra stjerner (billigst, lettest, smule) og beste-liste, lagret i tlm.best2
  function r2Win(gst) {
    winR2 = null; const b = getB(active); if (costOff() || !getStars2() || !gst || !isGrid(b)) return;
    const ev = r2Eval({ site: active, levelId, placed: b.placed, links: b.links, extra: xtra(b), passed: true }); if (!ev) return;
    const rec = r2Record(st0, levelId, active.id, ev, { cost: ev.m.cost, weight: ev.m.weight, parts: ev.m.parts, stars: winRes ? winRes.stars : 0, v: getVersion() }); winR2 = { ev, rec };
    logEv('bygg', `runde 2 ${active.id}: ${ev.got.length ? ev.got.join('+') : 'ingen ekstra'} (kostnad ${ev.m.cost}, vekt ${ev.m.weight}, ${ev.m.parts} deler)${rec.newGot.length ? ', nye: ' + rec.newGot.join('+') : ''}${rec.rank ? ', beste-liste plass ' + rec.rank : ''}`);
    labUI();
  }
  const r2Tag = () => { if (!getStars2() || !active) return ''; const T0 = r2Targets(active, levelId); return T0 ? r2BarText(T, r2Read(st0, levelId, active.id).got.length, T0.bonus ? 3 : 2) : ''; };
  function labUI() { if (lab && active) labSync(root, T, { ...labInfo(), mats: !!mcourse }, labNm(active), lab.reached.has(active.id), r2Tag()); }
  function labGo(dir) {
    if (!lab || !active) return false;
    const next = labStepSite(labSites, active.id, dir); if (!next || next === active) return false;
    return siteGoTo(next);
  }
  function siteGoTo(next) {   // R107: felles for ◀ ▶ i ⋯-arket, ▶ i topplinjen og NESTE STED i resultatkortet; bygget på stedet du forlater beholdes
    if (!active || !next || next === active) return false;
    stopSim('sted');
    const B = getB(active);
    staleSync(true); if (committed.has(active.id)) keepOldBridge(B); if (committed.has(active.id) && committed.get(active.id) !== sigOf(B)) { uncommitWorld(active, 'endret uten ny prøve'); solved.delete(active.id); }
    closeModal(); selLink = null; sel = null; drag = null; gest = null; ptrs.clear(); lastTap = null; zoomMsg = ''; grid.reset();
    lhOpen = false; lhHi = -1; lhPc = false; active = next; getB(next).snap = getSnap(); size(); view = fitNow(); hint = ''; if (lab) lab.moved = true;
    bux.reset(); how.reset(); trh.reset(); swp.reset(); bn.reset(); buxEnter(); labels(); trayRender();
    if (lab) { const i = labInfo(); logEv('bygglab', `sted ${i.n}/${i.of} (${i.key})`); } else logEv('bygg', `sted ${next.id}`);
    mcourse?.enter(); kundeOpen(next.id); onChange?.(); return true;
  }
  function labReset(s, why) {
    const b = getB(s), had = !!(b.placed.length || b.links.length || committed.has(s.id) || solved.has(s.id) || lab.reached.has(s.id) || passedL.has(s.id) || recs.has(s.id));
    if (active === s) stopSim('nullstill');
    uncommitWorld(s, 'nullstilt'); gridWipe(b); if (active === s) grid.reset(); solved.delete(s.id); passedL.delete(s.id); recs.delete(s.id); lab.reached.delete(s.id); loadSel.delete(s.id);
    if (active === s) { sel = null; selLink = null; drag = null; bux.reset(); how.reset(); trh.reset(); swp.reset(); buxEnter(); labels(); trayRender(); labUI(); }   // R105: nullstilling setter stedet tilbake til klassisk modus (gridWipe): gå inn i den nye byggeskjermen igjen
    logEv('bygglab', `nullstilt ${s.id} (${why})`); onChange?.(); return had;
  }
  function labResetAll() { if (!lab) return false; for (const s of labSites) labReset(s, 'alle'); logEv('bygglab', 'alle steder nullstilt'); toast(T('lab.allReset')); return true; }
  // R423: hopp til første «Nye gap»-sted som ikke er bestått (de er åpne med en gang), eller tilbake til første åpne sted i hovedrekka som ikke er bestått
  function labGap() { if (!lab || !active) return false; const want = !active.lab.free, row = labSites.filter((s) => !!s.lab.free === want), next = row.find((s) => !gPass().has(s.id)) || row[0]; return next ? siteGoTo(next) : false; }
  const labAct = { gap: () => { if (mcourse) { mcourse.toggle(true); return true; } return labGap(); }, prev: () => labGo(-1), next: () => labGo(1), site: () => { if (active && labReset(active, 'knapp') !== undefined) toast(T('lab.siteReset', { n: labInfo().n })); }, all: () => labResetAll() };

  // ---- knapper ----
  const act = {
    back: () => { if (sim) stopSim('tilbake'); else close('tilbake'); },
    menu: () => { onMenu?.(); },
    settings: () => { logEv('bygg', 'innstillinger åpnet fra byggeskjermen'); onSettings?.(); },   // R259: ⚙ fra ⋯-menyen
    gguide: () => { if (active && !sim) gguide.show('knapp'); },
    undo: () => { const B = getB(active); if (gUndo(B)) { grid.clearSel(); logEv('bygg', 'angre'); audio?.bpop?.(); sel = null; trayRender(); onChange?.(); } },
    reset: () => { const B = getB(active); if (isGrid(B) ? gReset(B) : reset(B)) { grid.clearSel(); logEv('bygg', 'nullstill'); audio?.bpop?.(); sel = null; trayRender(); onChange?.(); } },
    clearAll: () => {   // R239: tøm hele byggingen på stedet (rutenett og klassisk); ANGRE får den tilbake i ett trinn; oppdrag, stjerner og beste poeng står igjen
      const B = active ? getB(active) : null; if (!B || !hasBuilt(B)) return false; const note = clearLog(B);
      resetRunState('slett alt'); const ok = isGrid(B) ? gReset(B) : reset(B); if (!ok) return false;
      grid.clearSel(); sel = null; selLink = null; drag = null; logEv('bygg', 'slett alt'); logEv('bygg', note); audio?.bpop?.(); trayRender(); labels(); staleSync(true); onChange?.(); toast(T('clr.done')); return true;
    },
    try: () => (sim ? stopSim('stopp') : startSim()),
    role: () => roleToggle(),   // R157: GULV / BJELKE for det valgte
    rotl: () => rot(ROT_STEP), rotr: () => rot(-ROT_STEP),   // R30: ↺ dreier mot klokka (positiv vinkel i sideriss med v oppover), ↻ med klokka
    snap: () => { setSnap(!getSnap()); const B = getB(active); B.snap = getSnap(); labels(); logEv('bygg', `snapping ${getSnap() ? 'på' : 'av'}`); },
    del: () => { const B = getB(active); if (isGrid(B)) { grid.del(); return; } if (selLink && removeLink(B, selLink)) { logEv('bygg', `fjernet ${selLink}`); audio?.bpop?.(); selLink = null; onChange?.(); } else if (sel && remove(B, sel)) { logEv('bygg', `tilbake i brettet ${sel}`); audio?.bpop?.(); sel = null; trayRender(); onChange?.(); } },
  };
  function rot(d) { const B = getB(active); if (sel && rotate(B, sel, d)) { logEv('bygg', `roter ${sel}`); onChange?.(); } }
  root.addEventListener('click', (e) => { const gs = e.target.closest?.('button')?.dataset.gs; if (gs && active && sim && grid.on() && !simDone) { gSpeed = grid.setSpeed(gs); return; } const gm = e.target.closest?.('button')?.dataset.g; if (gm && active && !sim) { grid.setMat(gm); return; } const lb = e.target.closest?.('button')?.dataset.lb; if (lb && lab && active && labAct[lb]) { labAct[lb](); return; } const l = e.target.closest?.('button')?.dataset.l; if (l && active && !sim && loadList().includes(l)) { loadSel.set(active.id, l); logEv('bygg', `last valgt: ${l}`); loadsRender(); return; } const sh = e.target.closest?.('button')?.dataset.s; if (sh && active && shareAct[sh]) { shareAct[sh](); return; } const a = e.target.closest?.('button')?.dataset.a; if (a && act[a]) act[a](); });
  enterBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); open(); });
  addEventListener('keydown', (e) => {
    if (e.target?.tagName === 'INPUT' || e.target?.tagName === 'TEXTAREA') return;   // R71: skriving i ⚑-boksen skal ikke trigge byggetaster
    if (active && wtr) { e.preventDefault(); e.stopImmediatePropagation(); return; }   // R305: tastene venter til overgangen er ferdig
    if (active) {
      if (e.code === 'Escape' || e.code === 'KeyB') { e.preventDefault(); close('tast'); }
      else if (e.code === 'Equal' || e.code === 'NumpadAdd') zoomAct.in(); else if (e.code === 'Minus' || e.code === 'NumpadSubtract') zoomAct.out(); else if (e.code === 'Digit0' || e.code === 'Numpad0') zoomAct.fit(); else if (e.code === 'KeyZ') act.undo(); else if (e.code === 'KeyQ') rot(-ROT_STEP); else if (e.code === 'KeyR' || e.code === 'KeyE') rot(ROT_STEP); else if (e.code === 'Delete' || e.code === 'Backspace') act.del();
      e.stopImmediatePropagation(); return;
    }
    if (e.code === 'KeyB' && !e.repeat && !e.ctrlKey && !e.metaKey) open();
  }, true);

  // ---- PRØV (R25) ----
  function starsNow() { try { return sfor(active, getB(active)).stars; } catch { return 1; } }   // R99: melodien følger antall stjerner
  // R300: filmatisk gange (prøve): kameraet bytter bilde mens tiny går. Alle brobrett (R317), valget «Filmkamera».
  let cam = null, camFirst = null, camRuns = 0, camNB = 0, camDoneT = 0, camBase = null;   // R338: camBase = byggeskjermens bilde fra før en overtakelse (filmen bruker det igjen ved neste PRØV)
  // round = sann for en ny sekkrunde (R277): har spilleren tatt over, styrer filmkameraet ikke denne runden heller (R338)
  function camStart(round = false) {
    const seen = round && view ? { ...view } : null;   // R353: ny runde: filmen fortsetter fra bildet som vises (ingen hopp)
    const was = ctk.taken, drive = ctk.start(round); if (!round && was) logEv('bygg', againLine(active?.id));
    camStop(); c3Start(round);   // R327: 3D-filmkamera (eget valg, uavhengig av 2D-filmkameraet)
    const kb = camBase && active && camBase.id === active.id ? camBase.v : null; camBase = null;
    if (!active || !view || !cineOn({ on: getCine(), site: active })) return;   // R317: alle brobrett
    const S = active, dir = (S.goal?.u ?? 1) >= (S.start?.u ?? 0) ? 1 : -1;
    cam = createCineCam({ base: kb ? { ...kb } : { ...view }, from: kb ? { ...view } : seen, start: wz || swing?.on ? 'wide' : null,   /* R353: hele broen mens stjernen flyr tilbake */   /* R338: etter en overtakelse glir filmen fra bildet spilleren satte (ingen hopp) */ dir, seed: 7 + 31 * ++camRuns, prevFirst: camFirst, mid: Number.isFinite(S.start?.u) && Number.isFinite(S.goal?.u) ? (S.start.u + S.goal.u) / 2 : null }); camFirst = cam.first; camNB = 0; camDoneT = 0; camFaceLast = null; camEndT = null;
    if (!drive) cam.take(ctk.taken, view);   // R338: sekkrunde etter en overtakelse: bildet står der spilleren satte det
  }
  function camStop() {
    if (!cam) return; logEv('bygg', `R300 filmkamera ${active?.id || ''}${lab ? '' : ` (brobrett ${levelId}, R317)`}: ${cam.list.join(' → ')}${cam.slows ? ' (sakte film midt på)' : ''}${cam.taken ? `, spilleren tok over (${cam.taken})` : ''}`);
    if (cam.taken && active) camBase = { id: active.id, v: { ...cam.base } }; else view = { ...cam.base };   // R338: tatt over: bildet blir der spilleren satte det (ingen hopp tilbake)
    cam = null;
  }
  // R338: dra (én finger) eller klyp (to) i byggeskjermens filmkamera under PRØV. Sann = berøringen styrer bildet (ellers som før)
  const cam2Touch = () => !!sim && !!cam && !c3v.active && (!simDone || camDoneT <= 2 || !!cam.taken) && takeAllowed({ on: camTakeOn() || !!cam.taken, film: true, sim: true, replay: replaying });
  function cam2Take(kind) { if (!cam || cam.taken) return false; cam.take(kind, view); onCamTake(kind, '2d'); return true; }
  let camFaceLast = null, camEndT = null;
  const camHold = () => { if (!cam || replaying) return false; if (camEndT === null) camEndT = tNow; return tNow - camEndT < (wzNext() ? WIZ.holdT : CINE2.holdT); };
  function camFace(size, parts) {   // R301: ansiktet til tiny følger filmkameraet (spent, sjokkert, jubel)
    if (!cam || !sim) return {}; const f = cam.face({ won: sim.state.state === 'won' && !sack.done?.broke, lost: sim.state.state === 'lost' || !!sack.done?.broke, size, stress: maxStress(parts || []) });
    if (f.face !== camFaceLast) { camFaceLast = f.face; if (f.face !== 'calm' && f.face !== 'tense') logEv('bygg', `R301 ansikt ${active?.id || ''}: ${f.face === 'shock' ? 'sjokkert' : 'jubel'}`); }
    return f;
  }
  function camStep(dt) {
    if (!cam || !sim || !active) return; camDoneT = simDone ? camDoneT + dt : 0; if (camDoneT > 2) return;   // ferdig: hele broen, så kan du zoome selv igjen
    const f = wzFig2() || sim.pose().figure || null, S = active, low = Math.min(S.start?.v ?? 0, S.goal?.v ?? 0) - 1;
    const broke = simBreaks.length > camNB; camNB = simBreaks.length;
    const nv = cam.step(dt, { fig: f ? { u: f.u, v: f.v } : null, done: simDone, broke, fell: (!!f && f.v < low) || sim.state.state === 'lost', won: sim.state.state === 'won', fly: !!(wz && wz.b && wz.t < WIZ.cast + WIZ.fly * 0.45) /* hele broen til stjernen er over midten, så følges den ned til start */ }); if (!cam.taken) view = nv; if (!cam.taken) view = wzWide(nv, dt);   // R436: plass til trollmannen ved siden av målet   // R338: tatt over: spilleren styrer bildet
  }
  // R327: 3D-filmkamera. Starter med PRØV (og fortsetter i sekkrundene), glir tilbake til byggeskjermen når prøven er ferdig eller stoppet.
  let c3NB = 0, c3EndT = null, c3Pose = null; const c3Cars = [], c3Ip = createIp(), simIp = { n: 0, a: 1 }, c3PoseIp = { n: 0, a: 1 };   // R337: fysikksteg i bildet posen er fra
  const brkSt = { breaks: 0, pauses: 0, lifts2d: 0, logged: true, lifted: false };
  function brkAt(now) { const b = nextBreakAt(breakAt, now, KOLLAPS.on ? KOLLAPS.cool : BREAK_HOLD + BREAK_SLOW);   /* R354: én myk sakte film per kollaps */ brkSt.breaks++; if (b !== breakAt) brkSt.pauses++; brkSt.logged = false; return b; }   // R337: én pause per bruddkjede
  function brkLog() { if (brkSt.logged || !active) return; brkSt.logged = true; logEv('bygg', brkFlowLog(active.id, { ...brkSt, ...c3v.ipStats })); logEv('bygg', kollapsLog(active.id, { breaks: brkSt.breaks, slows: brkSt.pauses, skipped: blankN })); }   // R331: 3D-tiny mellom fysikkstegene (ingen 0-2-0-steg-hakk i sakte film eller på 120 Hz)
  // R328: lasten med hjul i 3D-filmen. «Tung sekk» (id car) er tiny med sekk (R277): ingen bil, 3D-tiny går med føttene på dekket der hjulene står.
  // Bare en last som er et kjøretøy (c3Load = 'vehicle') tegnes som kasse med hjul, og da står ingen tiny oppå.
  function c3Car(f, fi, cp, sz, parts, wk = null) {
    if (c3Load(f.load) === 'vehicle') { c3Cars.push(cp); if (fi === 0 && heroFig?.car) heroFig = null; return; }
    if (fi !== 0) return;
    const ft = wheelFeet(cp), cf = camFace(sz, parts); if (!ft) return;
    heroFig = { sim, u: ft.u + c3Ip.du, v: ft.v + c3Ip.dv, r: 0, lean: wk?.lean || 0, t: wk?.t ?? ft.u, supported: !!f.supported, gait: wk?.gait || null,   /* R331: ganglaget (R320) også for Tung sekk i 3D */ vx: f.vx || 0, vy: f.vy || 0, size: sz, state: sim.state.state, done: simDone, face: cf.face || '', simT: sim.t, car: true };
  }
  // R350: det som ligger under byggestedet (gulvet i rommet, eller en ting under kløften), i verden. 3D-tiny og bitene i 3D-broen går aldri under det.
  let gnd3 = null, gnd3Key = '', gnd3Sim = null;
  const floorTop = () => Math.max(0, ...(LEVEL.boxes || []).filter((b) => b.type === 'floor' && b.max).map((b) => b.max[1]));
  const gndOf = (S) => { if (!S) return null; const k = `${S.id}|${(LEVEL.boxes || []).length}`; if (gnd3Key !== k) { gnd3Key = k; gnd3 = groundUnder(S, LEVEL.boxes, floorTop()); } return gnd3; };
  function floorFig(S) {
    if (!S || !heroFig || heroFig.sim !== sim) return;
    const r = heroFig.r || 0, fo = feetOn(gndOf(S), (S.x || 0) + heroFig.u, (S.y || 0) + heroFig.v - r); if (!fo.landed) return;
    heroFig.v = fo.y - (S.y || 0) + r; heroFig.supported = true; heroFig.vy = 0; heroFig.floor = true;
    if (gnd3Sim !== sim) { gnd3Sim = sim; logEv('bygg', floorLine(S.id, 'tiny')); }
  }
  const c3Mode = () => { try { return getCine3d() || 'on'; } catch { return 'on'; } };
  function c3Start(round = false) {
    c3NB = 0; c3EndT = null; c3Pose = null; if (!active || replaying) return;
    if (!cine3dOn({ mode: c3Mode(), site: active, world: inWorld(), hero: !!getHero3d(), replay: replaying, load: simLoad }))   /* R328: kolonnen (flere tiny) blir i byggeskjermen */ { if (c3v.on) c3v.finish('av'); return; }
    const S = active, dir = (S.goal?.u ?? 1) >= (S.start?.u ?? 0) ? 1 : -1, u0 = siteStart(S).u, u1 = siteGoal(S).u;
    const span = { x0: S.x + Math.min(u0, u1), x1: S.x + Math.max(u0, u1), y: S.y + Math.max(S.start?.v ?? 0, S.goal?.v ?? 0) }, hz = (S.z || 0) + 1;
    const boxes = (LEVEL.boxes || []).filter((b) => !b.built && b.type !== 'floor' && b.min && b.max && !(b.min[2] > hz));   // møbler og vegger som kan stå i veien (det som ligger helt foran byggeflaten er skjult i Bygg i verden)
    const floorY = Math.max(0, ...(LEVEL.boxes || []).filter((b) => b.type === 'floor').map((b) => b.max[1]));
    const env = { site: { x: S.x, y: S.y, z: S.z || 0, w: S.w, h: S.h, d: worldMeshDepth(S) + 0.04, drop: S.drop }, span, room: LEVEL.room || null, floorY, boxes, aspect: W / Math.max(1, H), mid: (span.x0 + span.x1) / 2, side: -1 };   // side −1: de nære bildene tas fra baksiden (bjelkene/fagverket står i stripa mot byggekameraet, showWorld)
    if (!round) { c3T0 = tNow; blankN = 0; }
    c3v.begin({ site: S, dir, env, hideGroup: worldMeshes.get(S.id) || null, round });   // R338: en sekkrunde fortsetter samme film (og overtakelsen); ny PRØV = filmen igjen
  }
  const c3Fig = () => (active && sim && heroFig && heroFig.sim === sim ? c3HeroPos(active, heroFig) : null);
  const c3Hold = () => { if (!c3v.active || replaying) return false; if (c3EndT === null) c3EndT = tNow; return tNow - c3EndT < (wzNext() ? WIZ.holdT : CINE3D.holdT); };   // pause med jubel eller sjokk før neste runde eller resultatet
  function c3Step(dt) {
    if (!c3v.on) return;
    if (c3v.active && (!sim || simDone || replaying || !active)) c3v.finish(!sim ? 'stopp' : 'ferdig');
    let fig = null, done = false, broke = false, fell = false, won = false, stress = 0;
    if (sim && active && !replaying) {
      const f = heroFig && heroFig.sim === sim ? heroFig : sim.pose().figure, S = active, low = Math.min(S.start?.v ?? 0, S.goal?.v ?? 0) - 1;
      fig = f ? c3HeroPos(S, f) : null; if (fig) fig[1] = feetOn(gndOf(S), fig[0], fig[1]).y; const st = sim.state.state; done = st !== 'run'; won = st === 'won'; fell = (!!f && f.v < low) || st === 'lost';
      broke = simBreaks.length > c3NB; c3NB = simBreaks.length; stress = c3Pose ? maxStress(c3Pose.parts || []) : 0;
      if (fig && heroFig && heroFig.sim === sim) heroFig.wz = wz ? wizTiny(wz.t) : null;   // R353: 3D-tiny krymper og spretter ut (main.js)
    }
    c3v.frame(dt, { wiz: wzHere() && !wz, wizAt: wzSp && active && wzSp.id === active.id ? wzSp.p : null, xf: wz && wz.b && fig ? { t: wz.t - WIZ.cast, star: wzStar(), to: wz.b } : null,   /* R353: kameraet følger stjernen tilbake */ pose: c3Pose, cars: c3Cars, pass: simPass, depth: active ? worldMeshDepth(active) : 4, fig, done, broke, fell, won, stress, hide: active ? worldMeshes.get(active.id) || null : null, ip: c3PoseIp, strain: STRAIN.on ? { spots: strainNow, bangs: bangNow, bits: strain.count ? strain.bits() : null } : null, ground: active ? gndOf(active) : null, hoist: sim?.state?.hoist || swing ? { on: !!(sim?.state?.hoist?.on || swing?.on), aspect: W / Math.max(1, H) } : null, swing: swing?.on ? swingAt(swing.t) : null });   // R350: bitene lander på gulvet   // R340: samme sprekker, gnister og frynser i 3D, og ingen rødfarge på staven   // R328: et bygg som kommer i verdenen under filmen skjules
  }
  function startSim() {
    if (blk.on()) return false;   // R111: ingen PRØV mens stedet er låst
    const B = getB(active); if (!B.placed.length) { toast(T('build.tryEmpty')); return false; }
    if (ROLEOPT.pass) { const rw = roleWarn(B, active); if (rw.none) { nofloor.show(); buzz?.(12); logEv('bygg', `prøv stoppet ${active.id}: ingen gulvdel (${roleLine(roleStats(B))})`); return false; } const ramps = !isGrid(B) ? classicRamps(B.placed) : []; simRamp = ramps.length > 0; if (ramps.length) logEv('bygg', `varsel før prøven ${active.id}: bratt planke uten valgt rolle (figuren går gjennom): ${ramps.join(', ')}`);   // R218
      if (rw.gaps.length) { toast(T('role.gapHint')); logEv('bygg', `varsel før prøven ${active.id}: ${rw.gaps.length} hull i gulvet, lengste ${Math.max(...rw.gaps.map((g) => g.len)).toFixed(1)}`); } else if (ramps.length) buzz?.(8); } else simRamp = false;   // R157: varsler før prøven; R218: bratt planke
    const so = { strength: getStrength(), load: curLoad(), axial: getAxial(), ...(stageNow() ? { massK: stageNow().massK } : {}) };
    if (isGrid(B) && getDouble() && hasDouble(B) && !layersOf(B) && !startSim.wideLogged) { startSim.wideLogged = true; logEv('bygg', 'bred bro er bare visning'); }
    resetRunState('ny prøve'); let gdef = null; if (isGrid(B)) { const a = gridSimDefAuto(B); gdef = a.def; if (a.passed && !startSim.logged) { startSim.logged = true; logEv('bygg', 'lasten kjører bare på veien: støttestaver stopper den ikke'); } }
    const lay = isGrid(B) && getDouble() ? layersOf(B) : null, wind = isGrid(B) && getDouble() ? windFor(B, stageNow()) : 0; if (lay) gdef = { ...gdef, layers: lay };   // R123: to-lags bygg og sidekraft (build_phys.js createSim2)
    Object.assign(brkSt, { breaks: 0, pauses: 0, lifts2d: 0, logged: true, lifted: false, under2d: null });   // R337
    simPass = new Set(passAny(B)); const sOpts = { short: true /* R470 */, strength: getStrength(), load: curLoad(), walk: true,   /* R292/R294: tiny går (Byggeskolen og alle brobrettene) */ axial: getAxial(), ...(getWheels() ? { wheels: true } : {}), ...(getPunch() ? {} : { punch: false }), ...(wind ? { wind } : {}), ...(stageNow() ? { massK: stageNow().massK } : {}), ...famOpts(active), ...(verk ? { massK: sackK(verk.lv), ...(isGrid(B) ? { ...verk.leap(), ...verk.pause() } : {}) } : {}) }; sim = createSim(isGrid(B) ? gdef : cdef(B), sOpts); simArgs = [isGrid(B) ? gdef : cdef(B), sOpts]; /* R277: samme bygg og valg brukes om igjen i sekk-rundene */ simMassK = simArgs[1].massK ?? 1; { const [d0, o0] = simArgs; slowPre.start(() => createSim(d0, o0)); }   /* R433 */ sack = { lv: 0, done: null, save: null, grid: isGrid(B) };
    famMode = famModeFor(active); famRun = createFamRun(); famSum = null; famWarnLogged = 0;   // R247
    if (lay || wind) logEv('bygg', `dobbel bro prøve (buildwind) ${active.id}: ${lay ? `to plan (${B.rg.dbl.w}, ${B.rg.dbl.brace}), ${lay.braces.length} tverrstag` : 'ett plan'}, vind ${wind || 0}`);
    simLoad = curLoad(); effCache = null; winOver = false; winMat = null; verk?.tryStart(); loadMore = null; replaying = false; winSolved = false; winR2 = null; { const gc = getGhost() ? ghostChoice(recs.get(active.id), sim.pose()) : { rec: null, why: 'av' }; ghostRec = gc.rec; if (gc.why === 'endret') logEv('bygg', 'spøkelse skjult: delene er endret siden forrige prøve'); } recorder = createRecorder(sim, { load: simLoad }); simAcc = 0; simSkip = R346.on ? 1 : 0; simMarks = []; simBreaks = []; simWhy = null; simHelp = null; breakAt = -9; simDone = false; simT0 = tNow; confetti = []; sel = null; selLink = null; drag = null; gest = null; ptrs.clear();
    gPeaks = isGrid(B) ? createPeaks() : null; gSum = null; gSpeed = 'play'; grid.simSync('play', false); bux.onTry(); swp.onTry(); holdZ = null; holdId = null;
    if (!sack.lv) settlePrep(active, B); else settle = null;   // R334: bygget i verden regnes ferdig mens tiny går
    if (sackCapHere() && !getSackAsk()) { sackCapV.show('intro', sackCapText(T, 'intro', { of: SACK.max })); logEv('bygg', sackCapLine(active.id, 'intro', 0, SACK.max)); }   // R351: før første runde: broen prøves flere ganger med tyngre sekk (ingen sperre)
    swingGo(); camStart();   // R300: filmkamera (før return under)
    nofloor.hide(); audio?.bstart?.(); root.classList.add('sim'); labels(); logEv('bygg', `prøv ${active.id}: ${B.placed.length} deler, ${B.links.length} koblinger, last ${simLoad}, modus ${isGrid(B) ? 'rutenett' : 'klassisk'}, byggefysikk ${famMode}${famLike(famMode) ? ` (vekt ${FAM.mass}, nådetid ${FAM.grace} s, brudd ved ${FAM.hard}×, gulv +${Math.round(FAM.floor * 100)} % per støtte)` : ''}${famLike(famMode) && isGrid(B) ? `, stiv fysikk ${STIFF.on ? `på (blyant trykk x${PENCIL.comp}, strekk x${PENCIL.tens}, bøy x${PENCIL.bend}, radbøying ${RUN_BEAM.on ? `tre ${RUN_BEAM.wood} stål ${RUN_BEAM.steel}` : 'av'}, fagverksstaver ${TRUSS_MEMBER.on ? `tre ×${TRUSS_MEMBER.wood} stål ×${TRUSS_MEMBER.steel}` : 'av'})` : 'av'}` : ''}${ghostRec ? ', med spøkelse' : ''}, glass ${loupe.takeShown()} visninger, resultatknapper ${bn.takeUsed()} trykk, roller ${roleLine(roleStats(B))}`); return true;
  }
  const loadThe = (id) => T('build.loadThe.' + id);
  // R277: sekk-stigen. Etter bestått sted kommer figuren igjen med større sekk (samme bygg, tyngre last) til broen ryker eller største sekk er båret.
  // Ekstrarundene rører ikke stjerner, budsjett, rekorder eller opptak: prøven er allerede bokført. Til slutt står resultatet av stedets prøve, pluss sekk-linjen.
  let sack = { lv: 0, done: null, save: null, grid: false }, simArgs = null, simMassK = 1;
  const sackName = (lv) => T('sack.lv.' + lv);
  const sackOffer = () => (sim && simDone && !replaying && sack.offer && sim.state.state === 'won' ? sack.offer : null);   // R405: knappen TYNGRE SEKK på resultatkortet
  // R447: KLIPP: samme tur en gang til (samme bygg og sekk, og fysikken gir samme svar), tatt opp som video. Resultatet av prøven ligger i `clip.keep` og settes tilbake etterpå, så klippet aldri rører stjerner, rekorder, forsøk eller lagring.
  let clip = null; const clipV = getClipSrc && typeof window !== 'undefined' ? createClip({ root, T, toast, logEv, buzz, src: getClipSrc, over: () => (c3v.on ? null : cv), audio: getAudio }) : null;
  const clipOk = () => clipAvail({ type: clipV?.type, world: inWorld(), done: !!sim && simDone, replaying, busy: !!clip, args: !!simArgs });
  function clipStart() {
    if (!clipOk() || !clipV.start()) return false;
    clip = { t: 0, end: 0, keep: { sim, simAcc, simMarks, simDone, simBreaks, simWhy, simHelp, breakAt: -9, gPeaks, gSum, famRun, famSum, recorder, confetti: [] } };
    swingGo(); camStart(); simMarks = []; simBreaks = []; simWhy = null; simHelp = null; breakAt = -9; gPeaks = null; famRun = null; recorder = null; confetti = []; strain.clear(); juice.clear(); sway.clear();
    const o = { ...simArgs[1], massK: simMassK }; sim = createSim(simArgs[0], o); slowPre.start(() => createSim(simArgs[0], o), false); simAcc = 0; simT0 = tNow; simDone = false; gSpeed = 'play'; grid.simSync('play', false); bn.reset(); root.classList.add('sim'); audio?.bstart?.(); labels();
    logEv('bygg', `klipp av ${active.id}: turen spilles på nytt (sekk ${sack.lv || (verk ? verk.lv : 0)})`); return true;
  }
  function clipEnd(show) {
    if (!clip) return; const k = clip.keep; clip = null; clipV.stop(show);
    ({ sim, simAcc, simMarks, simDone, simBreaks, simWhy, simHelp, breakAt, gPeaks, gSum, famRun, famSum, recorder, confetti } = k); grid.simSync('play', true); shareSync(); labels();
  }
  function sackMore() {   // spilleren trykket TYNGRE SEKK: samme bygg, én runde til med tyngre sekk (trollmannen sender tiny tilbake)
    const nx = sackOffer(); if (!nx) return false;
    sack.offer = null; sack.done = null; sack.extra = true; sack.save = { famRun: null, breaks: simBreaks.slice(), marks: simMarks.length }; simDone = false; simAcc = 0; simWhy = null; root.classList.add('sim'); bn.reset(); logEv('bygg', `tyngre sekk valgt ${active.id}: ${sackName(nx)}`);
    return wzGo(nx) || sackStart(nx);
  }
  // R353: trollmannen. wz = { t, lv, a, b, spot, z, side, dir } mens han sender tiny tilbake (fysikken står stille), ellers null. wzIn = hvor langt han er sprettet fram (0..1).
  // Bare når broen holdt og det er en runde til. Tiny flyttes (sackStart) i det han er blitt en stjerne, så ingen ser ham hoppe.
  // R453: svingbroen dreier på plass før Tiny går (fysikken står stille så lenge). Ved PRØV og i klippet, ikke i rundene etterpå: da ligger den alt der. { t, on }
  let swing = null;
  const swingGo = () => { swing = verk && !replaying && isGrid(getB(active)) && verk.swings() ? { t: 0, on: true } : null; if (swing) { labels(); logEv('bygg', `svingbro ${active.id}: dreier på plass`); } };
  function swingStep(dt) {   // sann = fysikken venter
    if (!swing?.on) return false; if (gSpeed === 'pause') return true; const t0 = swing.t; swing.t += dt; if (t0 < SWING.wait && swing.t >= SWING.wait) audio?.bcreak?.(1);
    if (swingAt(swing.t).done) { swing.on = false; audio?.battach?.('hinge'); buzz?.(12); labels(); logEv('bygg', `svingbro ${active.id}: på plass`); } return swing.on;
  }
  let wz = null, wzIn = 0, wzSp = null; const wizV = createWizardView({ THREE, scene });
  const wzNext = () => (WIZ.on && sim && !simDone && !replaying && sim.state.state === 'won' && !getSackAsk() ? sackNext({ on: !!getSack(), lv: sack.lv, won: true, solved: winSolved, over: winOver, replay: replaying, grid: sack.grid }) : null);
  const wzHere = () => !!(WIZ.on && sim && !replaying && sim.state.state === 'won' && (simDone ? sackOffer() : sackNext({ on: !!getSack(), lv: sack.lv, won: true, solved: winSolved, over: winOver, replay: replaying, grid: sack.grid })));   // R436: han spretter fram når broen holder og venter ved «Bestått» til TYNGRE SEKK (eller noe annet) velges
  const wzFeet = () => { const f = sim.pose().figure; return heroFig && heroFig.sim === sim ? c3HeroPos(active, heroFig) : [(active.x || 0) + f.u, (active.y || 0) + f.v - (f.r || 0), active.z || 0]; };
  const wzDir = () => ((active.goal?.u ?? 1) >= (active.start?.u ?? 0) ? 1 : -1), wzCam = () => (c3v.cam()?.side < 0 ? -1 : 1);
  // R471 (fra Rune): trollmannen tryller fram avisen. mg.t = tid siden broen holdt (−1 = ikke i gang); avisen venter til staven er løftet. Et trykk på skjermen hopper rett til avisen.
  const mg = { run: null, t: -1 }, mgWait = () => mg.t >= 0 && mg.t < NEWS.out;
  function mgStep(dt) {
    if (!WIZ.on || wz || !newsOn()) { mg.t = -1; if (!sim) mg.run = null; return false; }
    if (mg.run !== sim) { mg.run = sim; mg.t = 0; } else if (mg.t < 0) mg.t = NEWS.out + 9; else { const a = newsPhase(mg.t); mg.t += dt; const b = newsPhase(mg.t); if (a === 'in' && b !== 'in') audio?.bwizard?.('cast'); if (a === 'cast' && b === 'out') { audio?.bpop?.(); logEv('bygg', `R471 trollmannen tryller fram avisen (${active.id})`); } }
    return true;
  }
  root.addEventListener?.('pointerdown', () => { if (mgWait()) mg.t = NEWS.out + 9; }, true);
  function mgRect() {   // trollmannen på skjermen, så avisen ikke dekker ham
    if (!(mg.t >= 0) || !wzSp || !active || wzSp.id !== active.id || !view) return null; const q = toScreen(view, W, H, wzSp.p[0] - (active.x || 0), wzSp.p[1] - (active.y || 0)), s = view.scale * 0.8;
    return { x0: q.x - 0.6 * s, x1: q.x + 0.75 * s, y0: q.y - 2.3 * s, y1: q.y, tx: q.x + 0.5 * s, ty: q.y - 2 * s };
  }
  function wzGo(lv) {   // sann = trollmannen tar over (ellers starter runden med en gang, som før)
    if (!WIZ.on) return false; /* R361: alle steder med sekkrunder */ const side = wzCam();
    wz = { t: 0, lv, a: wzFeet(), b: null, side, z: side * (worldMeshDepth(active) / 2 + 0.35), dir: wzDir(), n: 0 }; audio?.bwizard?.('cast'); return true;
  }
  function wzStep(dt) {   // hvert bilde, før fysikken
    if (!active || !sim) { wzIn = 0; wizV.frame(dt, null); return; }
    if (wz && gSpeed !== 'pause') {
      wz.t += dt; const { ph } = wizPhase(wz.t);
      if (!wz.b && wz.t >= WIZ.cast) { sackStart(wz.lv); wz.b = wzFeet(); audio?.bwizard?.('fly'); logEv('bygg', wizLine(active.id, wz.lv, { film: c3v.active, taken: !!(c3v.active ? c3v.taken : cam?.taken) })); }
      if (ph === 'pop' && !wz.n) { wz.n = 1; audio?.bpop?.(); buzz?.(10); }
      if (ph === 'done') wz = null;
    }
    const want = wz || wzHere() ? 1 : 0, mgOn = mgStep(dt); wzIn = Math.max(0, Math.min(1, wzIn + (want || mgOn ? dt : -dt) / WIZ.inT));
    if (!(wzIn > 0)) { wizV.frame(dt, null); return; }
    if (!wzSp || wzSp.id !== active.id) wzSp = { id: active.id, p: wizSpot({ ...active, goal: siteGoal(active) }, LEVEL.boxes || [], wzDir()) };
    if (inWorld()) wizV.frame(dt, wzShow()); else wizV.frame(dt, null);
  }
  let wzWk = 0; function wzWide(v, dt) {   // R436: ved «Bestått» trekker bildet seg litt ut, så trollmannen på hylla er med (også på smal mobil)
    wzWk = wzSp && wzSp.id === active.id && (wz ? !wz.b && wzWk > 0 : simDone && (wzHere() || mg.t >= 0)) ? Math.min(1, wzWk + dt / 0.9) : 0; return wzWk > 0 ? wizWide(v, W, { spotU: wzSp.p[0] - (active.x || 0), farU: siteStart(active).u, deckV: active.goal?.v ?? 0, k: wzWk }) : v;
  }
  const wzLook = () => (wzSp && active && wzSp.id === active.id && (wz ? !wz.b : wzHere()) ? wzSp.p : null);   // R374: tiny ser på trollmannen fra han spretter fram til stjernen flyr
  const wzShow = () => ({ spot: wzSp.p, size: Math.max(0, backOut(wzIn)), t: wz ? wz.t : -1, a: wz ? wz.a : null, b: wz ? wz.b : null, z: wz ? wz.z : 0, side: wz ? wz.side : wzCam(), dir: wzDir(), news: wz ? -1 : mg.t });
  const wzQ = [0, 0, 0], wzStar = () => starAt(wz.a, wz.b, wizPhase(wz.t).ph === 'fly' ? wizPhase(wz.t).k : 1, wz.z, wzQ);
  const wzFig2 = () => { if (!wz || !wz.b) return null; const p = wizPhase(wz.t), q = starAt(wz.a, wz.b, p.ph === 'fly' ? Math.min(1, p.k + 0.16) : 1, wz.z, wzQ);   /* litt foran stjernen, så den ikke flyr ut av bildet */ return { u: q[0] - (active.x || 0), v: q[1] - (active.y || 0) - 0.3 }; };   // byggeskjermens filmkamera følger stjernen
  function wzDraw() {   // bare byggeskjermen uten 3D-verdenen
    if (!(wzIn > 0) || inWorld() || !wzSp) return; const X = active.x || 0, Y = active.y || 0; drawWizard2d(g2, wzShow(), (x, y) => toScreen(view, W, H, x - X, y - Y), view.scale, tNow);
  }
  function wzReset() { wz = null; wzIn = 0; mg.t = -1; mg.run = null; wizV.frame(0, null); }
  function drawFig(g, p, r, o) {   // R353: tiny i byggeskjermen: krymper, er borte og spretter ut igjen (føttene står på dekket)
    const q = wz ? wizTiny(wz.t) : null; if (!q) { drawSackFigure(g, p, r, o); return; } if (q.s > 0) drawSackFigure(g, { x: p.x, y: p.y + r - r * q.s - q.lift * view.scale }, r * q.s, o);
  }
  function sackStart(lv) {
    camStart(true);   // R300: ny runde, nye bilder (R338: ikke hvis spilleren har tatt over)
    sack.lv = lv; simMassK = (simArgs[1].massK ?? 1) * sackK(lv); sim = createSim(simArgs[0], { ...simArgs[1], massK: simMassK }); { const d0 = simArgs[0], o0 = { ...simArgs[1], massK: simMassK }; slowPre.start(() => createSim(d0, o0), false); }   /* R433 */ simAcc = 0; simT0 = tNow; effCache = null;
    if (sackCapHere()) { sackCapV.show('next', sackCapText(T, 'next', { lv, name: sackName(lv), of: SACK.max })); logEv('bygg', sackCapLine(active.id, 'next', lv, SACK.max)); } else toast(T('sack.next', { name: sackName(lv) }));   // R351: tydelig overgang, også i 3D-filmen
    audio?.bstart?.(); buzz?.(10); logEv('bygg', `sekk-stige ${active.id}: runde ${lv} av ${SACK.max} (${sackName(lv)}, vekt x${sackK(lv)}, i alt x${+simMassK.toFixed(2)})`); return true;
  }
  // kalles når en runde er ferdig. Sann = en ny runde er startet (prøven fortsetter); usann = prøven avsluttes som vanlig.
  function sackStep() {
    const won = sim.state.state === 'won', nx = sackNext({ on: !!getSack(), lv: sack.lv, won, solved: winSolved, over: winOver, replay: replaying, grid: sack.grid });
    if (!sack.lv) {
      if (sackAsks(getSackAsk(), nx)) { sack.offer = nx; return false; }   // R405: «Bestått» med en gang; resten er spillerens valg
      if (!nx) return false;
      if (recorder) { recs.set(active.id, recorder.finish(sim.state)); logEv('bygg', `opptak lagret: ${recorder.rec.frames.length} steg`); recorder = null; if (winSolved) submitBest(); }   // opptaket er stedets prøve, ikke ekstrarundene
      sack.save = { famRun, breaks: simBreaks.slice(), marks: simMarks.length }; famRun = null; return wzGo(nx) || sackStart(nx);
    }
    if (sackAsks(getSackAsk(), nx)) sack.offer = nx; else if (nx) return wzGo(nx) || sackStart(nx);
    const res = sackResult(sack.lv, won), rec = saveSack(st0, active.id, res.best), b0 = won ? null : simBreaks[0], brk = b0 ? sackBreakInfo(b0, mainAnchors(active), getB(active)?.placed?.find((p) => p.id === b0.id)?.type) : null; sack.done = { ...res, tried: sack.lv, isNew: rec.isNew, record: rec.best, brk };   // R287: hvor den røk
    if (brk) { simMarks.push({ u: brk.u, v: brk.v, t0: tNow, keep: true }); logEv('bygg', `sekk-stige: ${sackName(sack.lv)} brakk ${brk.part === 'rod' ? brk.mat : 'festet'} (${brk.where}) ved ${brk.u.toFixed(1)}${brk.how ? `, ${brk.how}` : ''}${brk.truss ? ', stav i fagverk' : ''}`); }
    logEv('bygg', `sekk-stige ferdig ${active.id}: bar ${res.best} av ${SACK.max} større sekker${res.broke ? `, røk på ${sackName(sack.lv)}` : res.full ? ', bar den største' : ''}${rec.isNew ? ' (ny sekk-rekord)' : ''}`);
    famRun = sack.save.famRun; simBreaks = sack.save.breaks; sack.save = null; sack.lv = 0; sim.state.state = 'won'; sim.state.reason = '';   // stedet ER bestått: resultatet er stedets prøve
    toast(sackLine()); if (res.full) audio?.bstars?.(3); return false;
  }
  const sackWhy = (d) => (d.brk ? ' ' + T('sack.why', { what: d.brk.part === 'rod' ? realMatName(T, d.brk.mat, realNow()) : T('sack.joint'), where: T('sack.at.' + d.brk.where) }) + (d.brk.how ? ' ' + T('sack.how.' + d.brk.how) : '') + ' ' + T(d.brk.truss ? 'sack.tip.truss' : 'sack.tip.' + d.brk.where) : '');   // R287; R335: hvorfor (strekk/trykk/rett rad) og tips for en stav i et fagverk
  const sackLine = () => { const d = sack.done; if (!d) return ''; return (d.full ? T('sack.full', { pips: sackPips(d.best), best: sackName(d.best) }) : !d.broke ? T('sack.held', { best: sackName(d.best), pips: sackPips(d.best) }) : d.best ? T('sack.broke', { best: sackName(d.best), name: sackName(d.tried), pips: sackPips(d.best) }) : T('sack.broke0', { name: sackName(d.tried) })) + sackWhy(d); };
  const sackFell = () => { const d = sack.done, b = d?.brk; return sackFellText(T, d, { name: sackName, what: b ? (b.part === 'rod' ? realMatName(T, b.mat, realNow()) : T('sack.joint')) : '', where: b ? T('sack.at.' + b.where) : '' }); };   // R373
  const sackShort = () => { const d = sack.done; return !d ? '' : d.full ? T('sack.shortFull', { pips: sackPips(d.best), best: sackName(d.best) }) : !d.broke ? T('sack.held', { best: sackName(d.best), pips: sackPips(d.best) }) : (d.best ? T('sack.short', { best: sackName(d.best), pips: sackPips(d.best) }) : T('sack.short0')) + (d.brk ? ' ' + T('sack.whyShort', { name: sackName(d.tried), what: d.brk.part === 'rod' ? realMatName(T, d.brk.mat, realNow()) : T('sack.joint'), where: T('sack.at.' + d.brk.where) }) + (d.brk.truss ? ' ' + T('sack.inTruss') : '') + (d.brk.how ? ' ' + T('sack.how.' + d.brk.how) : '') : ''); };   // R287: hvor den røk står igjen i linja; R335: stav i fagverket, og hvorfor
  const matText = () => verk ? verk.lackText(winMat) : T('mc.' + winMat, { name: labNm(active) });   // R444
  function simText() { if (verk && simDone && !replaying && sim?.state.state === 'won' && !winOver) return verkTitle(); if (isCalmText() && sim && !simDone && !replaying && !sack.lv) return ''; const hw = walkOn() && !simDone && !isCalmText() ? ' ' + T('walk.hold') : ''; if (sack.lv && sim && !simDone) return T('sack.run', { name: sackName(sack.lv), n: sack.lv, of: SACK.max }) + hw; if (hw) return simText0() + hw; if (simDone && sack.done?.broke) return sackFell(); const t = simText0(), l = simDone ? sackShort() : ''; return l ? t + ' ' + l : t; }
  function simText0() {   // R48: teksten nevner lasten som prøves (testfiguren har egne, eldre tekster)
    const L = simLoad !== DEFAULT_LOAD, st = sim.state, nm = loadThe(simLoad);
    if (replaying && !simDone) return T('build.hintReplay');
    if (!simDone && swing?.on) return T('build.hintSwing');   // R453
    if (!simDone && st.hoist?.on) return T('build.hintHoist');   // R443
    if (st.state === 'lost' && st.reason === 'hoist') return T('build.lostHoist');
    if (!simDone) return simRamp ? T('role.rampHint') : L ? T('build.hintRunL', { name: nm }) : T('build.hintRun');
    if (st.state === 'won' && winMat) return matText();
    if (st.state === 'won' && winOver && winRes) return T('gstage.over', { cost: winRes.cost, budget: stageNow()?.budget ?? 0 });
    if (st.state === 'won') return loadMore ? T(loadAuto ? 'build.wonMoreAuto' : 'build.wonMore', { name: nm, next: loadThe(loadMore) }) : (getBudget() && winRes ? wonText() : L ? T('build.wonL', { name: nm }) : T('build.won')) + (storyNow() ? ' ' + T(storyKeys(active.lab.story).win) : '');
    if (st.state === 'lost' && st.reason === 'wind') return T('d25.lostWind');   // R123: sidevind veltet bygget
    return simWhy ? T(simWhy.key) : simMarks.length ? T('build.lostBreak') : st.reason === 'fell' && looseEnd(getB(active))?.whole ? T('build.lostLoose') : st.reason === 'fell' ? (L ? T('build.lostFellL', { name: nm }) : T('build.lostFell')) : (L ? T('build.lostStuckL', { name: nm }) : T('build.lostStuck'));
  }
  // R112: ALL prøvetilstand nullstilles her (sim, opptak, spøkelse, merker, forklaring, resultat, konfetti, toppbelastning, resultatkort); alle veier bruker den
  function resetRunState(why) {
    camStop();   // R300
    sackCapV.hide();   // R351
    kunde.reply = '';   // R454
    slowPre.stop();   // R433
    if (clip) { clip = null; clipV.stop(false); logEv('klipp', `avbrutt: ${why}`); } clipV?.close();   // R447
    wzReset(); swing = null;   // R353, R453
    sack = { lv: 0, done: null, save: null, grid: false }; simMassK = 1;   // R277
    spSnd.reset(); whSnd.reset(); rodSnd.reset(); spLogged.clear();   // R196
    juice.clear(); sway.clear(); juiceLogged = false; swayLogged = false;   // R257
    strain.clear(); bangHold.clear(); bangNow = []; strainNow = []; strainPrev.clear(); strainIds.clear(); strainTop = 0;   // R340, R345
    famRun = null; famSum = null;   // R247
    const stale = staleKeys({ sim, simAcc, simMarks, simDone, simBreaks, simWhy, simHelp, confetti, breakAt, loadMore, winSolved, winOver, replaying, recorder, ghostRec, gPeaks, gSum, gSpeed });
    ({ sim, simAcc, simMarks, simDone, simBreaks, simWhy, simHelp, confetti, breakAt, loadMore, winSolved, winOver, replaying, recorder, ghostRec, gPeaks, gSum, gSpeed } = blankRun());
    root.classList.remove('sim'); bn.reset();
    if (stale.length) logEv('bygg', `prøvetilstand nullstilt: ${why} (${stale.join(', ')})`);
  }
  function stopSim(why) {
    if (!sim) { resetRunState(why); return; } logEv('bygg', `stopp prøve (${why}) etter ${sim.t.toFixed(1)} s`); resetRunState(why); labels(); trayRender();
  }
  // R73: «største belastning» (grid_stress.js): tekst om staven som brakk først, ellers den som var nærmest brudd
  function rodName(id) { const p = getB(active).placed.find((q) => q.id === id), r = p && parseRod(p.type); return r ? `${T('grid.mat.' + r.mat).toLowerCase()} ${dec(+r.len.toFixed(2))}` : id; }
  function peakLine() {
    if (!gSum) return ''; const h = gSum.first, t = gSum.top; if (!h && !t) return '';
    if (h) return T('grid.peak.first', { name: rodName(h.id), mat: T('grid.kind.' + (h.kind || 'trykk')), len: dec((+h.t || 0).toFixed(1)) });
    return T('grid.peak.top', { name: rodName(t.id), mat: T('grid.kind.' + t.kind), n: gPct(t.r) });
  }
  // R74: oppdraget bestått: husk det (neste sted åpnes), logg og si fra
  function stagePass(gst, res) {
    const r = passRecord(st0, levelId, active.id); gPassCache = null; const msg = stagePassMsg({ lab: !!lab || (active.lab?.n || 0) > 0, sites, id: active.id });   // R311: vanlige brett (uten lab.n) sier ikke «alle rutenett-stedene»
    logEv('bygg', `oppdrag bestått ${active.id}: ${res.stars} stjerner, kostnad ${res.cost} av ${gst.budget}, ${res.parts} staver, last ${gst.loads.join('+')}${gst.massK > 1 ? ' x' + gst.massK : ''}${r.first ? ', første gang' : ''}`);
    try { onStagePass(active.id, { first: r.first, stars: res.stars }); } catch { /* R95 */ }
    grid.sync(); if (r.first) { toast(T(msg.key, msg.params)); logEv('bygg', `bestått-melding ${active.id}: ${msg.key}`); }
  }
  // R119: en firkant uten diagonal i rutenett-bygget (hintet «Legg inn en diagonal»); logges én gang per bygg
  let tipSig = '';
  function squareTipNow(B) {
    const on = squareTipShould({ on: getSquareTip(), grid: isGrid(B), G: B.rg }); if (!on) { tipSig = ''; return false; }
    const sg = JSON.stringify(B.rg.rods.map((r) => r.id)); if (sg !== tipSig) { tipSig = sg; logEv('bygg', `hint: firkant uten diagonal (${active?.id})`); }
    return true;
  }
  // R237: poeng for effektiv bygging: regnes én gang per bestått prøve (stjerner, staver spart, største belastning), lagres som beste og logges
  function effNow(gst, B, r) {
    if (effCache) return effCache; if (!hasEff(gst) || !gSum) return null;
    const rods = (gridStats(B) || {}).rods || 0, top = gSum.top ? gSum.top.r : null, sc = effScore({ stars: r.stars, rods, maxRods: gst.maxRods, peak: top }), rec = effRecord(st0, levelId, active.id, sc.points), strain = top === null ? '–' : gPct(top) + ' %';
    effCache = { pts: sc.points, used: rods, max: gst.maxRods, strain, best: rec.improved ? 0 : rec.best, improved: rec.improved };
    logEv('bygg', `poeng ${active.id}: ${sc.points} (${r.stars} stjerner, ${rods} av ${gst.maxRods} staver, belastning ${strain}${rec.improved ? ', ny beste' : ', beste ' + rec.best})`); return effCache;
  }
  function stageState(B) {   // tallene til infokortet (grid_stage.js: stageLines)
    const gst = stageNow(); if (!gst) return null;
    const r = sfor(active, B), req = requiredLoads(lsite()), done = passedOf(active), won = !!sim && simDone && sim.state.state === 'won';
    const passedNow = won && winSolved && !winOver; return { st: gst, cost: r.cost, parts: r.parts, stars: r.stars, next: r.next, over: overBudget(gst, r.cost), on: B.placed.length > 0, ran: !!sim && simDone && !replaying, won, passed: passedNow, eff: passedNow && !replaying && simDone ? effNow(gst, B, r) : null, loadsLeft: req.filter((i) => !done.includes(i)), peak: sim && simDone ? peakLine() : '', done: gPass().has(active.id), note: won && winMat ? matText() : '', tip: squareTipNow(B), r2: getStars2() ? r2Targets(active, levelId) : null, lose: loseKeyFor(B, active) };   // R246: tau i veien forklares ellers R240: lose = tapsmelding fra stedets data
  }
  function peakFinish() {
    gSpeed = 'play'; grid.simSync('play', true);
    if (!gPeaks || replaying) return;
    gSum = peakSummary(gPeaks.peaks, simBreaks.filter((b) => gPeaks.peaks.has(b.id)));
    const h = gSum.first, t = gSum.top; if (!t) return;
    logEv('bygg', `største belastning ${t.id} ${gPct(t.r)} % ${t.kind}${h ? `; brakk først ${h.id} ved ${(+h.t || 0).toFixed(1)} s` : ''}`);
  }
  // R292/R294: føttene på broen, hopp/snubling, skritt i takt med beina, på alle brobrett. I opptak: som før.
  // R388: tiny står oppå dekket han går på, også når en tung bro fjærer opp og fysikken presser ham dypt ned i planken: alt under regner med de løftede føttene
  function walkFig(f, i, sz, gaitOk = true) {
    if (!walkOn()) return { dy: 0, lean: 0, t: f.u };
    if (f.leap !== undefined) return leapFig(walkerOf(i), f);   // R453
    const w = walkerOf(i), ep = endParts(sim.pose().parts), up = rideLift((w.ride ||= createRide()), f.u, f.v - f.r, ep, { skip: simPass });   // ep (R437): plankene helt ut til knutene
    if (simDone && i === 0 && !w.rideLogged) { w.rideLogged = true; if (w.ride.n) logEv('bygg', rideLog(active?.id, w.ride)); }
    const q = walkFig0(up > 0 ? { ...f, v: f.v + up, supported: true, vy: Math.max(0, f.vy || 0) } : f, i, sz, gaitOk, ep), dy = q.dy + up;
    if (q.gait && f.leapAt !== undefined) { const c = leapCrouch(f, w.leapT === undefined ? Infinity : sim.t - w.leapT); if (c > 0) q.gait = { ...q.gait, crouch: Math.max(q.gait.crouch || 0, c) }; }   // R453: sats og landing
    if (q.gait && f.rest !== undefined) { const r = restPose(f.rest, REST); q.gait = { ...q.gait, crouch: Math.max(q.gait.crouch || 0, r.crouch), put: r.put }; }   // R453 PAUSE: ned i knærne, sekken på planken
    return { ...q, dy: dy + rideHold(w.ride, f.v - f.r + dy) };   // og til slutt: glattingen i tegningen holder ham aldri igjen under et dekk som farer opp
  }
  // R453: hoppet ned på en fjærbro tegnes akkurat der fysikken har ham (ellers holdes føttene på broen)
  function leapFig(w, f) {
    w.leapT = w.lt = sim.t; w.dv = w.base = f.v; w.ride = createRide(); w.deck = createDeck(); const gs = (w.gait ||= createGait()); gs.lx = gs.ly = gs.gy = null;
    return { dy: 0, lean: 0, t: legT(f.u), gait: getGait() ? { ...gaitPose(gs, sim.t), hop: f.leap, pull: -1, crouch: 0, deck: 'leap' } : undefined, face: 'cheer' };
  }
  function walkFig0(f, i, sz, gaitOk = true, ep = null) {
    const w = walkerOf(i), t = sim.t, dt = Math.max(0, Math.min(0.1, t - (w.lt ?? t))); w.lt = t;
    const parts0 = sim.pose().parts, parts = ep || parts0, pt = surfTop(f.u, f.v - f.r + 0.1, parts, 0.25), bt = boxTop(f.u, f.v - f.r + 0.1, (w.boxes ||= active ? siteBoxes(active) : [])), top = bt !== null && (pt === null || bt > pt) ? bt : pt, floor = pt === null ? bt : null, fl = plankFloor(f.u, f.v - f.r, parts, { skip: simPass });   // R337: planken føttene er presset ned i
    let dy = feetV(w, f, t, dt, top === null ? -Infinity : top + f.r) - f.v;
    { const d2 = liftFeet(dy, f.v - f.r, fl); if (d2 !== dy) { dy = d2; if (!brkSt.lifted) brkSt.lifts2d++; brkSt.lifted = true; } else brkSt.lifted = false; }   // R337: aldri tegnet med føttene i planken   // R298: aldri tegnet under en stav han er over
    if (!simDone && stepTick(w, f.u, f.supported) && !tenQuiet()) { const p = partUnder(f.u, f.v - f.r + 0.7, parts); audio?.step?.(stepSurf(p ? warnMat(p.type, null) : 'wood'), stepGain(sz), 0); }
    if (!gaitOk || !getGait()) { brkSt.under2d = fl === null ? null : fl - (f.v - f.r + dy); return { dy, lean: leanOf(w, t), t: legT(f.u) }; }
    // R320: gangart etter bratthet (bare tegningen): i en bakke tegnes føttene på planken, og han går tungt eller kryper i stedet for å gli oppover
    const gs = (w.gait ||= createGait()), gu = active?.goal?.u, dir = Number.isFinite(gu) && Math.abs(gu - f.u) > 0.05 ? Math.sign(gu - f.u) : (f.vx || 0) < -0.05 ? -1 : (f.vx || 0) > 0.05 ? 1 : gs.dir;
    const fy = gaitStep(gs, { t, dt, u: f.u, feetY: f.v - f.r, drawnFeet: f.v + dy - f.r, parts, dir, supported: !!f.supported, floor }), gp = gaitPose(gs, t);
    for (const n of gaitNews(gs)) if (!simDone && i === 0) logEv('bygg', gaitLog(active?.id, n));
    // R342: sprekk foran ham (sats og hopp), kant opp (grep og drag), fall (griper etter nærmeste kant, henger, drar seg opp eller slipper)
    const ds = (w.deck ||= createDeck()), dk = deckStep(ds, { goal: gu, same: (e) => !!w.ride && sameDeck(w.ride, e.u, e.v, parts, { skip: simPass }), t, dt, u: f.u, feet: f.v - f.r, drawn: fy, vy: f.vy || 0, supported: !!f.supported, dir, parts: parts0, boxes: (w.boxes ||= active ? siteBoxes(active) : []), skip: simPass });
    for (const e of deckNews(ds)) if (!simDone && i === 0) logEv('bygg', deckLog(active?.id, e));
    if (simDone && !ds.sumLogged && i === 0) { ds.sumLogged = true; logEv('bygg', deckSum(active?.id, ds.stats)); }
    if (gp) gp.top = (x) => treadAt(x, fy + Math.max(-1.5, Math.min(1.5, (x - f.u) * Math.tan(gs.ang))), parts, w.boxes);   // R375: det hender og føtter treffer (3D-tiny)
    const dyG = liftFeet(dk.feet + f.r - f.v, f.v - f.r, fl); brkSt.under2d = fl === null ? null : fl - (f.v - f.r + dyG);
    return { dy: dyG, lean: leanOf(w, t) * (1 - gp.crawl), t: legT(f.u), gait: deckPose(gp, dk), face: dk.face || '', faceK: dk.faceK, hand: dk.hand };   // R337: også gangarten aldri ned i planken
  }
  function drawHold(g2) {   // R292: små piler ved kantene under prøven: hold venstre = saktere, høyre = fortere
    if (!walkOn() || simDone) return; g2.save(); g2.font = '700 13px system-ui, sans-serif'; g2.textBaseline = 'middle'; const y = H * 0.42;
    for (const [z, x, al, txt] of [['slow', 10, 'left', '◀◀ ' + T('walk.slow')], ['fast', W - 10, 'right', T('walk.fast') + ' ▶▶']]) { g2.globalAlpha = holdZ === z ? 0.95 : 0.4; g2.textAlign = al; g2.lineWidth = 3; g2.strokeStyle = 'rgba(0,0,0,.55)'; g2.strokeText(txt, x, y); g2.fillStyle = holdZ === z ? '#ffd23f' : '#fff'; g2.fillText(txt, x, y); }
    g2.restore();
  }
  // R341: spenningslyd. Én tilstand for byggeskjermen; nullstilles når sim-objektet byttes (ny PRØV, sekkrunde, opptak).
  const ten = createTension(), tenOn = () => !!audio && getTension() !== false;
  let tenLogged = null;
  const tenQuiet = () => tenOn() && ten.quiet(tNow);
  function tenPlay(list) {
    for (const x of list) {
      try {
        if (x.snd === 'creak') audio?.btension?.(x.mat, x.k, x.pitch);
        else if (x.snd === 'break') audio?.bbreak?.();
        else if (x.snd === 'hush' && x.dur) { audio?.bhush?.(x.dur); if (active) logEv('bygg', hushLine(active.id, x.dur)); }
        else if (x.snd === 'comic') { audio?.bcomic?.(x.kind, x.delay); if (active) logEv('bygg', comicLine(active.id, x.kind)); }
      } catch { /* lyd skal aldri stoppe prøven */ }
    }
  }
  const tenBreak = () => { if (!tenOn()) { audio?.bbreak?.(); return; } ten.sync(sim); tenPlay(ten.brk(tNow)); };
  const tenLand = (kind) => { if (!tenOn()) return; ten.sync(sim); const x = ten.land(kind); if (x) tenPlay([x]); };
  function tenFrame(ax, creaks) {   // én gang per bilde etter fysikkstegene
    if (!tenOn() || !sim) return; ten.sync(sim);
    if (simDone) { tenPlay(ten.due(tNow)); if (tenLogged !== sim && active) { tenLogged = sim; if (sim.state.state === 'lost' && /^(fell|fall)$/.test(sim.state.reason || '')) tenLand('fall'); logEv('bygg', runLine(active.id, ten.stats)); } return; }
    let a = ax; if (!a && sim.axial) { try { a = sim.axial(); } catch { a = null; } }
    const top = topLoad(a, creaks); tenPlay(ten.feed(tNow, top.r, top.mat));
  }
  function stepSim(dt) {
    if (confetti.length) confetti = confettiStep(confetti, dt);   // R424: egen klokke: før ble bitene hengende i lufta når prøven var ferdig
    if (sim && !replaying && !sack.lv) settleTick();   // R334: forbered bygget i verden litt per bilde
    if (sim && simDone) tenFrame(null, null);   // R341: bruddlyden etter stillheten og loggen kommer også når prøven er ferdig
    if (!sim || simDone) return;
    if (swingStep(dt) || wz) { simAcc = 0; simIp.n = 0; simIp.a = 1; ipStep(c3Ip, 1, sim.figure.x, sim.figure.y, sim.figure.x, sim.figure.y, 1); return; }   // R353: fysikken venter mens trollmannen sender tiny tilbake
    if (simSkip > 0) { simSkip--; return; }   // R346: i bildet der PRØV trykkes (prøven lages, filmen starter) tas ingen fysikksteg; første steg kommer i neste bilde
    const preK = !replaying && getBreakFx() && !getSlow() && gSpeed === 'play' ? slowPre.step(sim.t, dt, simBreaks.length ? tNow - breakAt : NaN) : 1; if (slowPre.used && !slowPre.said) { slowPre.said = true; logEv('bygg', `R433 sakte film før brudd ${active.id}: ${slowPre.brk?.id || ''} ryker ved ${slowPre.brk?.t?.toFixed(1)} s`); } else if (!slowPre.used) slowPre.said = false;   // R433: også farten rett før et brudd
    const spol = gSpeed === 'play' && !!sim.ff?.(); simAcc += dt * (spol ? SHORT.fast : 1) * (getSlow() ? 0.35 : 1) * (walkOn() ? holdK(holdZ) : 1) * (gSpeed === 'slow' ? getGridSlow() : 1) * (gSpeed === 'pause' ? 0 : 1) * slowTempo((KOLLAPS.on ? softTempo : breakTempo)(tNow - breakAt, getBreakFx()), Math.min(preK, cam && !replaying && !c3v.calm ? cam.tempo : 1, c3v.on && !replaying ? c3v.tempo : 1));   /* R337: sakte filmene ganges ikke sammen (laveste gjelder) */   /* R327: 3D-filmkameraets sakte film (ikke dobbelt) */   // R318: filmkameraets sakte film; R73: SLOW og PAUSE (rutenett)
    const ipF = sim.figure, ip0x = ipF ? ipF.x : 0, ip0y = ipF ? ipF.y : 0; let ipN = 0, tAx = null; const tCreaks = [];   // R341: belastningen fra siste steg til spenningslyden   // R331: hvor figuren var før stegene i dette bildet (3D-tiny tegnes mellom fysikkstegene)
    for (let n = 0; simAcc >= DT && n < (spol ? 12 : 6) && !simDone; n++) {
      if (spol && !sim.ff()) { simAcc = Math.min(simAcc, DT); }   // R470: framme ved broen: vanlig fart igjen
      simAcc -= DT; sim.step(); ipN++; if (verk?.task && !replaying && n === 0 && !sim.state.hoist?.on) verk.tryStep(sim.pose().parts);   // R446: hvor mye veien synker
      if (gPeaks && sim.axial && !replaying && !sack.lv) gPeaks.feed((tAx = sim.axial()), sim.t);   // R73: høyeste belastning per stav
      const evs = sim.drain(); recorder?.frame(sim, evs);   // R50: opptak (bare ekte prøver, ikke replay)
      for (const e of evs) {
        if (juice.hit(e, e.type === 'break' ? warnMat(sim.pose().parts.find((q) => q.id === e.id)?.type, null) : warnMat(null, e.kind)) && !juiceLogged) { juiceLogged = true; logEv('bygg', `sammenbrudd vist med risting og flis (${e.type}) på ${active.id}`); }   // R257
        if (e.type === 'break') { simMarks.push({ u: e.u, v: e.v, t0: tNow }); simBreaks.push({ kind: e.mode || (e.run ? 'run' : isGrid(getB(active)) ? 'rod' : 'plank'), id: e.id, t: e.t, u: e.u, v: e.v, ...(e.member ? { member: true } : {}) }); breakAt = brkAt(tNow); logEv('bygg', e.mode ? `${e.mode === 'buckle' ? 'knakk' : e.mode === 'tear' ? 'revnet' : 'knust'} ${e.id} ved ${e.t.toFixed(1)} s (kraft ${e.m} mot grense ${e.cap})${e.member ? ' (stav i fagverk, R335)' : ''}` : `brakk ${e.id} ved ${e.t.toFixed(1)} s${e.punch ? ': lasten presset seg gjennom (for tung for staven)' : e.run ? `: den rette raden bøyde seg for mye (R330, moment ${e.m} mot grense ${e.cap}, rad ${e.L} lang)` : ''}`); tenBreak(); buzz?.(25); }
        else if (e.type === 'bracebreak') { logEv('bygg', `tverrstag røk ${e.id} ved ${e.t.toFixed(1)} s`); tenBreak(); buzz?.(14); }   // R123
        else if (e.type === 'linkbreak') { simMarks.push({ u: e.u, v: e.v, t0: tNow }); simBreaks.push({ kind: e.kind, id: e.id, t: e.t, u: e.u, v: e.v }); breakAt = brkAt(tNow); logEv('bygg', `${e.kind} røk ${e.id} ved ${e.t.toFixed(1)} s${e.punch ? ': lasten presset seg gjennom knutepunktet' : ''}`); tenBreak(); buzz?.(25); }
        else if (e.type === 'warn') { famRun?.feed(e); const wm = warnSound(warnMat(e.mat, e.kind)); if (!(tenOn() && ten.silent(tNow))) { audio?.bwarn?.(wm); if (tenOn()) ten.noise(tNow); }   /* R341: varselet (R247) spilles, men stillheten før bruddlyden måles fra det */ buzz?.(8); if (famWarnLogged++ < 8) logEv('bygg', `varsel ${e.id} (${e.kind}, ${wm}) ved ${e.t.toFixed(1)} s: ${Math.round(e.r * 100)} % av grensen, nådetid ${FAM.grace} s`); }   // R247
        else if (e.type === 'brobrudd') { logEv('bro_brudd', `${e.id} (${e.kind}) nr ${e.n} ved ${e.t.toFixed(2)} s: ${Math.round(e.r * 100)} % av grensen`); }   // R255: ett brudd om gangen
        else if (e.type === 'brofall') { logEv('bro_brudd', `løs del faller som stiv bit: ${e.ids.join(',')} (${e.n} kuler) ved ${e.t.toFixed(2)} s`); }
        else if (e.type === 'held') { famRun?.feed(e); if (famWarnLogged++ < 12) logEv('bygg', `holdt på nådetid ${e.id}: over grensen i ${e.secs.toFixed(2)} s, høyest ${Math.round(e.peak * 100)} %`); }
        else if (e.type === 'yield') logEv('bygg', `${e.id} bøyer seg (seigt materiale gir etter)`);
        else if (e.type === 'creak') { if (tenOn()) tCreaks.push({ stress: e.stress, id: e.id, mat: matOfType(sim.pose().parts.find((q) => q.id === e.id)?.type) }); else audio?.bcreak?.(e.stress); }   // R341: knirket følger høyeste belastning (én stemme)
        else if (e.type === 'hop') { if (walkOn()) { const sz = sackSize(loadParams(simLoad).mass * simMassK, sackSeen()), a = onHop(walkerOf(0), sim.t, sz); if (getGait()) { const w0 = walkerOf(0), f0 = sim.pose().figure; gaitHop((w0.gait ||= createGait()), sim.t, { parts: sim.pose().parts, u: f0.u, feetY: Math.max(f0.v - f0.r, w0.ride?.top ?? -1e9), climb: e.climb || 0 }); const gu0 = active?.goal?.u; deckHop((w0.deck ||= createDeck()), sim.t, { u: f0.u, feet: Math.max(f0.v - f0.r, w0.ride?.top ?? -1e9), same: (e) => !!w0.ride && sameDeck(w0.ride, e.u, e.v, sim.pose().parts, { skip: simPass }), dir: Number.isFinite(gu0) && gu0 < f0.u ? -1 : 1, parts: sim.pose().parts, boxes: (w0.boxes ||= active ? siteBoxes(active) : []), skip: simPass }); }   /* R342: kant foran ham: griper og drar seg opp */   /* R320: hopp eller drar seg opp */ if (a === 'stumble') { audio?.step?.('wood', 1, 0); audio?.bcreak?.(0.5); } else audio?.bhop?.(); if (!walkLogged) { walkLogged = true; logEv('bygg', `tiny ${a === 'stumble' ? 'snubler' : 'hopper'} over en kant på ${active.id} (R292)`); } } else audio?.bhop?.(); }
        else if (e.type === 'leap') { logEv('bygg', `fjærbro: ${active.id}, hopper ned på broen ved ${e.u.toFixed(1)}`); audio?.step?.('wood', 1, 0); }   // R453
        else if (e.type === 'rest') { if (e.on === false) verk?.rest(); logEv('bygg', `pause ${active.id}: ${e.on ? 'tiny stopper og hviler' : 'går videre'} ved ${e.t.toFixed(1)} s`); }   // R453
        else if (e.type === 'putdown') { audio?.step?.('wood', 1, 0); buzz?.(18); logEv('bygg', `pause ${active.id}: sekken settes ned`); }
        else if (e.type === 'land') { audio?.bspring?.('release', 0.9); buzz?.(20); logEv('bygg', `fjærbro: landet ved ${e.u.toFixed(1)}`); }
        else if (e.type === 'splash') { audio?.bsplash?.(); tenLand('fall'); }   // R341: komisk landing
        else if (e.type === 'hoist') { logEv('bygg', `vindebro ${active.id}: ${e.on ? `heises (${e.n})` : `på plass etter ${e.t.toFixed(1)} s`}`); if (!e.on) { audio?.battach?.('hinge'); buzz?.(12); } }   // R443
        else if (e.type === 'win' && clip) { audio?.barrive?.(); tenLand('goal'); audio?.bstars?.(starsNow()); for (let i = 0; i < 46; i++) confetti.push({ u: e.u + (i % 9 - 4) * 0.3, v: e.v + 1 + (i % 5) * 0.2, vx: ((i * 37) % 13 - 6) * 0.4, vy: 5 + (i * 17) % 7, c: ['#ffd23f', '#3df0b0', '#ff6a5a', '#6ab8ff'][i % 4] }); }   // R447: bare feiringen, ingen bokføring
        else if (e.type === 'win') { audio?.barrive?.(); tenLand('goal'); audio?.bstars?.(starsNow()); buzz?.([30, 40, 30]); if (!replaying && !sack.lv) { winRes = sfor(active, getB(active)); const gst = stageNow(); winMat = matOn ? mcLack(active.id, getB(active).rg, simBreaks.length) : verk ? verk.judge(simBreaks.length) : null; winOver = overBudget(gst, winRes.cost) || !!winMat; if (winMat && !verk) logEv('materialkurs', `holdt, men ikke bestått (${winMat}) ${active.id}`); try { onWin?.({ site: active.id, load: simLoad, mats: getB(active).placed.map((p) => parseRod(p.type)?.mat || 'annet'), stars: winRes.stars, cost: winRes.cost, parts: winRes.parts, over: winOver }); } catch { /* R261: Dagens bro får beskjed; feil der skal ikke stoppe prøven */ } const r = winOver ? { passed: passedOf(active), solved: false, left: [] } : afterWin(lsite(), passedOf(active), simLoad); if (winMat) { /* logget over */ } else if (winOver) logEv('bygg', `oppdrag: holdt, men over budsjett (${winRes.cost} av ${gst.budget}) ${active.id}`); if (!winOver) { passedL.set(active.id, { sig: sigOf(getB(active)), ids: r.passed }); logEv('bygg', `last ${simLoad} bestått (${r.passed.length}/${requiredLoads(lsite()).length || 1})`); } winSolved = !replaying && r.solved; if (!replaying && r.solved) { const rec = verk ? {} : recordBuildStars(st0, levelId, active.id, winRes); if (costOff()) logEv('bygg', `R468 kostnader av: bestått uten stjerner ${active.id}`); starsCache = null; logEv('bygg', `stjerner ${winRes.stars} (kostnad ${winRes.cost}, ${winRes.parts} deler, modus ${isGrid(getB(active)) ? 'rutenett' : 'klassisk'}) ${active.id}${rec.first ? ', første gang' : rec.improved ? ', ny rekord' : ''}`); solved.add(active.id); if (verk) logEv('verksted', `holdt på ${active.id}: sekk ${verk.lv}, ${winRes.parts} deler, kostnad ${winRes.cost}${chActive(verk.ch) ? ', utfordring ' + (verkBreaks().join('+') || 'klart') : ''}`); else if (gst) stagePass(gst, winRes); else if (stageHere()) stagePass({ loads: [simLoad], budget: stageOf(active)?.budget || 0, massK: 1 }, winRes); commitWorld(active, 'prøve klarte det'); r2Win(gst); if (starGoalOf(active.id) && winRes?.stars === 3 && !stageHere()) { onSolved(wideFlag(active.id)); logEv('bygg', `valgfritt delmål tre stjerner ${active.id}`); }   // R245: ikke lenger knyttet til dobbel bro   // R115: bestått i klassisk modus (Vippe, Trapp) teller også for låsingen av neste sted
 onSolved(active.id); } else if (!replaying && !winOver) { loadMore = nextLoad(lsite(), r.passed); loadAuto = false; const ap = afterPass({ on: getAutoNextLoad(), site: lsite(), passed: r.passed, current: simLoad }); loadCnt = { done: ap.done, total: ap.total }; if (ap.pick) { loadSel.set(active.id, ap.pick); loadAuto = true; } if (ap.next) logEv('bygg', `neste last: ${ap.next}${ap.pick ? ' (valgt automatisk)' : ' (valg beholdt)'} (${ap.done}/${ap.total})`); } if (!replaying && !sack.lv && winRes && (winSolved || winOver)) myb.held({ stars: winRes.stars, cost: winRes.cost, parts: winRes.parts, over: winOver }, dayKey()); /* R370 */ } for (let i = 0; i < 46; i++) confetti.push({ u: e.u + (i % 9 - 4) * 0.3, v: e.v + 1 + (i % 5) * 0.2, vx: ((i * 37) % 13 - 6) * 0.4, vy: 5 + (i * 17) % 7, c: ['#ffd23f', '#3df0b0', '#ff6a5a', '#6ab8ff'][i % 4] }); }
      }
      if (clip && clipV.tooLong()) { clipEnd(true); break; }
      if (sim.state.state !== 'run' && (camHold() | c3Hold())) { simAcc = 0; break; }   // R327: også 3D-filmkameraet   // R301: kort pause med jubel eller sjokk (filmkamera)
      if (sim.state.state !== 'run' && clip) { clip.end ||= tNow; if (tNow - clip.end >= CLIP.tail) clipEnd(true); simAcc = 0; break; }   // R447
      if (sim.state.state !== 'run' && sackStep()) { if (wz) { simAcc = 0; break; } continue; }   // R277: figuren kommer igjen med større sekk
      if (sim.state.state !== 'run' && sack.extra) { simDone = true; brkLog(); gSpeed = 'play'; grid.simSync('play', true); shareSync(); onChange?.(); break; }   // R405: en ekstrarunde endrer ikke stedets prøve (den er bokført)
      if (sim.state.state !== 'run') { simDone = true; brkLog(); if (!replaying && famRun) { famSum = famSummary(famRun, { won: sim.state.state === 'won', broke: simBreaks.map((b) => b.id), supports: sim.supports ? sim.supports() : [] }); logEv('bygg', `${famLogLine(famMode, famSum)} (${active.id}, ${sim.state.state === 'won' ? 'holdt' : 'tapte'})`); } if (!replaying) { bux.onResult(sim.state.state === 'won'); trh.onResult(sim.state.state === 'won'); } if (recorder) { recs.set(active.id, recorder.finish(sim.state)); logEv('bygg', `opptak lagret: ${recorder.rec.frames.length} steg`); recorder = null; if (winSolved) submitBest(); } shareSync(); if (!replaying) { const rs = sfor(active, getB(active)); onStat('build_try', { sted: active.id, modus: isGrid(getB(active)) ? 'rutenett' : 'klassisk', resultat: sim.state.state === 'won' ? 'vant' : 'tapte', kostnad: rs.cost, stjerner: rs.stars, deler: rs.parts }); helpAfterTry(sim.state.state === 'won'); lhAfterTry(sim.state.state === 'won'); } simWhy = sim.state.state === 'lost' ? whyBroke(simBreaks, !!active.grid?.road) : null; simHelp = sim.state.state === 'lost' && getTruss() ? helpOf(getB(active)) : null; if (!simWhy && simHelp?.joints.length) { const j = simHelp.joints[0]; simWhy = { key: 'build.why.floppy', kind: 'floppy', id: j.id, u: j.u, v: j.v, t: sim.t }; } if (simWhy) logEv('bygg', `forklaring: ${simWhy.kind} ${simWhy.id}`); kundeDone(); peakFinish(); if (strainIds.size) logEv('bygg', `R345 belastningsmerker ${active.id}: ${strainIds.size} staver i alt, høyst ${strainTop} samtidig, ${strain.made} biter`); if (!replaying) swp.onResult(sim.state.state === 'won', gPeaks ? [...gPeaks.peaks].map(([id, p]) => ({ id, ...p })) : null, gSum?.first || null); logEv('bygg', `prøve ${sim.state.state === 'won' ? 'klarte det' : 'feilet: ' + sim.state.reason} etter ${sim.t.toFixed(1)} s${simMarks.length ? `, ${simMarks.length} brudd` : ''}`); { const fr = sim.state.state === 'lost' && !replaying ? flatRopes(getB(active)).length : 0; if (fr) logEv('bygg', `tau i veien bærer ikke: ${fr} flate tau (${active.id})`); } if (sim.state.state === 'won') toast(simText()); onChange?.(); }
    }
    if (sim && ipF) ipStep(c3Ip, ipN, ip0x, ip0y, sim.figure.x, sim.figure.y, simAcc / DT);
    tenFrame(tAx, tCreaks);   // R341
    simIp.n = ipN; simIp.a = simAcc / DT;   // R337: 3D-broen tegnes mellom stegene på samme måte
    if (sim && !simDone && active && (hasKinds(getB(active).rg) || getB(active).links.some((l) => l.kind === 'spring' || l.kind === 'pulley'))) {   // R196: fjær strekkes og slipper, trinsen går (lyd)
      try { const spr = getB(active).rg?.rods?.some((r) => r.mat === 'spring') ? rodSnd.step(springRodLinks(sim.pose().parts), sim.t) : []; for (const x of [...spSnd.step(sim.pose().links.filter((l) => !l.path), sim.t), ...whSnd.step(sim.pose().links.filter((l) => l.path), sim.t), ...spr]) { audio?.[x.snd]?.(x.kind, x.k); if (spLogged.size < 6 && !spLogged.has(x.snd + x.kind)) { spLogged.add(x.snd + x.kind); logEv('bygg', sndLog(x.snd, x.kind, x.k)); } } } catch { /* lyd skal aldri stoppe prøven */ }
    }
  }

  // ---- R50: replay, kode og beste bygg ----
  const shareOn = () => getShare();
  const netOk = () => netReady({ enabled: shareOn(), code: getCode() });
  function shareSync() {   // hvilke knapper som vises: i prøve bare SE IGJEN (når den er ferdig), ellers alle (BESTE bare med tester-kode og nett)
    if (!active) return; const has = !!recs.get(active.id), idle = !sim, vis = (b, v) => { b.style.display = v ? '' : 'none'; };
    const re = sBtn('replay'); vis(re, has && (idle || simDone)); re.disabled = !has; vis(sBtn('copy'), idle); vis(sBtn('paste'), idle); vis(sBtn('best'), idle && netOk());
  }
  function startReplay() {
    const rec = active && recs.get(active.id); if (!rec) return false;
    const rp = createReplay(rec), q = [], st = { state: 'run', reason: '' }; resetRunState('replay');
    sim = { state: st, get t() { return rp.i * DT; }, pose: () => rp.pose(), drain: () => q.splice(0, q.length), step() { for (const e of rp.step()) q.push(e); if (rp.done) { st.state = rec.result ? rec.result.state : 'lost'; st.reason = rec.result ? rec.result.reason : 'time'; } } };
    simLoad = rec.meta?.load || DEFAULT_LOAD; replaying = true; simT0 = tNow;
    sel = null; selLink = null; drag = null; gest = null; ptrs.clear(); gPeaks = null; gSum = null; gSpeed = 'play'; grid.simSync('play', false); root.classList.add('sim'); labels();
    logEv('bygg', `replay ${active.id}: ${rec.frames.length - 1} steg, last ${simLoad}`); return true;
  }
  function submitBest() {   // etter et vellykket bygg: send til topplista (bare med tester-kode og nett; ellers skjer ingenting)
    if (verk || !netOk() || !active || !givenCode(getCode())) return; const B = getB(active), code = exportAny(B, exportCode); if (!code) return;
    const r = sfor(active, B), lvl = netLevelKey(bridgeLevel(levelId, active.id), netModeFor(active));   // R247: modusen følger med bygget, og listene er per modus

    submitBridge({ code: getCode(), level: lvl, version: getVersion(), parts: r.parts, cost: r.cost, stars: r.stars, bcode: code }, netFetch ? { fetchFn: netFetch } : undefined).then((res) => {
      if (res) { logEv('bygg', `beste bygg sendt ${lvl}: nr ${res.rank} (kostnad ${res.cost}, ${res.parts} deler)`); toast(T('build.share.rank', { rank: res.rank })); } else logEv('bygg', `beste bygg ikke sendt ${lvl} (nett eller kode)`);
    }).catch(() => {});
  }
  function openModal(title, { text = null, list = false, use = false } = {}) {
    mTitle.textContent = title; mText.style.display = text === null ? 'none' : ''; if (text !== null) mText.value = text; mList.style.display = list ? '' : 'none'; if (list) mList.innerHTML = '';
    modal.querySelector('[data-m="use"]').style.display = use ? '' : 'none'; modal.classList.add('open');
    if (text !== null) { try { mText.focus?.(); if (!use) mText.select?.(); } catch { /* ok */ } }
  }
  const closeModal = () => { modal.classList.remove('open'); try { mText.blur?.(); } catch { /* ok */ } };
  function doImport(raw) {
    const B = getB(active), r = importAny(raw, B, importCode);
    if (!r.ok) { logEv('bygg', `kode avvist: ${r.why}`); toast(T('build.share.err.' + r.why, { n: r.missing || 0 })); return false; }
    if (r.grid) gApplyImport(B, r); else applyImport(B, r); grid.reset(); sel = null; selLink = null; syncSnap(B); labels(); const nP = r.grid ? r.grid.rods.length : r.placed.length; logEv('bygg', `kode importert: ${nP} ${r.grid ? 'staver' : 'deler'}${r.grid ? '' : ', ' + r.links.length + ' koblinger'}`); toast(T('build.share.imported', { n: nP })); trayRender(); onChange?.(); return true;
  }
  async function showBest() {
    openModal(T('build.share.bestTitle'), { list: true }); mList.textContent = T('build.share.loading'); const site = active, lvl = netLevelKey(bridgeLevel(levelId, site.id), netModeFor(site));
    const list = await bestBridges(getCode(), lvl, netFetch ? { fetchFn: netFetch } : undefined); if (!modal.classList.contains('open') || active !== site) return;
    if (!list) { mList.textContent = T('build.share.offline'); return; }
    logEv('bygg', `beste bygg hentet ${lvl}: ${list.length}`); mList.innerHTML = '';
    const sd = standing(list), head = document.createElement('div'); head.className = 'row'; head.textContent = sd ? (sd.of ? T('build.share.standing', { rank: sd.rank, of: sd.of }) : T('build.share.standingTop', { rank: sd.rank })) : (list.length ? '' : T('build.share.empty')); if (head.textContent) mList.appendChild(head);
    for (const b of list) {
      const row = document.createElement('div'); row.className = 'row'; const sp = document.createElement('span'); sp.textContent = T('build.share.row', { rank: b.rank, stars: starText(b.stars), cost: b.cost, parts: b.parts }) + (codeMode(b.code) === 'grid' ? T('gplay.rowMark') : '') + (b.me ? T('build.share.me') : '');
      const bt = document.createElement('button'); bt.textContent = T('build.share.try'); bt.addEventListener('click', () => { if (doImport(b.code)) closeModal(); });
      row.appendChild(sp); row.appendChild(bt); mList.appendChild(row);
    }
  }
  const shareAct = {
    replay: () => { if (sim && !simDone) return; startReplay(); },
    copy: async () => {
      const B = getB(active); if (!B.placed.length) { toast(T('build.share.none')); return; }
      const code = exportAny(B, exportCode); if (!code) { toast(T('build.share.long')); return; }
      logEv('bygg', `kode eksportert: ${code.length} tegn, ${B.placed.length} deler${isGrid(B) ? ' (rutenett)' : ''}`);
      try { if (copyText) await copyText(code); else await navigator.clipboard.writeText(code); toast(T('build.share.copied', { n: code.length })); }
      catch { openModal(T('build.share.show'), { text: code }); }
    },
    paste: () => openModal(T('build.share.pasteTitle'), { text: '', use: true }),
    best: () => { showBest(); },
  };
  modal.addEventListener('click', (e) => {
    const m = e.target.closest?.('button')?.dataset.m; if (m === 'close') closeModal(); else if (m === 'use') { if (doImport(mText.value)) closeModal(); }
  });

  // R120: delmålet «Finn tre rare deler» (valgfritt flagg); sjekkes når en del plukkes og etter innlasting (gamle lagringer med funnede deler)
  function partsGoalCheck() {
    if (lab || !goalReached(foundCount(parts), parts.length) || !onSolved) return;
    if (LEVEL.goalFlags?.has(PB.goalId)) return;
    logEv('bygg', `bonus: ${foundCount(parts)} rare deler funnet`); onSolved(PB.goalId);
  }
  // ---- inn og ut ----
  let near = null;
  function open(siteId, { force = false, free = false } = {}) { if (free && siteId) { freeSite = siteId; logEv('bygg', `sted ${siteId} åpnet uten lås (hurtiglenke)`); }   // R68: open('<sted>', { force: true }) åpner et bestemt sted uten nærhets- og tilstandssjekk (kinomodus)
    if (!enabled || active) return false;
    const s = typeof siteId === 'string' ? sites.find((q) => q.id === siteId) : near || nearestSite(sites, player);
    if (!s || !(force && typeof siteId === 'string') && !canEnterBuild({ play: isPlay(), won: isWon(), menu: isMenu(), boss: isBoss(), ov: isOv(), onGround: player.onGround || player.state === 'ground' })) return false;
    verk?.sync(); active = s; const B = getB(s); B.snap = getSnap();
    { const seen = st0.get(GHOST.key, []), k = levelId + ':' + s.id; if (!cardCompact(seen, k)) { st0.set(GHOST.key, cardMark(seen, k)); logEv('bygg', `oppdragskort krymper etter første BYGG: ${s.id}`); } }   // R132
    if (!lab) {   // R120: delene er der fra første gang stedet åpnes; funnede deler er bonus (budsjett +1, delmålet «Finn tre rare deler»)
      const fromStart = getPartsStart();
      for (const id of trayIds(parts, fromStart)) addPart(B, id);
      if (!fromStart) { const drop = new Set(dropIds(parts, B.placed.map((p) => p.id))); if (drop.size) B.have = B.have.filter((id) => !drop.has(id)); }   // av = som før: bare det du har funnet
      if (!B.partsLogged) { B.partsLogged = true; logEv('bygg', `${logLine(fromStart, foundCount(parts), parts.length)} (${s.id})`); }
    } else for (const q of parts) if (q.got) addPart(B, q.id);
    if (allParts()) for (const q of parts) addPart(B, q.id);
    loupe.reset(); resetRunState('inn'); closeModal(); root.classList.remove('sim'); selLink = null;
    sel = null; drag = null; gest = null; ptrs.clear(); lastTap = null; zoomMsg = ''; grid.reset(); gguide.reset(); vpg.attach(); size(); view = fitNow(); hint = '';
    document.body.classList.add('building'); labels(); trayRender();
    if (grid.restoreMode()) { view = fitNow(); labels(); }   // R75: sist valgte modus huskes
    bux.reset(); how.reset(); trh.reset(); swp.reset(); bn.reset(); buxEnter();   // R92
    logEv('bygg', `inn ${s.id}: ${B.have.length} deler, ${B.placed.length} plassert`);
    if (reqSite(s)) { audio?.breq?.('open'); logEv('bygg', sndLog('breq', 'open')); }   // R196: nødvendig bygg åpner
    mcourse?.enter();
    kundeOpen(s.id);   // R454
    try { onOpen(s.id); } catch { /* R95: hekt for Byggeskolen */ }
    if (inWorld()) { root.classList.add('inworld'); document.body.classList.add('bldworld'); if (transOn()) wtrStart('in'); wcamKey = ''; const c = worldCamNow(); if (worldLogged !== s.id) { worldLogged = s.id; logEv('bygg', `R303 bygg i verden ${s.id}: kamera i sidevisning, avstand ${c ? c.d.toFixed(1) : '?'}, ${view.scale.toFixed(1)} px per enhet`); } }
    return true;
  }
  function close(why, afterTrans = false) {
    if (!active) return;
    if (c3v.on) c3v.end(why);   // R327: 3D-filmkameraet av med en gang (kameraet flyr fra sidevisningen)
    if (!afterTrans && inWorld()) {   // R305: TILBAKE (knapp eller tast) i bygg i verden: knappene toner ut og kameraet flyr tilbake før skjermen lukkes
      if (wtr) { if (why === 'tilbake' || why === 'tast') return; wtr = null; clearTimeout(wtrTimer); }   // trykk under overgangen ignoreres; andre grunner (meny, brett) lukker med en gang
      else if ((why === 'tilbake' || why === 'tast') && transOn()) {
        if (lab && (lab.moved || labFar(active, player))) logEv('bygg', 'R305 overgang ut: ingen flytur (figuren flyttes til dette stedet, spillkameraet står et annet sted)');
        else { closeModal(); wtrStart('out', why); return; }
      }
    }
    wtr = null; clearTimeout(wtrTimer); root.classList.remove('wtrans');
    const B = getB(active);
    if (reqSite(active)) audio?.breq?.('close');   // R196
    logEv('bygg', `ut (${why}): ${B.placed.length}/${B.have.length} plassert`);
    staleSync(true); if (committed.has(active.id)) keepOldBridge(B); if (committed.has(active.id) && committed.get(active.id) !== sigOf(B)) { uncommitWorld(active, 'endret uten ny prøve'); solved.delete(active.id); }   // R26: et endret bygg må prøves på nytt før det står i verden
    resetRunState('ut'); closeModal(); nofloor.hide(); gguide.reset();
    if (lab && (lab.moved || labFar(active, player))) { const h = labHome(active); Object.assign(player, { x: h.x, y: h.y, z: h.z, vx: 0, vy: 0, vz: 0, onGround: true }); logEv('bygglab', `figuren flyttet til sted ${labInfo().n}`); }   // R67: ut fra et annet sted enn der du sto: på sokkelen før gapet
    if (lab) lab.moved = false;
    how.reset(); bn.reset(); helpView.reset(); lhView.reset(); lhSteps.reset(); lhPcView.reset(); lhOpen = false; lhHi = -1; lhPc = false; loupe.reset(); active = null; drag = null; gest = null; ptrs.clear(); document.body.classList.remove('building', 'bldworld'); root.classList.remove('inworld'); wcam = null; wcamKey = ''; worldLogged = ''; vpg.detach(); onChange?.();
    try { onClose(); } catch { /* R95 */ }
  }

  // ---- hver ramme ----
  let tNow = 0;
  function update(dt, playing) {
    tNow += dt; wtrTick(); staleSync(); sackCapV.tick(dt); if (!active && !bnc) bounceFeed(bw, { onGround: player.onGround, built: player.groundBox?.built || null, x: player.x, y: player.y, z: player.z }, dt); liveUpdate(dt, playing);   // R351: sackCapV.tick
    near = enabled && playing && !active ? nearestSite(sites, player) : null;
    const show = !!near && canEnterBuild({ play: isPlay(), won: isWon(), menu: isMenu(), boss: isBoss(), ov: isOv(), onGround: player.onGround || player.state === 'ground' });
    enterBtn.style.display = show ? 'block' : 'none';
    if (show && enterBtn.dataset.l !== T('build.enter')) labels();
    if (show) setEnter(near);
    spanRow.style.display = show && spanRow.dataset.site ? 'block' : 'none';
    if (ghostWV) {   // R132: spøkelsesbro og oppdragskort mens du er nær stedet og det ikke er bestått
      const sg = getSpan(), gOk = getGhostW() && near && ghostWorldVisible({ on: true, near: true, playing: playing && !active && isPlay() && !isMenu() && !isWon(), buildOpen: !!active, done: solved.has(near.id) || gPass().has(near.id), expert: sg.expert, help: sg.help });
      const hb = !!near && helpFails(near) >= HELP.hintAt && !solved.has(near.id) && !gPass().has(near.id); ghostWV.setBoost(hb);   // R142: uthevet spøkelsesbro etter 3 feilforsøk (også på Ekspert)
      const hOk = hb && playing && !active && isPlay() && !isMenu() && !isWon(), id = ghostWV.update(dt, hOk ? near.id : null); dtCard = dt; setCard(near, (gOk || hOk) && show);   // R393: brostumpene viser stedet; omrisset kommer bare som hjelp etter flere feilforsøk
      if (ghostCardEl.style.display !== 'none' && ghostCardEl.className !== 'small' && !(typeof matchMedia === 'function' && matchMedia('(orientation:landscape) and (max-height:520px)').matches)) spanRow.style.display = 'none';   // stående: det store kortet sier allerede gapet, og FRA/TIL-raden skal ikke dekke omrisset
      if (id && !ghostLogged.has(id)) { ghostLogged.add(id); logEv('bygg', `spøkelsesbro vist: ${id} (${ghostWV.stats().kind})`); }
    }
    if (spanV) {   // R118: FRA/TIL-markører i verdenen, logg og veiledning første gang per sted
      const sg = getSpan(), id = spanV.update(dt, { player, playing: playing && !active && isPlay() && !isMenu() && !isWon(), buildOpen: !!active, expert: sg.expert, help: sg.help });
      if (id && !spanLogged.has(id)) { spanLogged.add(id); logEv('bygg', `fra/til-markør vist: ${id}`); }
      if (id && show && near?.id === id && spanGuideShould({ on: sg.on && sg.guide !== false, expert: sg.expert, seen: st0.get(SPAN_KEY, []), id: levelId + ':' + id })) {
        const seen = st0.get(SPAN_KEY, []); st0.set(SPAN_KEY, [...seen, levelId + ':' + id]); toast(T('span.guide')); logEv('bygg', `fra/til-veiledning vist: ${id}`);
      }
    }
    for (const { q, g } of partMeshes) { g.visible = !q.got; if (!q.got) { g.position.y = q.y + Math.sin(q.phase * 2) * 0.12; g.rotation.y = q.phase * 0.8; } }
    for (const { s, mat } of siteMeshes) mat.opacity = 0.5 + 0.35 * Math.sin(tNow * 2 + s.x);
    if (playing) { const c = getCrumbs(), bo = getBonus(); if (c !== lastCrumbs || bo !== lastBo) { lastCrumbs = c; lastBo = bo; syncBonus(); } }
    if (lab && playing && !active) for (const ev of labFlagStep(labSites, lab.reached, player)) {   // R67: målflagg per sted
      logEv('bygglab', `målflagg ${ev.n}/${ev.of} nådd (${ev.total}/${labSites.length})`); toast(T(ev.all ? 'lab.flagAll' : 'lab.flag', { n: ev.n, of: ev.of, total: ev.total })); audio?.crumb?.(ev.total, labSites.length); buzz?.(15); onChange?.();
    }
    if (playing && !active) for (const ev of stepParts(LEVEL, player, dt, true)) {
      logEv('bygg', `plukket ${ev.id} ${ev.n}/${ev.total}`); audio?.crumb?.(ev.n, ev.total); buzz?.(15);
      toast(T(getPartsStart() ? 'build.got2' : 'build.got', { name: T('build.p.' + ev.kind), n: ev.n, total: ev.total })); for (const b of builds.values()) addPart(b, ev.id); partsGoalCheck(); onChange?.();
    }
    if (active) { jitWarmTick(dt); wzStep(dt); stepSim(dt); camStep(dt); c3Step(dt); draw(); roleStep(); selStep(); helpView.sync(); lhView.sync(); lhPcView.sync(); }   // R157: GULV / BJELKE-knappen følger det valgte
  }

  function placeRefFn(siteId) {   // R68: legger stedets referansebygg (site.ref) på brettet, som om du hadde plassert det selv (kinomodus og VIS MEG; deler av samme type tas fra de du har)
      const s = sites.find((q) => q.id === siteId), ref = s?.ref; if (!enabled || !s) return false;
      if (!ref?.placed?.length) { const g = s.grid && applyShowGrid(getB(s), s); if (!g?.ok) return false; if (active && active.id === s.id) { sel = null; selLink = null; resetRunState('referansebygg'); labels(); trayRender(); draw(); } logEv('bygg', `referansebygg lagt inn ${s.id}: ${g.rods} staver`); return true; }   // R362: rutenett-steder (kinomodus): løsningen som staver
      const B = getB(s), used = new Set(), map = new Map();
      for (const p of ref.placed) { const id = B.have.find((h) => !used.has(h) && B.types[h] === p.type); if (!id) return false; used.add(id); map.set(p.id, id); }
      restore(B, { have: B.have, placed: ref.placed.map((p) => ({ ...p, id: map.get(p.id) })), links: (ref.links || []).map((l) => ({ ...l, a: map.get(l.a), b: l.b ? map.get(l.b) : null })) });
      if (active && active.id === s.id) { resetRunState('referansebygg'); labels(); trayRender(); draw(); }
      logEv('bygg', `referansebygg lagt inn ${s.id}: ${B.placed.length} deler`); return true;
  }

  return {
    heavyLoad: (on) => { let n = 0; for (const s of sites) if (heavyStage(s, on)) n++; hvy = null; return n; }, heavy: () => hvy && { site: hvy.site.id, r: hvy.r },   // R455
    get active() { return !!active; }, get siteId() { return active?.id || null; }, enabled, update, open, close, labels, get siteIds() { return sites.map((q) => q.id); }, ghostStats: () => ghostWV?.stats() || { shown: null, draw: 0, shadow: 0, tris: 0, sites: 0, kind: null }, ghostCardEl, ghostBox: (c) => ghostWV?.screenBox(c) || null, spanStats: () => spanV?.stats() || { shown: null, draw: 0, shadow: 0, sites: 0 }, spanSites: () => sites, spanArrow: (p) => { const sg = getSpan(); if (!sg.on || !sites.length) return null; const nearest = sites.slice().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; return spanArrowTarget(nearest, p); }, placeRef: (siteId) => placeRefFn(siteId),   // R68
    looseParts: () => parts,   // byggedelene som ligger i rommet (myk skygge i den nye grafikken)
    showMarks(v) { marksOn = !!v; for (const { g } of siteMeshes) g.visible = !!v; },   // R68: stedsrammene kan skjules (kinomodus)
    
    save: () => (enabled ? { ...(lab ? { lab: { flags: labReachedSave(lab.reached) } } : {}), got: gotPartIds(LEVEL), solved: [...solved], loads: Object.fromEntries([...passedL].map(([k, e]) => [k, cleanPassed(e.ids)])), sites: Object.fromEntries([...builds].map(([k, b]) => [k, { ...serialize(b), ...gridSave(b, serialize) }])) } : undefined),
    load(data) {
      if (!enabled || !data) return; restoreParts(LEVEL, data.got); partsGoalCheck(); solved.clear(); for (const id of Array.isArray(data.solved) ? data.solved : []) solved.add(id);
      if (lab) lab.reached = labReachedLoad(data.lab?.flags, labSites);
      for (const s of sites) { const d = data.sites?.[s.id]; if (!d) continue; const b = getB(s); if (lab) labRegister(types, d.have); restore(b, { have: d.have, placed: d.placed, links: d.links }); gridLoad(b, d, (B2, c) => restore(B2, { have: d.have, placed: c.placed, links: c.links })); for (const id of data.got || []) addPart(b, id); }
      lastBonusKey = ''; syncBonus(false);
      for (const s of sites) if (solved.has(s.id) && keepOldBridge(getB(s))) logEv('bygg', `gammel bro beholdt ${s.id}`);   // R362
      for (const s of sites) { const ids = cleanPassed(data.loads?.[s.id]); if (ids.length) passedL.set(s.id, { sig: sigOf(getB(s)), ids }); }
      for (const s of sites) if (solved.has(s.id) && getB(s).placed.length) commitWorld(s, 'fortsett');   // R26: bygget gjenopprettes i verdenen
      verk?.sync();
    },
    resetAll() { if (passClear(st0, levelId)) logEv('bygg', 'oppdrag nullstilt (start på nytt)'); gPassCache = null; if (lab) { lab.reached.clear(); lab.moved = false; } for (const s of sites) uncommitWorld(s, 'start på nytt'); for (const q of parts) q.got = false; builds.clear(); solved.clear(); passedL.clear(); loadSel.clear(); recs.clear(); resetRunState('start på nytt'); winRes = null; lastBonusKey = ''; lastCrumbs = -1; },
    siteInfo: () => (active ? { id: active.id, w: active.w, h: active.h, anchors: siteAnchors(active) } : null), ghostNodes: () => (active && lhOpen && lhAvail() && grid.on() ? (gridGhostOf(active)?.pts || []).map((p) => ({ u: p.u, v: p.v })) : []),   /* R289: VIS LØSNING-skissen (layout-testen) */ gridNodes: () => (active && getB(active).rg ? getB(active).rg.nodes.map((n) => ({ id: n.id, u: n.u, v: n.v, fixed: !!n.fixed })) : []),   // R200: til tester på mobil (Playwright)
    screenPos: (u, v) => (active && view ? toScreen(view, W, H, u, v) : null),   // til tester på mobil (Playwright)
    starsMap, bonusOpen, get lastResult() { return winRes; }, get round2() { return winR2; }, get cap() { return capRes; },
    live: { bendSnd: bendLog, state: (id) => { const e = liveSt.get(id); return e ? { sag: e.sag ? { sup: e.sag.sup, amp: e.sag.st.amp, u0: e.sag.st.u0 } : null, cap: e.cap, defl: [...e.st.defl], broken: [...e.st.broken], max: e.st.max, part: e.part || null } : null; } },   // R49b: til tester
    hopTick,   // R339: main.js lar hoppet tilbake til kanten styre figuren
    bounce: () => (bnc ? { site: bnc.site.id, ids: bnc.ids.slice(), t: bnc.hop.t, dur: bnc.hop.dur, to: { ...bnc.hop.to } } : null), bounceWatch: () => ({ safe: bw.safe ? { ...bw.safe } : null, onBuilt: bw.onBuilt, on: bounceHere() }),   // R339: til tester
    world: { get on() { return inWorld(); }, get view() { return view ? { ...view } : null; }, get site() { return active; }, cam: () => worldCamNow(), cine3d: () => c3v.cam(), c3obs: () => (c3v.on ? c3v.obs : null), c3hits: (p) => c3v.hits(p),   /* R331: 3D-tiny står på dekket og aldri inne i en del */ get trans() { return wtrNow(); }, fig: () => (inWorld() && sim && heroFig && heroFig.sim === sim ? heroFig : null), wizLook: () => wzLook(),   /* R304: 3D-tiny */ redraw: redrawWorld, texStats: () => (btex ? btex.stats() : null), commit: (id) => { const s = sites.find((q) => q.id === id); return s ? commitWorld(s, 'kode') : 0; }, uncommit: (id) => { const s = sites.find((q) => q.id === id); if (s) uncommitWorld(s, 'kode'); }, info: (id) => { const g = worldMeshes.get(id), bx = (LEVEL.boxes || []).filter((q) => q.built === id).map((q) => ({ id: q.id, min: q.min, max: q.max })), ms = []; g?.updateMatrixWorld?.(true); g?.children.forEach((m) => { const bb = new THREE.Box3().setFromObject(m); ms.push({ min: bb.min.toArray(), max: bb.max.toArray() }); }); return { boxes: bx, meshes: ms, placed: worldPlaced.get(id) || [] }; } },   // R116: til tester
    isSolved: (id) => solved.has(id), inWorld: (id) => committed.has(id), worldCount: (id) => builtCount(LEVEL, id), get running() { return !!sim && !simDone; }, get result() { return sim ? { state: sim.state.state, reason: sim.state.reason, t: sim.t, marks: simMarks.length, why: simWhy ? { kind: simWhy.kind, id: simWhy.id } : null, hint: hintEl.textContent } : null; },
    peakText: () => (gSum && simDone && getGridPeak() ? peakLine() : ''), peakInfo: pki,
    fam: { get mode() { return active ? famModeFor(active) : null; }, get sum() { return famSum; }, get badge() { return famBadge; }, text: famText, info: famInfo, line: () => (active ? (famSum && sim && simDone ? famLogLine(famMode, famSum) : `byggefysikk ${famLike(famModeFor(active)) ? famModeFor(active) : 'ingeniør'}`) : ''), netKey: () => (active ? netLevelKey(bridgeLevel(levelId, active.id), netModeFor(active)) : '') },   // R247: til tester og rapport   // R230: teksten bak (i)-knappen
    testSolution: (spec) => { if (!active) return null; const B = getB(active), r = applySpec(B, spec || active.grid?.solution); grid.reset(); labels(); trayRender(); onChange?.(); return r; }, bangs: () => (sim && !simDone ? bangOf(bangNow).length : 0),   // R405, R406: til tester
    startTry: () => !!active && startSim(), stopTry: () => stopSim('kode'), resetBuild: () => !!active && act.reset(),   // R74: til tester
    stage: { markPassed: (id) => { const r = passRecord(st0, levelId, id); gPassCache = null; return r.first; }, get now() { return stageNow(); }, locked: (id) => stageLockedFor(sites.find((q) => q.id === id)), get passed() { return [...gPass()]; }, get over() { return winOver; }, lines: () => (active && stageState(getB(active)) ? stageLines(stageState(getB(active)), T) : []), get state() { return active ? stageState(getB(active)) : null; } },   // R74
    nameTag: () => curName().short, nameLine: () => (active ? reportLine(curName()) : ''), nameInfo: () => curName(),   // R241
    restT: () => (sim ? sim.pose().figure.rest ?? null : null),   // R453 PAUSE (målinger)
    gait: () => (sim && walkSim === sim && walkers[0]?.gait ? { ...gaitPose(walkers[0].gait, sim.t), seen: [...walkers[0].gait.seen], u: sim.pose().figure.u, v: walkers[0].gait.ly ?? sim.pose().figure.v } : null),   // R320: til tester
    r346: () => ({ on: R346.on, sim, skip: simSkip, settle: settle ? { made: !!settle.s, steps: settle.s ? settle.s.steps : 0, done: !!settle.s?.done } : null, warmed: jw.done }),   // R346: til tester og målingen
    tension: () => ({ on: tenOn(), ...ten.stats }),   // R341: til tester
    wizard: () => ({ shot2: cam ? cam.shot : null, fig2: view && sim ? toScreen(view, W, H, ...(() => { const f = wzFig2() || sim.pose().figure; return [f.u, f.v]; })()) : null, on: WIZ.on, active: !!wz, t: wz ? wz.t : -1, lv: wz ? wz.lv : 0, size: wzIn, spot: wzSp ? wzSp.p : null, len: wizLen(), view: wizV.state(), next: wzNext() }),   // R353: til tester
    camtake: () => ({ taken: ctk.taken, runs: ctk.runs, rounds: ctk.rounds, takes: ctk.takes, cam2: cam ? { taken: cam.taken, shot: cam.shot, list: cam.list } : null, view: view ? { ...view } : null }),   // R338: til tester
    floor3d: () => ({ ground: active ? gndOf(active) : null, landed: c3v.landed }),   // R350: til tester
    cine3d: () => ({ on: c3v.on, active: c3v.active, phase: c3v.phase, shot: c3v.shot, list: c3v.list, taken: c3v.taken, bits: c3v.count, cam: c3v.cam(), mode: c3Mode(), cuts: c3v.perf.cuts }),   /* R347: cuts = rene klipp så langt (et klipp midt i en oppdatering) */   // R327: til tester
    c3obs: () => c3v.obs.map((o) => ({ ...o })),   // R331: til målingen (de bygde delene i 3D-filmen)
    strain: () => ({ on: STRAIN.on, spots: strainNow.map((q) => ({ id: q.id, mat: q.mat, k: +q.k.toFixed(2) })), bits: strain.count, made: strain.made, seen: strain.seen, c3: c3v.strainCount, glow: c3v.glowCount, ids: strainIds.size, most: strainTop }),   // R340: til tester (R345: ids, most)
    c3take: (kind = 'dra') => c3v.take(kind, c3Fig()),   // R327: til tester (det samme som et drag/klyp på skjermen)
    c3sight: () => { const c = c3v.cam(), f = c3Fig(); if (!c || !f) return null; const asp = W / Math.max(1, H), hd = [f[0], f[1] + CINE3D.head, f[2]], low = [f[0], f[1] + (c.shot === 'face' ? CINE3D.head * 0.5 : 0.1), f[2]]; return { clear: sightClear(c.pos, f, c3v.obs), frame: inFrame(c.pos, c.look, c.fov, asp, hd) && inFrame(c.pos, c.look, c.fov, asp, low), cover: +coverFrac(c.pos, c.look, c.fov, W / Math.max(1, H), c3v.obs, { feetY: f[1] }).toFixed(2), fixes: c3v.sight, cars: c3v.cars, fig: f.map((x) => +x.toFixed(2)) }; },   // R328: til tester (siktlinja mot tiny og hvor mye bygde deler dekker bildet)
    cine: () => (cam ? { shot: cam.shot, list: cam.list, scale: view?.scale, base: cam.base.scale } : null),   // R300: til tester
    sack: () => ({ on: !!getSack(), lv: sack.lv, done: sack.done, best: active ? sackBest(st0, active.id) : 0, massK: simMassK, cap: sackCapV.state() }),   // R351: cap = tekstlinja om sekkrundene   // R277: til tester og rapport
    tapLine: () => vpg.line(),   // R231: trykk-diagnose til rapporten
    roles: {   // R157: til tester og rapport
      get on() { return ROLEOPT.pass; }, stats: (id) => { const s = id ? sites.find((q) => q.id === id) : active; return s ? roleStats(getB(s)) : null; }, of: (id) => (active ? roleOfId(getB(active), id) : null), toggle: () => !!active && roleToggle(), set: (role) => !!active && roleToggle(role),
      select: (id) => { if (!active || sim) return false; const B = getB(active); if (isGrid(B)) { grid.select(null, id); return !!grid.selRod; } sel = B.placed.some((p) => p.id === id) ? id : null; selLink = null; return !!sel; },
      warn: () => (active ? roleWarn(getB(active), active) : null), get btn() { const r = roleUI.shown ? roleUI.el.getBoundingClientRect() : null; return { shown: roleUI.shown, role: roleUI.role, rect: r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null }; },
      world: (id) => { const m = worldRoles.get(id); return m ? Object.fromEntries(m) : null; },
      text: () => [...builds].filter(([, b]) => b.placed.length).map(([k, b]) => `${k} (${isGrid(b) ? 'rutenett' : 'klassisk'}): ${roleLine(roleStats(b))}`).join(' · ') + (ROLEOPT.pass ? '' : ' · ordningen er av (alle deler faste)'),
    },
    bux, bn, trh, swp, d25: { open: () => d25.open(), close: () => d25.close(), isOpen: () => d25.isOpen(), pick: (w, b) => d25.pick(w, b), apply: () => d25.apply(), remove: () => d25.remove() }, get double() { return !!active && hasDouble(getB(active)); }, get cost() { return active ? sfor(active, getB(active)) : null; },   // R92: til tester (R107: bn; R122: trh; R123: d25)
    cap: { get shown() { return capOn(); }, get runs() { return capStats.runs; }, get ms() { return capStats.ms; }, get last() { return capStats.last; }, reset: () => capStats.reset() },   // R110: til tester: «Tåler»-beregninger
    touch: { heal: (why = 'kode') => heal(why), get stale() { return staleNow(); }, get hanging() { return hanging({ drag, gest, ptrs: ptrs.size, capture: capIds.size > 0 }); }, get writes() { return wc.n; }, resetWrites: () => wc.reset(), get budgetBox() { return budgetBox; }, hintBottom: () => hintBottom(), get sel() { return sel; }, get selLink() { return selLink; }, get capture() { return capIds.size; } },   // R109: til tester
    guide: { get open() { return gguide.isOpen(); }, get btn() { return root.classList.contains('gguidebtn'); }, get tip() { return root.classList.contains('gmodetip'); }, tipText: () => grid.modeTip(), show: () => gguide.show('test'), hide: (h) => gguide.hide(h), act: () => act.gguide() },
    grid: { get roadTag() { return grid.roadTag; },   // R325: til tester (lappen «VEI» vises bare før første del)
      get speed() { return gSpeed; }, setSpeed: (k) => { if (sim && !simDone) gSpeed = grid.setSpeed(k); return gSpeed; }, example: () => grid.example(), get dots() { return grid.dots; }, get peaks() { return gPeaks ? [...gPeaks.peaks].map(([id, p]) => ({ id, ...p })) : null; }, get summary() { return gSum; }, get on() { return grid.on(); }, get available() { return !!active && grid.enabledHere(); }, toggle: () => grid.toggleMode('kode'), setMat: (m) => grid.setMat(m), tap: (x, y) => grid.tap(x, y), del: () => grid.del(), get mat() { return grid.mat; }, get selNode() { return grid.selNode; }, get selRod() { return grid.selRod; }, info: () => (active && getB(active).rg ? { mode: getB(active).mode || 'classic', ...gridStats(getB(active)), cost: sfor(active, getB(active)).cost, nodes: getB(active).rg.nodes.map((n) => ({ id: n.id, u: n.u, v: n.v, fixed: !!n.fixed, ...(n.deck ? { deck: true } : {}) })), rods: getB(active).rg.rods.map((r) => ({ ...r })) } : null) },   // R72: til tester (node og Playwright)
    deck: () => (sim && walkSim === sim && walkers[0]?.deck ? { act: walkers[0].deck.act, last: walkers[0].deck.last ? { ...walkers[0].deck.last } : null, ground: walkers[0].deck.ground, scan: walkers[0].deck.scan || null, stats: { ...walkers[0].deck.stats }, hand: walkers[0].deck.hand ? { ...walkers[0].deck.hand } : null } : null),   // R342: til tester
    brk: () => ({ ...brkSt }),   // R337: til tester (brudd, pauser, løft, føttene i planken i 2D: under2d > 0)
    runInfo: () => ({ dirty: dirtyKeys({ sim, simAcc, simMarks, simDone, simBreaks, simWhy, simHelp, confetti, breakAt, loadMore, winSolved, winOver, replaying, recorder, ghostRec, gPeaks, gSum, gSpeed }), ghost: ghostVisible({ ghostRec, replaying, simDone, sim, on: getGhost() }), sim: !!sim, done: simDone, replaying, simSigned: root.classList.contains('sim') }),   // R112: til tester
    myb,   // R370: til tester
    say: (m) => !!active && (sim ? (sayV.hide(), true) : sayV.show(m)),   /* mens broen prøves og resultatet vises, står det samme i hint-linja og på kortet */   /* R395 */ avis, newsShot, clipFrame: () => { if (active && !sim && inWorld() && getClipSrc) loupe.under(getClipSrc(), W, H); clipV?.frame(); },   /* 3D-bildet er nettopp tegnet: hjørneglasset (R449) og klippet (R447) */ clip: { start: () => clipStart(), get on() { return !!clip; }, get ok() { return clipOk(); }, get view() { return clipV; } }, startReplay: () => !!active && startReplay(), get replaying() { return replaying; }, record: (id) => recs.get(id) || null, importText: (t) => !!active && doImport(t), shareCopy: () => !!active && (shareAct.copy(), true), sharePaste: () => !!active && (shareAct.paste(), true),   /* R270: KODE og LIM INN ligger i ⚙ */ clearBuild: () => act.clearAll(), hasBuilt: () => !!active && hasBuilt(getB(active)), setLoad: (id) => { if (!active || sim || !loadList().includes(id)) return false; loadSel.set(active.id, id); labels(); trayRender(); return true; },   /* R261 */ exportText: () => (active ? exportAny(getB(active), exportCode) : null),   // R50: til tester (node og Playwright)
    mat: mcourse, lab: lab ? { go: labGo, gap: labGap, resetSite: (id) => { const s = labSites.find((q) => q.id === id); return s ? labReset(s, 'kode') : false; }, resetAll: labResetAll, get reached() { return [...lab.reached]; }, sites: labSites.map((q) => q.id), line: () => (active ? labLine() : ''), info: () => (active ? labInfo() : null), get home() { return lab.moved; } } : null,   // R67: til tester
    state: () => ({ active: active?.id || null, view: view ? { scale: view.scale, cu: view.cu, cv: view.cv, oy: view.oy || 0, W, H } : null, builds: [...builds].map(([k, b]) => ({ id: k, have: b.have.length, placed: b.placed.length, links: b.links.length, parts: b.placed.map((p) => ({ id: p.id, u: p.u, v: p.v, rot: p.rot })) })) }),
  };
}
