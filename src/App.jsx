import { useState, useEffect, useRef } from "react";

// ─── STORAGE ──────────────────────────────────────────────────────────────────
const PROFILES_KEY  = "ff_profiles";
const ACTIVE_KEY    = "ff_active_profile";
const EQUIPMENT_KEY = "ff_equipment";
function loadProfiles()   { try { return JSON.parse(localStorage.getItem(PROFILES_KEY)  || "[]");  } catch { return []; } }
function saveProfiles(v)  { try { localStorage.setItem(PROFILES_KEY,  JSON.stringify(v)); } catch {} }
function loadActiveId()   { try { return localStorage.getItem(ACTIVE_KEY) || null; }              catch { return null; } }
function saveActiveId(v)  { try { localStorage.setItem(ACTIVE_KEY, v); }                          catch {} }
function loadEquipment()  { try { return JSON.parse(localStorage.getItem(EQUIPMENT_KEY) || "null"); } catch { return null; } }
function saveEquipment(v) { try { localStorage.setItem(EQUIPMENT_KEY, JSON.stringify(v)); } catch {} }

// ─── EQUIPMENT ────────────────────────────────────────────────────────────────
const DEFAULT_EQUIPMENT = [
  { id:"e1",  name:"Power Rack",       detail:"With pull-up and dip bar", category:"Rack & Structure" },
  { id:"e2",  name:"45lb Barbell",     detail:"Standard Olympic barbell",  category:"Barbells" },
  { id:"e3",  name:"Weight Plates",    detail:"Up to 225lbs total",        category:"Barbells" },
  { id:"e4",  name:"16kg Kettlebell",  detail:"2 available",               category:"Kettlebells" },
  { id:"e5",  name:"12kg Kettlebell",  detail:"2 available",               category:"Kettlebells" },
  { id:"e6",  name:"6kg Kettlebell",   detail:"1 available",               category:"Kettlebells" },
  { id:"e7",  name:"Dumbbells",        detail:"5–25lbs, 2 of each",        category:"Dumbbells" },
  { id:"e8",  name:"Flat Bench",       detail:"2 available",               category:"Benches" },
  { id:"e9",  name:"Weight Vest",      detail:"Adjustable up to 25lbs",    category:"Accessories" },
  { id:"e10", name:"Medicine Ball",    detail:"20lb",                      category:"Accessories" },
];
const CATEGORY_ORDER  = ["Rack & Structure","Barbells","Kettlebells","Dumbbells","Benches","Accessories","Other"];
const CATEGORY_ACCENT = { "Rack & Structure":"#FF4D1C","Barbells":"#FFCD1C","Kettlebells":"#00C9A7","Dumbbells":"#38BDF8","Benches":"#A855F7","Accessories":"#F43F5E","Other":"#888" };

// ─── FITNESS GOALS ────────────────────────────────────────────────────────────
const FITNESS_GOALS = [
  { id:"strength",  label:"Improve Strength",     icon:"⚡", desc:"Low-rep, heavy compound focus" },
  { id:"muscle",    label:"Build Lean Muscle",     icon:"💪", desc:"Hypertrophy range, volume emphasis" },
  { id:"tone",      label:"Maintain & Tone",       icon:"✦",  desc:"Moderate weights, higher reps" },
  { id:"fat",       label:"Lose Fat",              icon:"🔥", desc:"Higher density circuits, metabolic work" },
  { id:"cardio",    label:"Improve Cardio",        icon:"❤️", desc:"Shorter rest, circuit-heavy sessions" },
];

// ─── MUSCLE GROUPS & EXERCISE POOL ───────────────────────────────────────────
// Each workout is assembled from this pool, avoiding recently fatigued muscles.
// Every exercise tagged with the muscles it primarily works and the equipment needed.

const ALL_MUSCLES = ["Chest","Shoulders","Triceps","Back","Biceps","Rear Delts","Quads","Glutes","Hamstrings","Calves","Core","Abs","Obliques"];

// Warmup pool — picked based on muscles in today's session
const WARMUP_POOL = {
  Chest:       [{ name:"Push-Up Hold (bottom position)", sets:"2", reps:"10s hold", notes:"Lower to bottom of push-up, pause 10s, drive back up. Activates chest and shoulder stabilizers." }],
  Shoulders:   [
    { name:"Arm Circles",          sets:"2", reps:"20 each direction", notes:"Stand tall, extend arms, make large controlled circles forward and back." },
    { name:"Shoulder Dislocates",  sets:"2", reps:"10",               notes:"Use a towel wide grip, slowly rotate overhead and behind the body." },
    { name:"Band Pull-Aparts",     sets:"2", reps:"15",               notes:"Hold towel shoulder-width, pull apart squeezing rear delts at end range." },
  ],
  Back:        [
    { name:"Dead Hang",            sets:"2", reps:"25s",   notes:"Hang from pull-up bar with relaxed shoulders. Decompress spine, activate grip." },
    { name:"Scapular Pull-Ups",    sets:"2", reps:"10",    notes:"Hang from bar, depress and retract shoulder blades without bending elbows. Activate lats." },
    { name:"Cat-Cow",              sets:"2", reps:"10",    notes:"On hands and knees. Arch up (cat), then dip belly (cow). Move with breath." },
  ],
  Quads:       [{ name:"Leg Swing (forward/lateral)", sets:"2", reps:"10 each", notes:"Hold rack for balance. Swing leg forward/back and side-to-side. Mobilize hip joint." }],
  Glutes:      [{ name:"Glute Bridge",         sets:"2", reps:"15",          notes:"Feet flat, drive hips up, squeeze glutes at top. Hold 2s. Activate posterior chain." }],
  Hamstrings:  [{ name:"World's Greatest Stretch", sets:"2", reps:"5 each side", notes:"Lunge forward, rotate thoracic spine, reach arm overhead. Hits hip flexors and hamstrings." }],
  Core:        [{ name:"Dead Bug (slow)",       sets:"2", reps:"6 each",     notes:"Controlled movement, low back pressed down throughout." }],
  Abs:         [{ name:"Pelvic Tilts",          sets:"2", reps:"10",         notes:"Lie on back, alternate arching and flattening low back." }],
  General:     [
    { name:"Inchworm",             sets:"2", reps:"6",    notes:"Stand, fold, walk hands out to push-up, walk back. Full-body mobility." },
    { name:"Hip Circles",          sets:"2", reps:"10 each direction", notes:"Hands on hips, slow large circles. Mobilize hip joint." },
    { name:"Thoracic Extension (over bench)", sets:"2", reps:"10", notes:"Sit at bench edge, arch upper back over it with hands behind head. Opens thoracic spine." },
    { name:"Jumping Jacks",        sets:"1", reps:"30",   notes:"Light cardiovascular activation. Full arm range of motion." },
  ],
};

// Compound exercise pool
const COMPOUND_POOL = [
  { name:"Barbell Bench Press",          muscles:["Chest","Shoulders","Triceps"], sets:4, reps:"5–6", defaultWeight:95,  progression:5,  equipment:["Barbells","Benches"], notes:"Lie flat, grip slightly wider than shoulder-width. Bar to lower chest. Control 3s eccentric. Full lockout at top." },
  { name:"Barbell Floor Press",          muscles:["Chest","Triceps"],             sets:4, reps:"5–6", defaultWeight:85,  progression:5,  equipment:["Barbells"], notes:"Lie on floor, upper arms rest at bottom. Press to lockout. Eliminates leg drive — great chest and tricep isolation." },
  { name:"Barbell Bent-Over Row",        muscles:["Back","Biceps","Rear Delts"],  sets:4, reps:"5–6", defaultWeight:95,  progression:5,  equipment:["Barbells"], notes:"Hinge at hips ~45°, back flat. Pull bar to lower chest. Drive elbows behind you. Squeeze shoulder blades at top." },
  { name:"Barbell Overhead Press",       muscles:["Shoulders","Triceps","Core"],  sets:4, reps:"5–6", defaultWeight:75,  progression:5,  equipment:["Barbells"], notes:"Stand with barbell at shoulders, press overhead. Core bracing essential. Don't hyperextend lumbar." },
  { name:"Weighted Pull-Ups",            muscles:["Back","Biceps"],               sets:4, reps:"5–6", defaultWeight:0,   progression:5,  equipment:["Rack & Structure"], notes:"Full hang to chin over bar. Retract shoulder blades at top. Control descent over 3 seconds." },
  { name:"Weighted Pull-Ups (narrow grip)", muscles:["Back","Biceps","Core"],     sets:3, reps:"6–8", defaultWeight:0,   progression:5,  equipment:["Rack & Structure"], notes:"Narrow grip activates lower lats and core more. Add weight vest. Control full range." },
  { name:"Weighted Dips",                muscles:["Chest","Triceps","Shoulders"], sets:3, reps:"6–8", defaultWeight:0,   progression:5,  equipment:["Rack & Structure"], notes:"Lean slightly forward for chest focus. Lower until elbows at 90°. Use weight vest or dumbbell." },
  { name:"KB Front Squat",               muscles:["Quads","Glutes","Core"],       sets:4, reps:"6–8", defaultWeight:70,  progression:5,  equipment:["Kettlebells"], notes:"Hold 2x KBs in rack position (fists up, elbows high). Squat deep, torso upright. Drive knees out. Full depth." },
  { name:"KB Romanian Deadlift",         muscles:["Hamstrings","Glutes","Back"],  sets:4, reps:"6–8", defaultWeight:70,  progression:5,  equipment:["Kettlebells"], notes:"Hold 2x KBs, hinge at hip, push hips back. Lower until hamstring stretch, drive hips to return." },
  { name:"Single-Leg Romanian Deadlift (KB)", muscles:["Hamstrings","Glutes"],   sets:3, reps:"8 each side", defaultWeight:35, progression:5, equipment:["Kettlebells"], notes:"Hold KB in opposite hand. Hinge at hip, lower KB toward floor, back leg rises. Slight knee bend. Return by driving hips forward." },
];

// Circuit exercise pool
const CIRCUIT_POOL = [
  // Chest / Push
  { name:"Push-Up (weighted)",           muscles:["Chest","Shoulders","Triceps"],   reps:"15",           defaultWeight:0,  equipment:["Accessories"], notes:"Add weight vest. Hands slightly wider than shoulders. Full range of motion." },
  { name:"DB Chest Fly",                 muscles:["Chest"],                         reps:"12",           defaultWeight:20, equipment:["Dumbbells","Benches"], notes:"Lie on bench, slight bend in elbows. Lower arms wide, feel chest stretch, squeeze back up." },
  // Shoulders
  { name:"DB Shoulder Press",            muscles:["Shoulders","Triceps"],           reps:"10",           defaultWeight:30, equipment:["Dumbbells"], notes:"Press from shoulder height overhead. Control the descent slowly." },
  { name:"DB Lateral Raise",             muscles:["Shoulders"],                     reps:"12",           defaultWeight:15, equipment:["Dumbbells"], notes:"Slight bend in elbow. Lead with elbows, raise to shoulder height. Pause briefly at top." },
  { name:"KB Halo",                      muscles:["Shoulders","Core"],              reps:"8 each direction", defaultWeight:12, equipment:["Kettlebells"], notes:"Hold KB by horns at chest. Circle slowly around head. Stabilizes shoulder girdle." },
  { name:"Face Pull (towel/band)",       muscles:["Rear Delts","Shoulders"],        reps:"15",           defaultWeight:0,  equipment:[], notes:"Pull toward face with elbows high and wide. External rotate at end. Great rotator cuff health." },
  // Back / Pull
  { name:"KB Single-Arm Row",            muscles:["Back","Biceps"],                 reps:"10 each",      defaultWeight:35, equipment:["Kettlebells","Benches"], notes:"Brace on bench. Pull KB to hip. Keep elbow tight to body. Full stretch at bottom." },
  { name:"DB Hammer Curl",               muscles:["Biceps"],                        reps:"12",           defaultWeight:25, equipment:["Dumbbells"], notes:"Neutral grip (palms facing each other). Slow 3s negative." },
  { name:"Inverted Row (under bar)",     muscles:["Back","Biceps","Rear Delts"],    reps:"12",           defaultWeight:0,  equipment:["Rack & Structure"], notes:"Set bar low in rack, hang underneath, pull chest to bar." },
  // Triceps
  { name:"DB Skull Crusher",             muscles:["Triceps"],                       reps:"12",           defaultWeight:20, equipment:["Dumbbells","Benches"], notes:"Lie on bench, hinge at elbow lowering toward forehead. Extend back up." },
  // Legs
  { name:"KB Goblet Squat",              muscles:["Quads","Glutes"],                reps:"12",           defaultWeight:35, equipment:["Kettlebells"], notes:"Hold KB by horns at chest. Squat deep, elbows drive inside knees at bottom." },
  { name:"KB Swing",                     muscles:["Glutes","Hamstrings","Core"],    reps:"15",           defaultWeight:35, equipment:["Kettlebells"], notes:"Hike KB back between legs, snap hips forward explosively. Power from the hip hinge." },
  { name:"Reverse Lunge (DB)",           muscles:["Quads","Glutes"],                reps:"10 each",      defaultWeight:25, equipment:["Dumbbells"], notes:"Step back, lower rear knee to 1 inch from floor. Drive front foot to return." },
  { name:"Box Step-Up (bench)",          muscles:["Quads","Glutes"],                reps:"10 each",      defaultWeight:0,  equipment:["Benches"], notes:"Step onto bench, drive through front heel, fully extend hip at top. Control step down." },
  { name:"Calf Raise (single-leg)",      muscles:["Calves"],                        reps:"15 each",      defaultWeight:25, equipment:["Dumbbells"], notes:"Hold DB for load. Full range — deep stretch at bottom, high rise at top." },
  // Core
  { name:"Hanging Leg Raise",            muscles:["Abs","Core"],                    reps:"10",           defaultWeight:0,  equipment:["Rack & Structure"], notes:"Hang from pull-up bar, raise legs to 90°. Control descent. No swinging." },
  { name:"KB Windmill",                  muscles:["Obliques","Shoulders","Core"],   reps:"8 each side",  defaultWeight:16, equipment:["Kettlebells"], notes:"Press KB overhead, hinge laterally toward floor. Keep KB arm locked. Oblique and shoulder stability." },
  { name:"Ab Rollout (KB)",              muscles:["Abs","Core"],                    reps:"10",           defaultWeight:35, equipment:["Kettlebells"], notes:"KB on floor, grip horn, roll forward extending arms. Pull back with lats and core." },
  { name:"Med Ball Russian Twist",       muscles:["Obliques","Abs"],                reps:"20 total",     defaultWeight:20, equipment:["Accessories"], notes:"Seated, feet off floor, rotate ball side to side. Slow and controlled." },
  { name:"Med Ball Slam",                muscles:["Core","Shoulders","Abs"],        reps:"10",           defaultWeight:20, equipment:["Accessories"], notes:"Raise ball overhead, explosively slam into floor. Core engagement throughout." },
  { name:"Med Ball Rotational Slam",     muscles:["Obliques","Core"],               reps:"8 each side",  defaultWeight:20, equipment:["Accessories"], notes:"Raise ball overhead, rotate and slam diagonally. Rotational power and obliques." },
  { name:"Push-Up to Renegade Row",      muscles:["Chest","Back","Core"],           reps:"8 each side",  defaultWeight:30, equipment:["Dumbbells"], notes:"In push-up position with DBs. Do a push-up, then row one DB. Core stability under load." },
  { name:"KB Thruster (2x KB)",          muscles:["Quads","Glutes","Shoulders","Core"], reps:"10",       defaultWeight:35, equipment:["Kettlebells"], notes:"Front squat to push press in one movement. Explosive hip extension drives the press." },
  { name:"Plank to Downdog",             muscles:["Core","Shoulders"],              reps:"10",           defaultWeight:0,  equipment:[], notes:"From plank, pike hips up into downward dog. Core strength with hamstring and shoulder mobility." },
];

// Cooldown pool
const COOLDOWN_POOL = [
  { name:"Plank",                        muscles:["Core","Abs"],         sets:"3", reps:"30–45s",       notes:"Forearms on floor, body in straight line. Squeeze glutes and abs." },
  { name:"Side Plank",                   muscles:["Obliques","Core"],    sets:"2", reps:"25s each",     notes:"Stack feet or stagger. Hip up, body straight. Lateral core stability." },
  { name:"Side Plank with Hip Dip",      muscles:["Obliques"],           sets:"2", reps:"10 each side", notes:"Lower and raise hip from side plank. Oblique strength and endurance." },
  { name:"Dead Bug",                     muscles:["Core","Abs"],         sets:"3", reps:"8 each side",  notes:"Lie on back, arms up, knees at 90°. Extend opposite arm/leg pressing low back down." },
  { name:"Hollow Body Hold",             muscles:["Abs","Core"],         sets:"3", reps:"20–30s",       notes:"Arms overhead, legs raised, low back flat. Gold standard core move." },
  { name:"Bird Dog",                     muscles:["Core","Back"],        sets:"3", reps:"8 each side",  notes:"On all fours, extend opposite arm and leg. Hold 2s. Anti-rotation strength." },
  { name:"Ab Wheel / KB Rollout",        muscles:["Abs","Core"],         sets:"3", reps:"8",            notes:"From knees, extend KB out as far as control allows, pull back with lats and core." },
  { name:"Chest Stretch (doorway)",      muscles:["Chest"],              sets:"2", reps:"30s hold",     notes:"Arms at 90° on doorframe, gently lean forward to open chest." },
  { name:"Cross-Body Shoulder Stretch",  muscles:["Shoulders"],          sets:"2", reps:"20s each",     notes:"Pull arm across chest, hold to stretch posterior shoulder capsule." },
  { name:"Lat Stretch (rack lean)",      muscles:["Back"],               sets:"2", reps:"30s each",     notes:"Hold rack with one hand, lean away to stretch lat." },
  { name:"Thoracic Rotation",            muscles:["Back"],               sets:"2", reps:"10 each side", notes:"On all fours, thread arm under body, rotate open to ceiling." },
  { name:"Hip Flexor Stretch",           muscles:["Quads","Glutes"],     sets:"2", reps:"40s each",     notes:"Low lunge, back knee down. Push hips forward to stretch front hip flexor." },
  { name:"Figure-4 Stretch",             muscles:["Glutes","Hamstrings"],sets:"2", reps:"40s each",     notes:"Lie on back, cross ankle over opposite knee. Pull toward chest. Deep glute stretch." },
  { name:"Pigeon Stretch",               muscles:["Glutes","Hamstrings"],sets:"2", reps:"45s each",     notes:"From push-up, bring one shin across toward opposite wrist. Sink hips." },
  { name:"Spinal Twist (supine)",        muscles:["Back","Core"],        sets:"2", reps:"30s each",     notes:"Lie on back, one knee crosses over body. Look away. Decompress lower back." },
  { name:"Child's Pose",                 muscles:["Back","Core"],        sets:"2", reps:"45s",          notes:"Kneel, sit back on heels, stretch arms overhead on floor. Decompresses spine." },
  { name:"Cat-Cow Flow",                 muscles:["Back","Core"],        sets:"2", reps:"10",           notes:"Slow movement through full spinal range. Decompress after intense sessions." },
  { name:"Hollow Body Hold",             muscles:["Abs"],                sets:"3", reps:"20–30s",       notes:"Arms overhead, legs raised, low back flat." },
];

// ─── WORKOUT GENERATION ENGINE ────────────────────────────────────────────────

function getMuscleLastWorked(muscle, history) {
  // Returns how many sessions ago this muscle was last used (0 = current/never, higher = more rested)
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].muscles && history[i].muscles.includes(muscle)) {
      return history.length - i;
    }
  }
  return 999; // never worked
}

function equipmentAvailable(required, equipment) {
  if (!required || required.length === 0) return true;
  const cats = equipment.map(e => e.category);
  return required.some(r => cats.includes(r));
}

function generateWorkout(history = [], skippedMuscles = [], goals = [], equipment = DEFAULT_EQUIPMENT) {
  const isStrength = goals.includes("strength");
  const isMuscle   = goals.includes("muscle");
  const isTone     = goals.includes("tone");
  const isFat      = goals.includes("fat");
  const isCardio   = goals.includes("cardio");

  // Score each muscle group for readiness (higher = more ready to train)
  const muscleReadiness = {};
  ALL_MUSCLES.forEach(m => {
    const sessionsAgo = getMuscleLastWorked(m, history);
    muscleReadiness[m] = Math.min(sessionsAgo, 4); // cap at 4
  });

  // Remove skipped
  skippedMuscles.forEach(m => { muscleReadiness[m] = -1; });

  // Pick 4–5 target muscles for today prioritizing rested ones
  const sorted = Object.entries(muscleReadiness)
    .filter(([, v]) => v >= 0)
    .sort((a, b) => b[1] - a[1]);

  // Always include a mix: push + pull + legs element minimum
  const pushMuscles = ["Chest","Shoulders","Triceps"];
  const pullMuscles = ["Back","Biceps","Rear Delts"];
  const legMuscles  = ["Quads","Glutes","Hamstrings","Calves"];
  const coreMuscles = ["Core","Abs","Obliques"];

  let targetMuscles = [];
  // Pick best from each category if available
  const bestPush = sorted.find(([m]) => pushMuscles.includes(m));
  const bestPull = sorted.find(([m]) => pullMuscles.includes(m));
  const bestLeg  = sorted.find(([m]) => legMuscles.includes(m));
  const bestCore = sorted.find(([m]) => coreMuscles.includes(m));

  if (bestPush) targetMuscles.push(bestPush[0]);
  if (bestPull) targetMuscles.push(bestPull[0]);
  if (bestLeg)  targetMuscles.push(bestLeg[0]);
  if (bestCore) targetMuscles.push(bestCore[0]);

  // Fill to 5 with next most rested
  for (const [m] of sorted) {
    if (targetMuscles.length >= 5) break;
    if (!targetMuscles.includes(m)) targetMuscles.push(m);
  }

  if (targetMuscles.length === 0) targetMuscles = ["Chest","Back","Quads","Core"];

  // Build warmup from target muscles (3–4 exercises, no dupes)
  const warmupSet = new Set();
  const warmup = [];
  for (const m of targetMuscles) {
    const pool = WARMUP_POOL[m] || [];
    for (const ex of pool) {
      if (!warmupSet.has(ex.name)) { warmupSet.add(ex.name); warmup.push(ex); break; }
    }
    if (warmup.length >= 3) break;
  }
  while (warmup.length < 4) {
    const gen = WARMUP_POOL.General.find(e => !warmupSet.has(e.name));
    if (gen) { warmupSet.add(gen.name); warmup.push(gen); } else break;
  }

  // Build compound section — filter by available equipment & target muscles
  // Goal-based: strength/muscle = 4 sets heavy; tone/fat/cardio = 3 sets moderate
  let eligibleCompound = COMPOUND_POOL.filter(ex => {
    const muscleMatch = ex.muscles.some(m => targetMuscles.includes(m));
    const equip = equipmentAvailable(ex.equipment, equipment);
    return muscleMatch && equip;
  });

  // Score compound exercises by muscle overlap with targets
  eligibleCompound = eligibleCompound
    .map(ex => ({ ...ex, score: ex.muscles.filter(m => targetMuscles.includes(m)).length }))
    .sort((a, b) => b.score - a.score);

  // Pick 2 compound lifts covering different muscles
  const compound = [];
  const usedCompoundMuscles = new Set();
  for (const ex of eligibleCompound) {
    if (compound.length >= 2) break;
    const newMuscle = ex.muscles.some(m => !usedCompoundMuscles.has(m));
    if (compound.length === 0 || newMuscle) {
      // Progressive overload
      const past = history.filter(w => w.completedLifts?.some(l => l.name === ex.name)).map(w => w.completedLifts.find(l => l.name === ex.name));
      let sug = ex.defaultWeight;
      if (past.length) { const l = past[past.length - 1]; if (l.completed && l.weight >= sug) sug = l.weight + ex.progression; else if (l.weight > 0) sug = l.weight; }
      // Adjust sets/reps for goal
      let sets = ex.sets, reps = ex.reps;
      if (isStrength)       { sets = 5; reps = "3–5"; }
      else if (isMuscle)    { sets = 4; reps = "6–8"; }
      else if (isTone||isFat||isCardio) { sets = 3; reps = "10–12"; }
      compound.push({ ...ex, sets, reps, suggestedWeight: sug });
      ex.muscles.forEach(m => usedCompoundMuscles.add(m));
    }
  }

  // Build circuit — 4–6 exercises covering target muscles, goal-filtered
  let eligibleCircuit = CIRCUIT_POOL.filter(ex => {
    const muscleMatch = ex.muscles.some(m => targetMuscles.includes(m));
    const equip = equipmentAvailable(ex.equipment, equipment);
    return muscleMatch && equip;
  });

  // For cardio/fat: prefer multi-muscle, high-rep moves
  if (isFat || isCardio) {
    eligibleCircuit.sort((a, b) => b.muscles.length - a.muscles.length);
  }

  const circuit = [];
  const usedCircuitMuscles = new Set();
  const circuitTarget = (isFat || isCardio) ? 6 : 5;
  for (const ex of eligibleCircuit) {
    if (circuit.length >= circuitTarget) break;
    const newMuscle = ex.muscles.some(m => !usedCircuitMuscles.has(m));
    if (circuit.length === 0 || newMuscle) {
      const past = history.filter(w => w.completedCircuit?.some(l => l.name === ex.name)).map(w => w.completedCircuit.find(l => l.name === ex.name));
      let sug = ex.defaultWeight;
      if (past.length) { const l = past[past.length - 1]; if (l.weight > sug) sug = l.weight; }
      // Adjust reps for goal
      let reps = ex.reps;
      if (isStrength) reps = ex.reps; // keep as-is
      else if (isTone || isFat || isCardio) reps = typeof ex.reps === "string" && ex.reps.includes("each") ? ex.reps : "15";
      circuit.push({ ...ex, reps, suggestedWeight: sug });
      ex.muscles.forEach(m => usedCircuitMuscles.add(m));
    }
  }

  // Build cooldown — core + muscles worked today
  const cooldown = [];
  const usedCooldown = new Set();
  // Always include 1 core move
  const coreCD = COOLDOWN_POOL.filter(e => e.muscles.includes("Core") || e.muscles.includes("Abs"));
  const picked = coreCD[Math.floor(Math.random() * coreCD.length)];
  if (picked) { cooldown.push(picked); usedCooldown.add(picked.name); }
  // Add stretches for muscles worked
  for (const m of targetMuscles) {
    if (cooldown.length >= 4) break;
    const stretch = COOLDOWN_POOL.find(e => e.muscles.includes(m) && !usedCooldown.has(e.name) && !coreCD.includes(e));
    if (stretch) { cooldown.push(stretch); usedCooldown.add(stretch.name); }
  }
  while (cooldown.length < 4) {
    const extra = COOLDOWN_POOL.find(e => !usedCooldown.has(e.name));
    if (extra) { cooldown.push(extra); usedCooldown.add(extra.name); } else break;
  }

  // Build a readable label
  const muscleLabels = [...new Set([...compound.flatMap(e => e.muscles), ...targetMuscles])].slice(0, 5);
  const accent = "#FF4D1C"; // single dynamic accent

  return {
    id: Date.now(),
    muscles: muscleLabels,
    label: muscleLabels.slice(0, 3).join(" · ").toUpperCase(),
    accent,
    warmup,
    compound,
    circuit,
    cooldown,
    goals,
    generatedAt: new Date().toISOString(),
  };
}

// ─── AVATARS & HELPERS ────────────────────────────────────────────────────────
const AVATAR_COLORS = ["#FF4D1C","#00C9A7","#FFCD1C","#A855F7","#38BDF8","#F43F5E","#10B981","#F59E0B","#6366F1","#EC4899"];
function initials(name) { return name.trim().split(/\s+/).map(w=>w[0]).join("").toUpperCase().slice(0,2); }

// ─── ICONS ────────────────────────────────────────────────────────────────────
const Icons = {
  Lightning: ()=><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M13 0L3 14h8l-2 10 12-14h-8z"/></svg>,
  Check: ()=><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>,
  Refresh: ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>,
  ChevDown: ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>,
  ChevUp: ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="18 15 12 9 6 15"/></svg>,
  Timer: ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  Trophy: ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="8 21 12 21 16 21"/><line x1="12" y1="17" x2="12" y2="21"/><path d="M7 4H17v8a5 5 0 0 1-10 0V4z"/><path d="M7 4H4v4a3 3 0 0 0 3 3"/><path d="M17 4h3v4a3 3 0 0 1-3 3"/></svg>,
  Info: ()=><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  Back: ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>,
  Close: ()=><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  Plus: ()=><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  Trash: ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>,
  Edit: ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  Switch: ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>,
  Dumbbell: ()=><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="9" width="4" height="6" rx="1"/><rect x="18" y="9" width="4" height="6" rx="1"/><line x1="6" y1="12" x2="18" y2="12"/><rect x="5" y="10" width="3" height="4" rx="0.5"/><rect x="16" y="10" width="3" height="4" rx="0.5"/></svg>,
  Person: ()=><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  Download: ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
  Upload: ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>,
};

// ─── AVATAR ───────────────────────────────────────────────────────────────────
function Avatar({ profile, size=36, onClick }) {
  return <div onClick={onClick} style={{ width:size, height:size, borderRadius:"50%", background:profile.color, display:"flex", alignItems:"center", justifyContent:"center", cursor:onClick?"pointer":"default", flexShrink:0, userSelect:"none" }}>
    <span style={{ color:"#000", fontSize:size*0.36, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif", letterSpacing:"0.02em" }}>{initials(profile.name)}</span>
  </div>;
}

// ─── SECTION HEADER ───────────────────────────────────────────────────────────
function SectionHeader({ label, accent="#FF4D1C", count }) {
  return <div style={{ display:"flex", alignItems:"center", gap:10, margin:"20px 0 10px" }}>
    <div style={{ width:3, height:14, background:accent, borderRadius:2 }}/>
    <span style={{ color:"#777", fontSize:9.5, letterSpacing:"0.18em", fontFamily:"monospace", fontWeight:700 }}>{label}</span>
    <div style={{ flex:1, height:1, background:"#181818" }}/>
    <span style={{ color:"#2E2E2E", fontSize:10, fontFamily:"monospace" }}>{count}</span>
  </div>;
}

// ─── EXERCISE CARD ────────────────────────────────────────────────────────────
function ExerciseCard({ exercise, accent="#FF4D1C", type="warmup", savedData, onUpdate }) {
  const [expanded, setExpanded] = useState(false);
  const isWeighted = type==="compound"||type==="circuit";
  const [weight, setWeight] = useState(savedData?.weight ?? exercise.suggestedWeight ?? exercise.defaultWeight ?? 0);
  const [completed, setCompleted] = useState(savedData?.completed ?? false);
  const hw = v => { const w=Math.max(0,parseInt(v)||0); setWeight(w); onUpdate?.({...exercise,weight:w,completed}); };
  const hc = () => { const c=!completed; setCompleted(c); onUpdate?.({...exercise,weight,completed:c}); };
  return <div style={{ background:type==="compound"&&completed?`${accent}12`:"#0D0D0D", border:`1px solid ${type==="compound"&&completed?accent:"#1C1C1C"}`, borderRadius:8, marginBottom:7, overflow:"hidden", transition:"all 0.2s" }}>
    <div style={{ display:"flex", alignItems:"center", padding:"11px 13px", cursor:"pointer", gap:9 }} onClick={()=>setExpanded(!expanded)}>
      {type==="compound" && <button onClick={e=>{e.stopPropagation();hc();}} style={{ width:20,height:20,borderRadius:4,background:completed?accent:"transparent",border:`2px solid ${completed?accent:"#2C2C2C"}`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",flexShrink:0,color:"#000",transition:"all 0.15s" }}>{completed&&<Icons.Check/>}</button>}
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ color:"#EBEBEB", fontSize:12.5, fontWeight:600, fontFamily:"'DM Sans', sans-serif", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{exercise.name}</div>
        <div style={{ color:"#4A4A4A", fontSize:10.5, marginTop:1, fontFamily:"monospace" }}>{exercise.sets?`${exercise.sets} × `:""}{exercise.reps}</div>
      </div>
      {isWeighted && <div onClick={e=>e.stopPropagation()} style={{ display:"flex", alignItems:"center", gap:5, flexShrink:0 }}>
        <span style={{ color:"#3A3A3A", fontSize:9, fontFamily:"monospace" }}>LBS</span>
        <input type="number" value={weight} onChange={e=>hw(e.target.value)} style={{ width:50, padding:"4px 5px", background:"#181818", border:`1px solid ${accent}44`, borderRadius:4, color:accent, fontSize:13, fontWeight:700, textAlign:"center", fontFamily:"monospace", outline:"none" }}/>
      </div>}
      <div style={{ color:"#333", flexShrink:0 }}>{expanded?<Icons.ChevUp/>:<Icons.ChevDown/>}</div>
    </div>
    {expanded && <div style={{ padding:"0 13px 13px", borderTop:"1px solid #181818", paddingTop:10 }}>
      <div style={{ display:"flex", gap:8, background:"#080808", borderRadius:6, padding:"10px 11px" }}>
        <span style={{ color:accent, flexShrink:0, marginTop:1 }}><Icons.Info/></span>
        <p style={{ color:"#777", fontSize:12, lineHeight:1.65, margin:0, fontFamily:"'DM Sans', sans-serif" }}>{exercise.notes}</p>
      </div>
      {isWeighted && exercise.suggestedWeight!==undefined && <div style={{ marginTop:8, color:"#444", fontSize:10, fontFamily:"monospace" }}>
        SUGGESTED: <span style={{ color:accent }}>{exercise.suggestedWeight}lbs</span>
        {exercise.suggestedWeight>(exercise.defaultWeight||0)&&exercise.suggestedWeight>0&&<span style={{ color:"#22C55E", marginLeft:8 }}>↑ PROGRESSED</span>}
      </div>}
    </div>}
  </div>;
}

// ─── CIRCUIT TIMER ────────────────────────────────────────────────────────────
function CircuitTimer({ accent, onTimeUpdate }) {
  const [running,setRunning]=useState(false); const [elapsed,setElapsed]=useState(0); const ref=useRef(null);
  const fmt=s=>`${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
  useEffect(()=>{ if(running)ref.current=setInterval(()=>setElapsed(e=>{const n=e+1;onTimeUpdate?.(n);return n;}),1000); else clearInterval(ref.current); return()=>clearInterval(ref.current); },[running]);
  return <div style={{ background:"#0D0D0D", border:"1px solid #1C1C1C", borderRadius:10, padding:14, marginBottom:8 }}>
    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
      <div style={{ display:"flex", alignItems:"center", gap:7 }}><span style={{ color:"#555" }}><Icons.Timer/></span><span style={{ color:"#777", fontSize:9, letterSpacing:"0.15em", fontFamily:"monospace" }}>CIRCUIT TIMER</span></div>
      <div style={{ fontFamily:"monospace", fontSize:26, fontWeight:700, color:elapsed>0?accent:"#2A2A2A", letterSpacing:"0.05em" }}>{fmt(elapsed)}</div>
    </div>
    <div style={{ display:"flex", gap:8, marginTop:11 }}>
      <button onClick={()=>setRunning(!running)} style={{ flex:1, padding:"8px", borderRadius:6, cursor:"pointer", background:running?"#181818":accent, color:running?accent:"#000", fontWeight:700, fontSize:11, letterSpacing:"0.12em", fontFamily:"monospace", border:running?`1px solid ${accent}`:"none" }}>{running?"PAUSE":elapsed>0?"RESUME":"START"}</button>
      <button onClick={()=>{setRunning(false);setElapsed(0);onTimeUpdate?.(0);}} style={{ padding:"8px 14px", borderRadius:6, border:"1px solid #1E1E1E", background:"transparent", color:"#444", cursor:"pointer", fontSize:10, fontFamily:"monospace" }}>RESET</button>
    </div>
  </div>;
}

// ─── WORKOUT VIEW ─────────────────────────────────────────────────────────────
function WorkoutView({ workout, onComplete, onBack }) {
  const [liftData,setLiftData]=useState({}); const [circuitData,setCircuitData]=useState({}); const [circuitTime,setCircuitTime]=useState(0); const [active,setActive]=useState("warmup");
  const tabs=[{key:"warmup",label:"WARM-UP"},{key:"compound",label:"STRENGTH"},{key:"circuit",label:"CIRCUIT"},{key:"cooldown",label:"COOLDOWN"}];
  const handleComplete=()=>onComplete({...workout,completedLifts:workout.compound.map(ex=>({name:ex.name,weight:liftData[ex.name]?.weight??ex.suggestedWeight??ex.defaultWeight??0,completed:liftData[ex.name]?.completed??false})),completedCircuit:workout.circuit.map(ex=>({name:ex.name,weight:circuitData[ex.name]?.weight??ex.suggestedWeight??ex.defaultWeight??0})),circuitTime,completedAt:new Date().toISOString()});
  const accent=workout.accent;
  return <div style={{ maxWidth:480, margin:"0 auto", padding:"0 16px 100px" }}>
    <div style={{ paddingTop:44, paddingBottom:18 }}>
      <button onClick={onBack} style={{ background:"none", border:"none", color:"#555", cursor:"pointer", display:"flex", alignItems:"center", gap:6, marginBottom:18, padding:0 }}><Icons.Back/><span style={{ fontSize:11, fontFamily:"monospace", letterSpacing:"0.12em" }}>BACK</span></button>
      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:12 }}>
        <div>
          <div style={{ color:accent, fontSize:9, fontFamily:"monospace", letterSpacing:"0.22em", marginBottom:5 }}>TODAY'S WORKOUT</div>
          <div style={{ color:"#F0F0F0", fontSize:22, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif", lineHeight:1.1 }}>{workout.label}</div>
        </div>
        <div style={{ background:`${accent}18`, border:`1px solid ${accent}35`, borderRadius:9, padding:"7px 11px", flexShrink:0 }}>
          <div style={{ color:accent, fontSize:8, fontFamily:"monospace", letterSpacing:"0.15em", textAlign:"center", marginBottom:4 }}>MUSCLES</div>
          {workout.muscles.slice(0,5).map(m=><div key={m} style={{ color:"#C8C8C8", fontSize:11, fontFamily:"'DM Sans', sans-serif", marginTop:1 }}>· {m}</div>)}
        </div>
      </div>
    </div>
    <div style={{ display:"flex", gap:4, marginBottom:18, overflowX:"auto", paddingBottom:2 }}>
      {tabs.map(t=><button key={t.key} onClick={()=>setActive(t.key)} style={{ padding:"6px 10px", borderRadius:6, border:"none", cursor:"pointer", background:active===t.key?accent:"#111", color:active===t.key?"#000":"#4A4A4A", fontSize:9, fontFamily:"monospace", letterSpacing:"0.12em", fontWeight:700, whiteSpace:"nowrap", flexShrink:0 }}>{t.label}</button>)}
    </div>
    {active==="warmup"&&<><SectionHeader label="WARM-UP PROTOCOL" accent={accent} count={`${workout.warmup.length} exercises`}/>{workout.warmup.map((ex,i)=><ExerciseCard key={i} exercise={ex} accent={accent} type="warmup"/>)}</>}
    {active==="compound"&&<>
      <SectionHeader label="COMPOUND STRENGTH" accent={accent} count={`${workout.compound.length} lifts`}/>
      <div style={{ background:"#090909", border:"1px solid #181818", borderRadius:8, padding:"9px 12px", marginBottom:11 }}><p style={{ color:"#4A4A4A", fontSize:11, margin:0, fontFamily:"'DM Sans', sans-serif", lineHeight:1.6 }}>Log the weight you used. Check off each lift when complete. Suggestions adapt from your history.</p></div>
      {workout.compound.map((ex,i)=><ExerciseCard key={i} exercise={ex} accent={accent} type="compound" savedData={liftData[ex.name]} onUpdate={d=>setLiftData(p=>({...p,[ex.name]:d}))}/>)}
    </>}
    {active==="circuit"&&<>
      <SectionHeader label="METABOLIC CIRCUIT" accent={accent} count={`${workout.circuit.length} stations`}/>
      <CircuitTimer accent={accent} onTimeUpdate={setCircuitTime}/>
      <div style={{ background:"#090909", border:"1px solid #181818", borderRadius:8, padding:"9px 12px", marginBottom:11 }}><p style={{ color:"#4A4A4A", fontSize:11, margin:0, fontFamily:"'DM Sans', sans-serif", lineHeight:1.6 }}>All exercises back-to-back, minimal rest. 90s between rounds. 3 rounds total. Adjust each weight below.</p></div>
      {workout.circuit.map((ex,i)=><ExerciseCard key={i} exercise={ex} accent={accent} type="circuit" savedData={circuitData[ex.name]} onUpdate={d=>setCircuitData(p=>({...p,[ex.name]:d}))}/>)}
    </>}
    {active==="cooldown"&&<>
      <SectionHeader label="COOLDOWN / CORE / MOBILITY" accent={accent} count={`${workout.cooldown.length} exercises`}/>
      {workout.cooldown.map((ex,i)=><ExerciseCard key={i} exercise={ex} accent={accent} type="cooldown"/>)}
      <div style={{ marginTop:32, paddingTop:20, borderTop:"1px solid #181818" }}>
        <div style={{ color:"#444", fontSize:10, fontFamily:"monospace", marginBottom:11, textAlign:"center", letterSpacing:"0.1em" }}>MARK COMPLETE TO SAVE TO YOUR HISTORY</div>
        <button onClick={handleComplete} style={{ width:"100%", padding:16, background:accent, borderRadius:10, border:"none", color:"#000", fontWeight:900, fontSize:17, letterSpacing:"0.1em", fontFamily:"'Barlow Condensed', sans-serif", cursor:"pointer" }}>MARK COMPLETE</button>
      </div>
    </>}
  </div>;
}

// ─── HISTORY VIEW ─────────────────────────────────────────────────────────────
function HistoryView({ history, onBack }) {
  const [expanded,setExpanded]=useState(null);
  return <div style={{ maxWidth:480, margin:"0 auto", padding:"48px 16px 80px" }}>
    <button onClick={onBack} style={{ background:"none", border:"none", color:"#555", cursor:"pointer", display:"flex", alignItems:"center", gap:6, marginBottom:22, padding:0 }}><Icons.Back/><span style={{ fontSize:11, fontFamily:"monospace", letterSpacing:"0.12em" }}>BACK</span></button>
    <div style={{ color:"#F0F0F0", fontSize:28, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif", marginBottom:3 }}>WORKOUT LOG</div>
    <div style={{ color:"#444", fontSize:10, fontFamily:"monospace", marginBottom:22 }}>{history.length} SESSIONS RECORDED</div>
    {history.length===0&&<div style={{ textAlign:"center", color:"#2A2A2A", padding:"60px 0", fontFamily:"monospace", fontSize:12 }}>NO WORKOUTS LOGGED YET.</div>}
    {[...history].reverse().map((w,i)=>{
      const acc="#FF4D1C"; const date=new Date(w.completedAt); const open=expanded===i;
      return <div key={i} style={{ background:"#0D0D0D", border:`1px solid ${open?acc:"#1C1C1C"}`, borderRadius:10, marginBottom:8, overflow:"hidden", transition:"border-color 0.2s" }}>
        <div onClick={()=>setExpanded(open?null:i)} style={{ padding:"13px 15px", cursor:"pointer", display:"flex", alignItems:"center", gap:11 }}>
          <div style={{ width:4, height:34, background:acc, borderRadius:2, flexShrink:0 }}/>
          <div style={{ flex:1 }}>
            <div style={{ color:"#F0F0F0", fontSize:13, fontWeight:700, fontFamily:"'DM Sans', sans-serif" }}>{w.label || (w.muscles||[]).slice(0,3).join(" · ").toUpperCase()}</div>
            <div style={{ color:"#3C3C3C", fontSize:10, fontFamily:"monospace", marginTop:2 }}>
              {date.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})}
              {w.circuitTime>0&&<span style={{ marginLeft:10, color:acc }}>⏱ {Math.floor(w.circuitTime/60)}:{String(w.circuitTime%60).padStart(2,"0")}</span>}
            </div>
          </div>
          <div style={{ color:"#333" }}>{open?<Icons.ChevUp/>:<Icons.ChevDown/>}</div>
        </div>
        {open&&<div style={{ padding:"0 15px 14px", borderTop:"1px solid #181818", paddingTop:11 }}>
          {w.muscles?.length>0&&<div style={{ marginBottom:10 }}>
            <div style={{ color:"#444", fontSize:9, fontFamily:"monospace", letterSpacing:"0.12em", marginBottom:6 }}>MUSCLES WORKED</div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:5 }}>{w.muscles.map(m=><span key={m} style={{ background:`${acc}15`, border:`1px solid ${acc}33`, borderRadius:4, padding:"2px 8px", color:acc, fontSize:9, fontFamily:"monospace" }}>{m}</span>)}</div>
          </div>}
          {w.completedLifts?.length>0&&<><div style={{ color:"#444", fontSize:9, fontFamily:"monospace", letterSpacing:"0.12em", marginBottom:7 }}>STRENGTH</div>{w.completedLifts.map((l,j)=><div key={j} style={{ display:"flex", justifyContent:"space-between", padding:"5px 0", borderBottom:"1px solid #111" }}><span style={{ color:"#999", fontSize:12, fontFamily:"'DM Sans', sans-serif" }}>{l.name}</span><div style={{ display:"flex", gap:8, alignItems:"center" }}><span style={{ color:acc, fontSize:12, fontFamily:"monospace", fontWeight:700 }}>{l.weight}lbs</span>{l.completed&&<span style={{ color:"#22C55E", fontSize:9 }}>✓</span>}</div></div>)}</>}
          {w.completedCircuit?.length>0&&<><div style={{ color:"#444", fontSize:9, fontFamily:"monospace", letterSpacing:"0.12em", margin:"12px 0 7px" }}>CIRCUIT</div>{w.completedCircuit.map((l,j)=><div key={j} style={{ display:"flex", justifyContent:"space-between", padding:"5px 0", borderBottom:"1px solid #111" }}><span style={{ color:"#999", fontSize:12, fontFamily:"'DM Sans', sans-serif" }}>{l.name}</span><span style={{ color:acc+"BB", fontSize:12, fontFamily:"monospace", fontWeight:700 }}>{l.weight}lbs</span></div>)}</>}
        </div>}
      </div>;
    })}
  </div>;
}

// ─── SORE MUSCLE MODAL ────────────────────────────────────────────────────────
function SoreMuscleModal({ onConfirm, onCancel }) {
  const [skipped, setSkipped] = useState([]);
  const groups = [
    {label:"Chest",muscles:["Chest"]},{label:"Shoulders",muscles:["Shoulders"]},
    {label:"Triceps",muscles:["Triceps"]},{label:"Back",muscles:["Back"]},
    {label:"Biceps",muscles:["Biceps"]},{label:"Rear Delts",muscles:["Rear Delts"]},
    {label:"Quads",muscles:["Quads"]},{label:"Glutes",muscles:["Glutes"]},
    {label:"Hamstrings",muscles:["Hamstrings"]},{label:"Calves",muscles:["Calves"]},
    {label:"Core / Abs",muscles:["Core","Abs","Obliques"]},{label:"Lower Back",muscles:["Lower Back"]},
  ];
  const toggle = m => setSkipped(p=>m.every(x=>p.includes(x))?p.filter(x=>!m.includes(x)):[...new Set([...p,...m])]);
  const isSel = m => m.every(x=>skipped.includes(x));
  return <div style={{ position:"fixed", inset:0, zIndex:200, display:"flex", alignItems:"flex-end", justifyContent:"center", background:"rgba(0,0,0,0.88)", backdropFilter:"blur(8px)" }}>
    <div style={{ width:"100%", maxWidth:480, background:"#0C0C0C", borderRadius:"18px 18px 0 0", border:"1px solid #1E1E1E", borderBottom:"none", padding:"28px 20px 44px", animation:"slideUp 0.28s cubic-bezier(.22,1,.36,1)" }}>
      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:6 }}>
        <div>
          <div style={{ color:"#FF4D1C", fontSize:9, fontFamily:"monospace", letterSpacing:"0.25em", marginBottom:5 }}>BODY CHECK</div>
          <div style={{ color:"#F0F0F0", fontSize:26, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif" }}>ANY SORE SPOTS?</div>
        </div>
        <button onClick={onCancel} style={{ background:"none", border:"none", color:"#444", cursor:"pointer", padding:4, marginTop:4 }}><Icons.Close/></button>
      </div>
      <p style={{ color:"#555", fontSize:12, fontFamily:"'DM Sans', sans-serif", lineHeight:1.65, margin:"8px 0 20px" }}>Select any sore or fatigued muscle groups. We'll route around them today.</p>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:7, marginBottom:22 }}>
        {groups.map(g=>{const sel=isSel(g.muscles);return <button key={g.label} onClick={()=>toggle(g.muscles)} style={{ padding:"11px 6px", borderRadius:9, border:`1px solid ${sel?"#FF4D1C":"#1C1C1C"}`, background:sel?"#FF4D1C15":"#111", cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", gap:7, transition:"all 0.15s" }}>
          <div style={{ width:18, height:18, borderRadius:4, background:sel?"#FF4D1C":"transparent", border:`2px solid ${sel?"#FF4D1C":"#2E2E2E"}`, display:"flex", alignItems:"center", justifyContent:"center", color:"#000", transition:"all 0.15s", flexShrink:0 }}>{sel&&<Icons.Check/>}</div>
          <span style={{ color:sel?"#FF6B3D":"#666", fontSize:9, fontFamily:"monospace", letterSpacing:"0.05em", textAlign:"center", fontWeight:sel?700:400, lineHeight:1.3 }}>{g.label.toUpperCase()}</span>
        </button>;})}
      </div>
      {skipped.length>0&&<div style={{ background:"#FF4D1C10", border:"1px solid #FF4D1C2A", borderRadius:8, padding:"9px 12px", marginBottom:14, display:"flex", alignItems:"center", gap:8 }}>
        <span style={{ color:"#FF4D1C", fontSize:16 }}>⚡</span>
        <span style={{ color:"#FF6B3D", fontSize:10, fontFamily:"monospace", letterSpacing:"0.08em" }}>{skipped.length} GROUP{skipped.length!==1?"S":""} FLAGGED</span>
      </div>}
      <div style={{ display:"flex", gap:10 }}>
        <button onClick={onCancel} style={{ flex:1, padding:13, background:"transparent", border:"1px solid #1E1E1E", borderRadius:10, color:"#555", fontSize:11, fontFamily:"monospace", letterSpacing:"0.1em", cursor:"pointer" }}>CANCEL</button>
        <button onClick={()=>onConfirm(skipped)} style={{ flex:2, padding:13, background:"#FF4D1C", border:"none", borderRadius:10, color:"#000", fontSize:15, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif", letterSpacing:"0.1em", cursor:"pointer" }}>
          {skipped.length>0?"BUILD AROUND SORENESS":"BUILD MY WORKOUT"}
        </button>
      </div>
    </div>
  </div>;
}

// ─── EQUIPMENT VIEW ───────────────────────────────────────────────────────────
function EquipmentView({ equipment, onUpdate, onBack }) {
  const [showAdd, setShowAdd] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(null);
  const grouped = CATEGORY_ORDER.reduce((acc,cat)=>{ const items=equipment.filter(e=>e.category===cat); if(items.length) acc[cat]=items; return acc; },{});
  const handleAdd = item => { onUpdate([...equipment,{...item,id:`custom_${Date.now()}`}]); setShowAdd(false); };
  const handleRemove = id => { onUpdate(equipment.filter(e=>e.id!==id)); setConfirmRemove(null); };
  return <div style={{ minHeight:"100vh", background:"#070707", color:"#F0F0F0" }}>
    {showAdd && <AddEquipmentModal onSave={handleAdd} onCancel={()=>setShowAdd(false)}/>}
    {confirmRemove && <div style={{ position:"fixed", inset:0, zIndex:200, display:"flex", alignItems:"center", justifyContent:"center", background:"rgba(0,0,0,0.88)", backdropFilter:"blur(8px)", padding:24 }}>
      <div style={{ background:"#0D0D0D", border:"1px solid #F43F5E44", borderRadius:14, padding:"24px 20px", width:"100%", maxWidth:340 }}>
        <div style={{ color:"#F43F5E", fontSize:9, fontFamily:"monospace", letterSpacing:"0.2em", marginBottom:8 }}>CONFIRM REMOVAL</div>
        <div style={{ color:"#F0F0F0", fontSize:18, fontWeight:700, fontFamily:"'Barlow Condensed', sans-serif", marginBottom:6 }}>{equipment.find(e=>e.id===confirmRemove)?.name}</div>
        <div style={{ color:"#555", fontSize:12, fontFamily:"'DM Sans', sans-serif", marginBottom:20 }}>Remove this item from the gym equipment list?</div>
        <div style={{ display:"flex", gap:10 }}>
          <button onClick={()=>setConfirmRemove(null)} style={{ flex:1, padding:"11px", background:"transparent", border:"1px solid #222", borderRadius:8, color:"#555", fontSize:11, fontFamily:"monospace", cursor:"pointer" }}>CANCEL</button>
          <button onClick={()=>handleRemove(confirmRemove)} style={{ flex:1, padding:"11px", background:"#F43F5E", border:"none", borderRadius:8, color:"#000", fontSize:13, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif", cursor:"pointer" }}>REMOVE</button>
        </div>
      </div>
    </div>}
    <div style={{ maxWidth:480, margin:"0 auto", padding:"48px 16px 80px" }}>
      <button onClick={onBack} style={{ background:"none", border:"none", color:"#555", cursor:"pointer", display:"flex", alignItems:"center", gap:6, marginBottom:24, padding:0 }}><Icons.Back/><span style={{ fontSize:11, fontFamily:"monospace", letterSpacing:"0.12em" }}>BACK</span></button>
      <div style={{ display:"flex", alignItems:"flex-end", justifyContent:"space-between", marginBottom:28 }}>
        <div>
          <div style={{ color:"#FF4D1C", fontSize:9, fontFamily:"monospace", letterSpacing:"0.24em", marginBottom:5 }}>GYM</div>
          <div style={{ color:"#F0F0F0", fontSize:32, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif", lineHeight:0.95 }}>EQUIPMENT</div>
          <div style={{ color:"#3A3A3A", fontSize:10, fontFamily:"monospace", marginTop:6 }}>{equipment.length} ITEMS IN YOUR GYM</div>
        </div>
        <button onClick={()=>setShowAdd(true)} style={{ display:"flex", alignItems:"center", gap:7, padding:"10px 14px", background:"#FF4D1C", border:"none", borderRadius:8, cursor:"pointer", color:"#000", fontSize:10, fontWeight:700, fontFamily:"monospace", letterSpacing:"0.1em", flexShrink:0 }}><Icons.Plus/>ADD ITEM</button>
      </div>
      {Object.entries(grouped).map(([cat,items])=>{
        const accent=CATEGORY_ACCENT[cat]||"#888";
        return <div key={cat} style={{ marginBottom:28 }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
            <div style={{ width:3, height:13, background:accent, borderRadius:2 }}/>
            <span style={{ color:"#555", fontSize:9, fontFamily:"monospace", letterSpacing:"0.18em", fontWeight:700 }}>{cat.toUpperCase()}</span>
            <div style={{ flex:1, height:1, background:"#141414" }}/>
            <span style={{ color:"#2A2A2A", fontSize:9, fontFamily:"monospace" }}>{items.length}</span>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
            {items.map(item=><div key={item.id} style={{ display:"flex", alignItems:"center", gap:12, padding:"12px 14px", background:"#0D0D0D", border:"1px solid #181818", borderRadius:9, transition:"border-color 0.2s" }}
              onMouseEnter={e=>e.currentTarget.style.borderColor=`${accent}44`}
              onMouseLeave={e=>e.currentTarget.style.borderColor="#181818"}>
              <div style={{ width:8, height:8, borderRadius:"50%", background:accent, flexShrink:0, boxShadow:`0 0 6px ${accent}88` }}/>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ color:"#E8E8E8", fontSize:13, fontWeight:600, fontFamily:"'DM Sans', sans-serif" }}>{item.name}</div>
                {item.detail&&<div style={{ color:"#3A3A3A", fontSize:10.5, fontFamily:"monospace", marginTop:2 }}>{item.detail}</div>}
              </div>
              <button onClick={()=>setConfirmRemove(item.id)} style={{ background:"none", border:"none", color:"#2A2A2A", cursor:"pointer", padding:"4px", display:"flex", alignItems:"center", transition:"color 0.15s", flexShrink:0 }}
                onMouseEnter={e=>e.currentTarget.style.color="#F43F5E"}
                onMouseLeave={e=>e.currentTarget.style.color="#2A2A2A"}>
                <Icons.Trash/>
              </button>
            </div>)}
          </div>
        </div>;
      })}
      {equipment.length===0&&<div style={{ textAlign:"center", color:"#2A2A2A", padding:"60px 0", fontFamily:"monospace", fontSize:11 }}>NO EQUIPMENT ADDED YET.</div>}
    </div>
  </div>;
}

function AddEquipmentModal({ onSave, onCancel }) {
  const [name,setName]=useState(""); const [detail,setDetail]=useState(""); const [category,setCategory]=useState("Accessories");
  const trimmed=name.trim();
  return <div style={{ position:"fixed", inset:0, zIndex:200, display:"flex", alignItems:"flex-end", justifyContent:"center", background:"rgba(0,0,0,0.9)", backdropFilter:"blur(8px)" }}>
    <div style={{ width:"100%", maxWidth:480, background:"#0C0C0C", borderRadius:"18px 18px 0 0", border:"1px solid #1E1E1E", borderBottom:"none", padding:"28px 22px 44px", animation:"slideUp 0.28s cubic-bezier(.22,1,.36,1)" }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:22 }}>
        <div>
          <div style={{ color:"#FF4D1C", fontSize:9, fontFamily:"monospace", letterSpacing:"0.25em", marginBottom:4 }}>GYM EQUIPMENT</div>
          <div style={{ color:"#F0F0F0", fontSize:22, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif" }}>ADD NEW ITEM</div>
        </div>
        <button onClick={onCancel} style={{ background:"none", border:"none", color:"#444", cursor:"pointer", padding:4 }}><Icons.Close/></button>
      </div>
      <div style={{ marginBottom:16 }}>
        <div style={{ color:"#444", fontSize:9, fontFamily:"monospace", letterSpacing:"0.16em", marginBottom:7 }}>EQUIPMENT NAME *</div>
        <input type="text" value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Resistance Bands, Cable Machine..." maxLength={40} autoFocus style={{ width:"100%", padding:"12px 14px", background:"#141414", border:"1px solid #222", borderRadius:8, color:"#F0F0F0", fontSize:14, fontFamily:"'DM Sans', sans-serif", outline:"none", boxSizing:"border-box" }}/>
      </div>
      <div style={{ marginBottom:16 }}>
        <div style={{ color:"#444", fontSize:9, fontFamily:"monospace", letterSpacing:"0.16em", marginBottom:7 }}>DETAIL <span style={{ color:"#2A2A2A" }}>(OPTIONAL)</span></div>
        <input type="text" value={detail} onChange={e=>setDetail(e.target.value)} placeholder="e.g. Light, medium, heavy" maxLength={60} style={{ width:"100%", padding:"12px 14px", background:"#141414", border:"1px solid #222", borderRadius:8, color:"#F0F0F0", fontSize:14, fontFamily:"'DM Sans', sans-serif", outline:"none", boxSizing:"border-box" }}/>
      </div>
      <div style={{ marginBottom:26 }}>
        <div style={{ color:"#444", fontSize:9, fontFamily:"monospace", letterSpacing:"0.16em", marginBottom:10 }}>CATEGORY</div>
        <div style={{ display:"flex", flexWrap:"wrap", gap:7 }}>
          {CATEGORY_ORDER.map(cat=>{const acc=CATEGORY_ACCENT[cat]||"#888";const sel=category===cat;return <button key={cat} onClick={()=>setCategory(cat)} style={{ padding:"6px 11px", borderRadius:6, border:`1px solid ${sel?acc:"#1E1E1E"}`, background:sel?`${acc}18`:"transparent", cursor:"pointer", color:sel?acc:"#555", fontSize:10, fontFamily:"monospace", letterSpacing:"0.06em", fontWeight:sel?700:400, transition:"all 0.15s" }}>{cat}</button>;})}
        </div>
      </div>
      <div style={{ display:"flex", gap:10 }}>
        <button onClick={onCancel} style={{ flex:1, padding:13, background:"transparent", border:"1px solid #1E1E1E", borderRadius:10, color:"#555", fontSize:11, fontFamily:"monospace", letterSpacing:"0.1em", cursor:"pointer" }}>CANCEL</button>
        <button onClick={()=>trimmed&&onSave({name:trimmed,detail:detail.trim(),category})} disabled={!trimmed} style={{ flex:2, padding:13, background:trimmed?"#FF4D1C":"#1A1A1A", border:"none", borderRadius:10, color:trimmed?"#000":"#333", fontSize:15, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif", letterSpacing:"0.1em", cursor:trimmed?"pointer":"not-allowed", transition:"all 0.2s" }}>ADD TO GYM</button>
      </div>
    </div>
  </div>;
}

// ─── PROFILE PICKER ───────────────────────────────────────────────────────────
function ProfilePicker({ profiles, onSelect, onCreateNew }) {
  return <div style={{ minHeight:"100vh", background:"#070707", color:"#F0F0F0", fontFamily:"'DM Sans', sans-serif", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"40px 24px" }}>
    <div style={{ position:"fixed", inset:0, background:"radial-gradient(ellipse 80% 50% at 50% 0%, #FF4D1C14, transparent)", pointerEvents:"none" }}/>
    <div style={{ position:"relative", zIndex:1, width:"100%", maxWidth:400 }}>
      <div style={{ textAlign:"center", marginBottom:48 }}>
        <div style={{ fontSize:44, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif", lineHeight:0.95, color:"#F0F0F0", marginBottom:10 }}>WHO'S<br/><span style={{ color:"#FF4D1C" }}>TRAINING</span><br/>TODAY?</div>
      </div>
      {profiles.length===0&&<div style={{ textAlign:"center", color:"#333", fontFamily:"monospace", fontSize:11, marginBottom:32 }}>NO PROFILES YET. CREATE ONE TO BEGIN.</div>}
      {profiles.length>0&&<div style={{ display:"flex", flexDirection:"column", gap:10, marginBottom:16 }}>
        {profiles.map(p=>{
          const history=p.history||[]; const lastW=history[history.length-1];
          return <button key={p.id} onClick={()=>onSelect(p.id)} style={{ display:"flex", alignItems:"center", gap:14, padding:"14px 16px", background:"#0D0D0D", border:"1px solid #1C1C1C", borderRadius:12, cursor:"pointer", transition:"border-color 0.2s, background 0.2s", textAlign:"left", width:"100%" }}
            onMouseEnter={e=>{e.currentTarget.style.borderColor=p.color;e.currentTarget.style.background="#111";}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor="#1C1C1C";e.currentTarget.style.background="#0D0D0D";}}>
            <Avatar profile={p} size={44}/>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ color:"#F0F0F0", fontSize:16, fontWeight:700, fontFamily:"'Barlow Condensed', sans-serif", letterSpacing:"0.04em" }}>{p.name}</div>
              <div style={{ color:"#3A3A3A", fontSize:10, fontFamily:"monospace", marginTop:2 }}>
                {history.length} SESSION{history.length!==1?"S":""}
                {lastW&&<span style={{ marginLeft:10 }}>· LAST: {new Date(lastW.completedAt).toLocaleDateString("en-US",{month:"short",day:"numeric"})}</span>}
              </div>
            </div>
            <div style={{ color:"#2A2A2A", fontSize:18 }}>›</div>
          </button>;
        })}
      </div>}
      <button onClick={onCreateNew} style={{ width:"100%", padding:"14px", background:"transparent", border:"1px dashed #222", borderRadius:12, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:8, color:"#444", fontSize:11, fontFamily:"monospace", letterSpacing:"0.12em", transition:"all 0.2s" }}
        onMouseEnter={e=>{e.currentTarget.style.borderColor="#FF4D1C";e.currentTarget.style.color="#FF4D1C";}}
        onMouseLeave={e=>{e.currentTarget.style.borderColor="#222";e.currentTarget.style.color="#444";}}>
        <Icons.Plus/>ADD NEW PROFILE
      </button>
    </div>
  </div>;
}

// ─── CREATE / EDIT PROFILE MODAL ─────────────────────────────────────────────
function CreateProfileModal({ onSave, onCancel, editProfile=null }) {
  const [name,   setName]     = useState(editProfile?.name || "");
  const [colorIdx,setColorIdx]= useState(editProfile ? AVATAR_COLORS.indexOf(editProfile.color) : 0);
  const [height, setHeight]   = useState(editProfile?.height || "");
  const [weight, setWeight]   = useState(editProfile?.weight || "");
  const [heightUnit,setHeightUnit] = useState(editProfile?.heightUnit || "ft");
  const [weightUnit,setWeightUnit] = useState(editProfile?.weightUnit || "lbs");
  const [goals,  setGoals]    = useState(editProfile?.goals || []);

  const trimmed = name.trim();
  const previewProfile = { name:trimmed||"?", color:AVATAR_COLORS[colorIdx] };
  const toggleGoal = id => setGoals(g => g.includes(id) ? g.filter(x=>x!==id) : [...g,id]);

  return <div style={{ position:"fixed", inset:0, zIndex:200, overflowY:"auto", background:"rgba(0,0,0,0.92)", backdropFilter:"blur(8px)", WebkitOverflowScrolling:"touch" }}>
    <div style={{ width:"100%", maxWidth:480, margin:"0 auto", background:"#0C0C0C", minHeight:"100%", borderLeft:"1px solid #1E1E1E", borderRight:"1px solid #1E1E1E", padding:"52px 22px 60px" }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:24 }}>
        <div>
          <div style={{ color:"#FF4D1C", fontSize:9, fontFamily:"monospace", letterSpacing:"0.25em", marginBottom:4 }}>{editProfile?"EDIT PROFILE":"NEW PROFILE"}</div>
          <div style={{ color:"#F0F0F0", fontSize:22, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif" }}>{editProfile?"UPDATE DETAILS":"CREATE PROFILE"}</div>
        </div>
        <button onClick={onCancel} style={{ background:"none", border:"none", color:"#444", cursor:"pointer", padding:4 }}><Icons.Close/></button>
      </div>

      <div style={{ display:"flex", justifyContent:"center", marginBottom:20 }}><Avatar profile={previewProfile} size={64}/></div>

      {/* Name */}
      <div style={{ marginBottom:16 }}>
        <div style={{ color:"#444", fontSize:9, fontFamily:"monospace", letterSpacing:"0.16em", marginBottom:7 }}>NAME *</div>
        <input type="text" value={name} onChange={e=>setName(e.target.value)} placeholder="Enter your name..." maxLength={20} autoFocus style={{ width:"100%", padding:"12px 14px", background:"#141414", border:"1px solid #222", borderRadius:8, color:"#F0F0F0", fontSize:15, fontFamily:"'DM Sans', sans-serif", outline:"none", boxSizing:"border-box" }}/>
      </div>

      {/* Color */}
      <div style={{ marginBottom:20 }}>
        <div style={{ color:"#444", fontSize:9, fontFamily:"monospace", letterSpacing:"0.16em", marginBottom:10 }}>COLOR</div>
        <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
          {AVATAR_COLORS.map((c,i)=><button key={c} onClick={()=>setColorIdx(i)} style={{ width:30, height:30, borderRadius:"50%", background:c, border:colorIdx===i?"3px solid #FFF":"3px solid transparent", cursor:"pointer", padding:0, transition:"border-color 0.15s", boxSizing:"border-box" }}/>)}
        </div>
      </div>

      {/* Body Stats */}
      <div style={{ marginBottom:20 }}>
        <div style={{ color:"#444", fontSize:9, fontFamily:"monospace", letterSpacing:"0.16em", marginBottom:10 }}>BODY STATS <span style={{ color:"#2A2A2A" }}>(OPTIONAL)</span></div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
          <div>
            <div style={{ color:"#333", fontSize:9, fontFamily:"monospace", letterSpacing:"0.1em", marginBottom:6 }}>HEIGHT</div>
            <div style={{ display:"flex", gap:6 }}>
              <input type="text" value={height} onChange={e=>setHeight(e.target.value)} placeholder={heightUnit==="ft"?"5'10\"":"170"} style={{ flex:1, padding:"10px 12px", background:"#141414", border:"1px solid #222", borderRadius:8, color:"#F0F0F0", fontSize:14, fontFamily:"'DM Sans', sans-serif", outline:"none", minWidth:0 }}/>
              <button onClick={()=>setHeightUnit(u=>u==="ft"?"cm":"ft")} style={{ padding:"0 10px", background:"#181818", border:"1px solid #2A2A2A", borderRadius:8, color:"#888", fontSize:10, fontFamily:"monospace", cursor:"pointer", flexShrink:0, whiteSpace:"nowrap" }}>{heightUnit}</button>
            </div>
          </div>
          <div>
            <div style={{ color:"#333", fontSize:9, fontFamily:"monospace", letterSpacing:"0.1em", marginBottom:6 }}>WEIGHT</div>
            <div style={{ display:"flex", gap:6 }}>
              <input type="number" value={weight} onChange={e=>setWeight(e.target.value)} placeholder={weightUnit==="lbs"?"175":"80"} style={{ flex:1, padding:"10px 12px", background:"#141414", border:"1px solid #222", borderRadius:8, color:"#F0F0F0", fontSize:14, fontFamily:"'DM Sans', sans-serif", outline:"none", minWidth:0 }}/>
              <button onClick={()=>setWeightUnit(u=>u==="lbs"?"kg":"lbs")} style={{ padding:"0 10px", background:"#181818", border:"1px solid #2A2A2A", borderRadius:8, color:"#888", fontSize:10, fontFamily:"monospace", cursor:"pointer", flexShrink:0, whiteSpace:"nowrap" }}>{weightUnit}</button>
            </div>
          </div>
        </div>
      </div>

      {/* Fitness Goals */}
      <div style={{ marginBottom:28 }}>
        <div style={{ color:"#444", fontSize:9, fontFamily:"monospace", letterSpacing:"0.16em", marginBottom:4 }}>FITNESS GOALS</div>
        <div style={{ color:"#2A2A2A", fontSize:10, fontFamily:"'DM Sans', sans-serif", marginBottom:10 }}>Select all that apply — these shape every workout generated for you.</div>
        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {FITNESS_GOALS.map(g=>{
            const sel=goals.includes(g.id);
            return <button key={g.id} onClick={()=>toggleGoal(g.id)} style={{ display:"flex", alignItems:"center", gap:12, padding:"12px 14px", background:sel?"#FF4D1C12":"#111", border:`1px solid ${sel?"#FF4D1C":"#1C1C1C"}`, borderRadius:10, cursor:"pointer", textAlign:"left", transition:"all 0.15s" }}>
              <div style={{ width:20, height:20, borderRadius:4, background:sel?"#FF4D1C":"transparent", border:`2px solid ${sel?"#FF4D1C":"#333"}`, display:"flex", alignItems:"center", justifyContent:"center", color:"#000", flexShrink:0, transition:"all 0.15s" }}>{sel&&<Icons.Check/>}</div>
              <span style={{ fontSize:18 }}>{g.icon}</span>
              <div>
                <div style={{ color:sel?"#FF6B3D":"#CCC", fontSize:13, fontWeight:600, fontFamily:"'DM Sans', sans-serif" }}>{g.label}</div>
                <div style={{ color:"#3A3A3A", fontSize:10, fontFamily:"monospace", marginTop:1 }}>{g.desc}</div>
              </div>
            </button>;
          })}
        </div>
      </div>

      <div style={{ display:"flex", gap:10 }}>
        <button onClick={onCancel} style={{ flex:1, padding:13, background:"transparent", border:"1px solid #1E1E1E", borderRadius:10, color:"#555", fontSize:11, fontFamily:"monospace", letterSpacing:"0.1em", cursor:"pointer" }}>CANCEL</button>
        <button onClick={()=>trimmed&&onSave({name:trimmed,color:AVATAR_COLORS[colorIdx],height,weight,heightUnit,weightUnit,goals})} disabled={!trimmed} style={{ flex:2, padding:13, background:trimmed?"#FF4D1C":"#1A1A1A", border:"none", borderRadius:10, color:trimmed?"#000":"#333", fontSize:15, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif", letterSpacing:"0.1em", cursor:trimmed?"pointer":"not-allowed", transition:"all 0.2s" }}>
          {editProfile?"SAVE CHANGES":"CREATE"}
        </button>
      </div>
    </div>
  </div>;
}

// ─── DATA BACKUP HELPERS ─────────────────────────────────────────────────────
function exportAllData() {
  const data = {
    exportedAt: new Date().toISOString(),
    version: 1,
    profiles:  loadProfiles(),
    equipment: loadEquipment() || DEFAULT_EQUIPMENT,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = `workout-backup-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importAllData(file, onDone, onError) {
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const data = JSON.parse(e.target.result);
      if (!data.profiles || !Array.isArray(data.profiles)) throw new Error("Invalid backup file");
      saveProfiles(data.profiles);
      if (data.equipment) saveEquipment(data.equipment);
      onDone();
    } catch { onError(); }
  };
  reader.readAsText(file);
}

// ─── PROFILE VIEW ─────────────────────────────────────────────────────────────
function ProfileView({ profile, onBack, onEdit, onDelete, onSwitch, onImportDone }) {
  const history=profile.history||[]; const [confirmDelete,setConfirmDelete]=useState(false);
  const [importError, setImportError]=useState(false);
  const fileRef = useRef(null);
  const thisWeek=history.filter(w=>new Date(w.completedAt)>new Date(Date.now()-7*86400000)).length;
  // Muscle frequency
  const muscleCounts = {};
  history.forEach(w=>{ (w.muscles||[]).forEach(m=>{ muscleCounts[m]=(muscleCounts[m]||0)+1; }); });
  const topMuscles = Object.entries(muscleCounts).sort((a,b)=>b[1]-a[1]).slice(0,6);

  return <div style={{ maxWidth:480, margin:"0 auto", padding:"48px 16px 80px" }}>
    <button onClick={onBack} style={{ background:"none", border:"none", color:"#555", cursor:"pointer", display:"flex", alignItems:"center", gap:6, marginBottom:28, padding:0 }}><Icons.Back/><span style={{ fontSize:11, fontFamily:"monospace", letterSpacing:"0.12em" }}>BACK</span></button>

    {/* Hero */}
    <div style={{ display:"flex", alignItems:"center", gap:18, marginBottom:28 }}>
      <Avatar profile={profile} size={64}/>
      <div>
        <div style={{ color:"#F0F0F0", fontSize:28, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif", lineHeight:1 }}>{profile.name}</div>
        <div style={{ color:"#3A3A3A", fontSize:10, fontFamily:"monospace", marginTop:4 }}>SINCE {new Date(profile.createdAt).toLocaleDateString("en-US",{month:"short",year:"numeric"}).toUpperCase()}</div>
      </div>
    </div>

    {/* Body stats */}
    {(profile.height||profile.weight) && <div style={{ background:"#0D0D0D", border:"1px solid #181818", borderRadius:10, padding:"13px 15px", marginBottom:16 }}>
      <div style={{ color:"#333", fontSize:9, fontFamily:"monospace", letterSpacing:"0.16em", marginBottom:10 }}>BODY STATS</div>
      <div style={{ display:"flex", gap:24 }}>
        {profile.height&&<div>
          <div style={{ color:"#F0F0F0", fontSize:18, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif" }}>{profile.height}</div>
          <div style={{ color:"#3A3A3A", fontSize:9, fontFamily:"monospace", marginTop:2 }}>HEIGHT · {(profile.heightUnit||"ft").toUpperCase()}</div>
        </div>}
        {profile.weight&&<div>
          <div style={{ color:"#F0F0F0", fontSize:18, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif" }}>{profile.weight}</div>
          <div style={{ color:"#3A3A3A", fontSize:9, fontFamily:"monospace", marginTop:2 }}>WEIGHT · {(profile.weightUnit||"lbs").toUpperCase()}</div>
        </div>}
      </div>
    </div>}

    {/* Goals */}
    {profile.goals?.length>0 && <div style={{ background:"#0D0D0D", border:"1px solid #181818", borderRadius:10, padding:"13px 15px", marginBottom:16 }}>
      <div style={{ color:"#333", fontSize:9, fontFamily:"monospace", letterSpacing:"0.16em", marginBottom:10 }}>FITNESS GOALS</div>
      <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
        {FITNESS_GOALS.filter(g=>profile.goals.includes(g.id)).map(g=><div key={g.id} style={{ display:"flex", alignItems:"center", gap:10 }}>
          <span style={{ fontSize:14 }}>{g.icon}</span>
          <span style={{ color:"#CCC", fontSize:12, fontFamily:"'DM Sans', sans-serif" }}>{g.label}</span>
          <span style={{ color:"#2A2A2A", fontSize:10, fontFamily:"monospace" }}>· {g.desc}</span>
        </div>)}
      </div>
    </div>}

    {/* Stats */}
    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:16 }}>
      <div style={{ background:"#0D0D0D", border:"1px solid #181818", borderRadius:8, padding:"12px 10px", textAlign:"center" }}>
        <div style={{ fontSize:26, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif", color:"#F0F0F0" }}>{history.length}</div>
        <div style={{ fontSize:9, color:"#383838", fontFamily:"monospace", letterSpacing:"0.1em", marginTop:2 }}>ALL-TIME SESSIONS</div>
      </div>
      <div style={{ background:"#0D0D0D", border:`1px solid ${thisWeek<=3?"#22C55E44":thisWeek<=5?"#FFCD1C44":"#F43F5E44"}`, borderRadius:8, padding:"12px 10px", textAlign:"center" }}>
        <div style={{ fontSize:26, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif", color:thisWeek<=3?"#22C55E":thisWeek<=5?"#FFCD1C":"#F43F5E" }}>{thisWeek}</div>
        <div style={{ fontSize:9, color:"#383838", fontFamily:"monospace", letterSpacing:"0.1em", marginTop:2 }}>LAST 7 DAYS</div>
        <div style={{ fontSize:8, color:thisWeek<=3?"#22C55E66":thisWeek<=5?"#FFCD1C66":"#F43F5E66", fontFamily:"monospace", marginTop:2 }}>{thisWeek<=3?"LOW FATIGUE":thisWeek<=5?"MODERATE":"HIGH FATIGUE"}</div>
      </div>
    </div>

    {/* Muscle frequency */}
    {topMuscles.length>0&&<div style={{ background:"#0D0D0D", border:"1px solid #181818", borderRadius:10, padding:"13px 15px", marginBottom:20 }}>
      <div style={{ color:"#333", fontSize:9, fontFamily:"monospace", letterSpacing:"0.16em", marginBottom:12 }}>MOST TRAINED MUSCLES</div>
      <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
        {topMuscles.map(([m,c])=><div key={m} style={{ display:"flex", alignItems:"center", gap:10 }}>
          <span style={{ color:"#888", fontSize:11, fontFamily:"'DM Sans', sans-serif", width:80 }}>{m}</span>
          <div style={{ flex:1, height:4, background:"#111", borderRadius:2, overflow:"hidden" }}><div style={{ height:"100%", background:"#FF4D1C", borderRadius:2, width:`${(c/history.length)*100}%` }}/></div>
          <span style={{ color:"#444", fontSize:10, fontFamily:"monospace", width:20, textAlign:"right" }}>{c}</span>
        </div>)}
      </div>
    </div>}

    {/* Actions */}
    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
      <button onClick={onEdit} style={{ display:"flex", alignItems:"center", gap:10, padding:"13px 16px", background:"#0D0D0D", border:"1px solid #1C1C1C", borderRadius:10, cursor:"pointer", color:"#888", fontSize:12, fontFamily:"monospace", letterSpacing:"0.1em" }}><Icons.Edit/><span>EDIT PROFILE</span></button>
      <button onClick={onSwitch} style={{ display:"flex", alignItems:"center", gap:10, padding:"13px 16px", background:"#0D0D0D", border:"1px solid #1C1C1C", borderRadius:10, cursor:"pointer", color:"#888", fontSize:12, fontFamily:"monospace", letterSpacing:"0.1em" }}><Icons.Switch/><span>SWITCH PROFILE</span></button>

      {/* Backup & Restore */}
      <div style={{ background:"#0D0D0D", border:"1px solid #181818", borderRadius:10, padding:"14px 15px", marginTop:4 }}>
        <div style={{ color:"#333", fontSize:9, fontFamily:"monospace", letterSpacing:"0.16em", marginBottom:12 }}>DATA BACKUP</div>
        <div style={{ color:"#3A3A3A", fontSize:11, fontFamily:"'DM Sans', sans-serif", lineHeight:1.6, marginBottom:14 }}>
          Export saves all profiles, history, and equipment to a JSON file. Store it in iCloud or email it to yourself as a backup.
        </div>
        <div style={{ display:"flex", gap:8 }}>
          <button onClick={exportAllData} style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center", gap:7, padding:"11px", background:"transparent", border:"1px solid #2A2A2A", borderRadius:8, color:"#888", fontSize:11, fontFamily:"monospace", letterSpacing:"0.08em", cursor:"pointer" }}>
            <Icons.Download/> EXPORT
          </button>
          <button onClick={()=>fileRef.current?.click()} style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center", gap:7, padding:"11px", background:"transparent", border:"1px solid #2A2A2A", borderRadius:8, color:"#888", fontSize:11, fontFamily:"monospace", letterSpacing:"0.08em", cursor:"pointer" }}>
            <Icons.Upload/> RESTORE
          </button>
          <input ref={fileRef} type="file" accept=".json" style={{ display:"none" }} onChange={e=>{
            const f=e.target.files?.[0]; if(!f) return;
            importAllData(f, ()=>{ onImportDone(); }, ()=>setImportError(true));
            e.target.value="";
          }}/>
        </div>
        {importError && <div style={{ color:"#F43F5E", fontSize:10, fontFamily:"monospace", marginTop:10 }}>⚠ Invalid backup file. Please use a file exported from this app.</div>}
      </div>

      {!confirmDelete?<button onClick={()=>setConfirmDelete(true)} style={{ display:"flex", alignItems:"center", gap:10, padding:"13px 16px", background:"transparent", border:"1px solid #1C1C1C", borderRadius:10, cursor:"pointer", color:"#444", fontSize:12, fontFamily:"monospace", letterSpacing:"0.1em", marginTop:4 }}><Icons.Trash/><span>DELETE PROFILE</span></button>:
      <div style={{ background:"#1A0A0A", border:"1px solid #F43F5E44", borderRadius:10, padding:"14px 16px" }}>
        <div style={{ color:"#F43F5E", fontSize:11, fontFamily:"monospace", letterSpacing:"0.08em", marginBottom:12 }}>DELETE ALL DATA FOR {profile.name.toUpperCase()}? THIS CANNOT BE UNDONE.</div>
        <div style={{ display:"flex", gap:8 }}>
          <button onClick={()=>setConfirmDelete(false)} style={{ flex:1, padding:"10px", background:"transparent", border:"1px solid #222", borderRadius:8, color:"#555", fontSize:11, fontFamily:"monospace", cursor:"pointer" }}>CANCEL</button>
          <button onClick={onDelete} style={{ flex:1, padding:"10px", background:"#F43F5E", border:"none", borderRadius:8, color:"#000", fontSize:12, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif", cursor:"pointer" }}>DELETE</button>
        </div>
      </div>}
    </div>
  </div>;
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function FitnessApp() {
  const [profiles,   setProfiles]   = useState(()=>loadProfiles());
  const [activeId,   setActiveId]   = useState(()=>loadActiveId());
  const [equipment,  setEquipment]  = useState(()=>loadEquipment()||DEFAULT_EQUIPMENT);
  const [screen,     setScreen]     = useState(activeId?"home":"picker");
  const [workout,    setWorkout]    = useState(null);
  const [generating, setGenerating] = useState(false);
  const [showSoreModal,   setShowSoreModal]   = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingProfile,  setEditingProfile]  = useState(null);
  const [toast, setToast] = useState("");

  useEffect(()=>{
    // Google Fonts
    const l=document.createElement("link");
    l.href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;700;900&family=DM+Sans:wght@400;500;600&display=swap";
    l.rel="stylesheet"; document.head.appendChild(l);

    // PWA meta tags — makes "Add to Home Screen" behave like a native app on iOS
    const metas = [
      { name:"apple-mobile-web-app-capable",         content:"yes" },
      { name:"apple-mobile-web-app-status-bar-style", content:"black-translucent" },
      { name:"apple-mobile-web-app-title",           content:"Workout" },
      { name:"mobile-web-app-capable",               content:"yes" },
      { name:"theme-color",                          content:"#070707" },
      { name:"viewport",                             content:"width=device-width, initial-scale=1, viewport-fit=cover" },
    ];
    metas.forEach(({name,content})=>{
      if (document.querySelector(`meta[name="${name}"]`)) return;
      const m=document.createElement("meta"); m.name=name; m.content=content;
      document.head.appendChild(m);
    });

    // Prevent rubber-band scroll on iOS so it truly feels native
    document.body.style.overscrollBehavior = "none";
    document.documentElement.style.overscrollBehavior = "none";
  },[]);

  const activeProfile = profiles.find(p=>p.id===activeId)||null;
  const history       = activeProfile?.history||[];
  const goals         = activeProfile?.goals||[];

  const persistProfiles = u => { setProfiles(u); saveProfiles(u); };
  const updateActiveHistory = h => persistProfiles(profiles.map(p=>p.id===activeId?{...p,history:h}:p));
  const handleEquipmentUpdate = u => { setEquipment(u); saveEquipment(u); };

  const handleSelectProfile  = id => { setActiveId(id); saveActiveId(id); setScreen("home"); };
  const handleCreateProfile  = data => { const p={id:Date.now().toString(),...data,history:[],createdAt:new Date().toISOString()}; persistProfiles([...profiles,p]); setShowCreateModal(false); handleSelectProfile(p.id); };
  const handleEditProfile    = data => { persistProfiles(profiles.map(p=>p.id===editingProfile.id?{...p,...data}:p)); setEditingProfile(null); setScreen("profile"); };
  const handleDeleteProfile  = () => { persistProfiles(profiles.filter(p=>p.id!==activeId)); setActiveId(null); saveActiveId(null); setScreen("picker"); };
  const handleSwitchProfile  = () => { setActiveId(null); saveActiveId(null); setScreen("picker"); };

  const handleSoreConfirm = skipped => {
    setShowSoreModal(false); setGenerating(true);
    setTimeout(()=>{ setWorkout(generateWorkout(history, skipped, goals, equipment)); setGenerating(false); setScreen("workout"); }, 700);
  };
  const handleComplete = w => {
    updateActiveHistory([...history,w]);
    setToast(`✓ LOGGED FOR ${activeProfile?.name?.toUpperCase()}`);
    setTimeout(()=>setToast(""),3000);
    setScreen("home"); setWorkout(null);
  };

  const lastWorkout = history[history.length-1];
  const thisWeek    = history.filter(w=>new Date(w.completedAt)>new Date(Date.now()-7*86400000)).length;
  const fatigueColor = thisWeek<=3?"#22C55E":thisWeek<=5?"#FFCD1C":"#F43F5E";
  const fatigueLabel = thisWeek<=3?"LOW":thisWeek<=5?"MODERATE":"HIGH";

  // SCREENS
  if(screen==="picker") return <>
    <ProfilePicker profiles={profiles} onSelect={handleSelectProfile} onCreateNew={()=>setShowCreateModal(true)}/>
    {showCreateModal&&<CreateProfileModal onSave={handleCreateProfile} onCancel={()=>setShowCreateModal(false)}/>}
  </>;

  if(screen==="history") return <div style={{ minHeight:"100vh", background:"#070707" }}><HistoryView history={history} onBack={()=>setScreen("home")}/></div>;
  if(screen==="equipment") return <EquipmentView equipment={equipment} onUpdate={handleEquipmentUpdate} onBack={()=>setScreen("home")}/>;

  const handleImportDone = () => {
    // Reload all data from localStorage after a successful import
    const fresh = loadProfiles();
    setProfiles(fresh);
    setEquipment(loadEquipment() || DEFAULT_EQUIPMENT);
    const stillActive = fresh.find(p=>p.id===activeId);
    if (!stillActive && fresh.length > 0) { setActiveId(fresh[0].id); saveActiveId(fresh[0].id); }
    setScreen("profile");
  };

  if(screen==="profile"&&activeProfile) return <div style={{ minHeight:"100vh", background:"#070707", color:"#F0F0F0" }}>
    {editingProfile&&<CreateProfileModal editProfile={editingProfile} onSave={handleEditProfile} onCancel={()=>setEditingProfile(null)}/>}
    <ProfileView profile={activeProfile} onBack={()=>setScreen("home")} onEdit={()=>setEditingProfile(activeProfile)} onDelete={handleDeleteProfile} onSwitch={handleSwitchProfile} onImportDone={handleImportDone}/>
  </div>;

  if(screen==="workout"&&workout) return <div style={{ minHeight:"100vh", background:"#070707", color:"#F0F0F0" }}>
    {showSoreModal&&<SoreMuscleModal onConfirm={handleSoreConfirm} onCancel={()=>setShowSoreModal(false)}/>}
    <div style={{ position:"sticky", top:0, zIndex:50, background:"#070707AA", backdropFilter:"blur(12px)", borderBottom:"1px solid #111", padding:"9px 16px" }}>
      <div style={{ maxWidth:480, margin:"0 auto", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div style={{ display:"flex", alignItems:"center", gap:7 }}>
          <div style={{ width:7, height:7, borderRadius:"50%", background:workout.accent, boxShadow:`0 0 7px ${workout.accent}` }}/>
          <span style={{ color:"#666", fontSize:9, fontFamily:"monospace", letterSpacing:"0.18em" }}>TODAY'S WORKOUT</span>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          {activeProfile&&<Avatar profile={activeProfile} size={26}/>}
          <button onClick={()=>setShowSoreModal(true)} disabled={generating} style={{ display:"flex", alignItems:"center", gap:5, background:"transparent", border:"1px solid #1E1E1E", borderRadius:6, padding:"5px 10px", cursor:"pointer", color:"#4A4A4A", fontSize:9, fontFamily:"monospace", letterSpacing:"0.1em", opacity:generating?0.5:1 }}><Icons.Refresh/>REGENERATE</button>
        </div>
      </div>
    </div>
    <WorkoutView workout={workout} onComplete={handleComplete} onBack={()=>setScreen("home")}/>
  </div>;

  // ── HOME ─────────────────────────────────────────────────────────────────────
  return <div style={{ minHeight:"100vh", background:"#070707", color:"#F0F0F0", fontFamily:"'DM Sans', sans-serif", position:"relative", overflow:"hidden" }}>
    <div style={{ position:"fixed", inset:0, zIndex:0, background:"radial-gradient(ellipse 80% 50% at 50% -10%, #FF4D1C16, transparent), radial-gradient(ellipse 60% 40% at 80% 80%, #00C9A70C, transparent)", pointerEvents:"none" }}/>
    <div style={{ position:"fixed", inset:0, zIndex:0, opacity:0.025, backgroundImage:"linear-gradient(#FFF 1px, transparent 1px), linear-gradient(90deg, #FFF 1px, transparent 1px)", backgroundSize:"40px 40px", pointerEvents:"none" }}/>
    {showSoreModal&&<SoreMuscleModal onConfirm={handleSoreConfirm} onCancel={()=>setShowSoreModal(false)}/>}

    <div style={{ maxWidth:480, margin:"0 auto", padding:"0 20px", position:"relative", zIndex:1 }}>

      {/* Top bar */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", paddingTop:48 }}>
        <div style={{ width:8 }}/>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <button onClick={()=>setScreen("history")} style={{ background:"none", border:"1px solid #181818", borderRadius:6, padding:"6px 10px", color:"#4A4A4A", cursor:"pointer", display:"flex", alignItems:"center", gap:5, fontSize:10, fontFamily:"monospace", letterSpacing:"0.1em" }}><Icons.Trophy/>LOG</button>
          <button onClick={()=>setScreen("equipment")} style={{ background:"none", border:"1px solid #181818", borderRadius:6, padding:"6px 10px", color:"#4A4A4A", cursor:"pointer", display:"flex", alignItems:"center", gap:5, fontSize:10, fontFamily:"monospace", letterSpacing:"0.1em" }}><Icons.Dumbbell/>GYM</button>
          {activeProfile&&<button onClick={()=>setScreen("profile")} style={{ background:"none", border:"none", padding:0, cursor:"pointer" }} title={activeProfile.name}><Avatar profile={activeProfile} size={32}/></button>}
        </div>
      </div>

      {/* Hero */}
      <div style={{ paddingTop:52, paddingBottom:28 }}>
        {activeProfile&&<div style={{ color:"#3A3A3A", fontSize:10, fontFamily:"monospace", letterSpacing:"0.18em", marginBottom:6 }}>WELCOME BACK, <span style={{ color:activeProfile.color }}>{activeProfile.name.toUpperCase()}</span></div>}
        <div style={{ color:"#2E2E2E", fontSize:10, fontFamily:"monospace", letterSpacing:"0.22em", marginBottom:10 }}>{new Date().toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"}).toUpperCase()}</div>
        <div style={{ fontSize:"clamp(50px, 14vw, 78px)", fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif", lineHeight:0.9, color:"#F0F0F0", marginBottom:18 }}>READY<br/><span style={{ color:"#FF4D1C" }}>TO</span><br/>WORK.</div>

        {/* Goals display */}
        {goals.length>0&&<div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:6 }}>
          {FITNESS_GOALS.filter(g=>goals.includes(g.id)).map(g=><div key={g.id} style={{ display:"flex", alignItems:"center", gap:5, background:"#111", border:"1px solid #222", borderRadius:6, padding:"3px 9px" }}>
            <span style={{ fontSize:11 }}>{g.icon}</span>
            <span style={{ color:"#555", fontSize:9, fontFamily:"monospace", letterSpacing:"0.06em" }}>{g.label.toUpperCase()}</span>
          </div>)}
        </div>}
        {goals.length===0&&activeProfile&&<p style={{ color:"#333", fontSize:12, margin:"4px 0 0", fontFamily:"'DM Sans', sans-serif" }}>
          <span style={{ color:"#FF4D1C", cursor:"pointer", textDecoration:"underline" }} onClick={()=>setScreen("profile")}>Set your fitness goals</span> to personalize your workouts.
        </p>}
      </div>

      {/* Fatigue indicator */}
      <div style={{ background:"#0D0D0D", border:`1px solid ${fatigueColor}33`, borderRadius:10, padding:"12px 15px", marginBottom:14, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div>
          <div style={{ color:"#333", fontSize:9, fontFamily:"monospace", letterSpacing:"0.16em", marginBottom:3 }}>SESSIONS · LAST 7 DAYS</div>
          <div style={{ display:"flex", alignItems:"baseline", gap:8 }}>
            <span style={{ color:fatigueColor, fontSize:28, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif", lineHeight:1 }}>{thisWeek}</span>
            <span style={{ color:fatigueColor+"88", fontSize:9, fontFamily:"monospace", letterSpacing:"0.1em" }}>{fatigueLabel} FATIGUE</span>
          </div>
        </div>
        <div style={{ display:"flex", gap:4 }}>
          {[1,2,3,4,5,6,7].map(n=><div key={n} style={{ width:8, height:n<=thisWeek?24:8, borderRadius:4, background:n<=thisWeek?fatigueColor:"#1A1A1A", transition:"height 0.4s ease", alignSelf:"flex-end" }}/>)}
        </div>
      </div>

      {/* Last workout */}
      {lastWorkout&&<div style={{ background:"#0D0D0D", border:"1px solid #181818", borderRadius:10, padding:"13px 15px", marginBottom:16 }}>
        <div style={{ color:"#333", fontSize:9, fontFamily:"monospace", letterSpacing:"0.16em", marginBottom:8 }}>LAST SESSION</div>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:3, height:26, background:"#FF4D1C", borderRadius:2 }}/>
          <div style={{ flex:1 }}>
            <div style={{ color:"#CCC", fontSize:13, fontWeight:600, fontFamily:"'DM Sans', sans-serif" }}>{lastWorkout.label||(lastWorkout.muscles||[]).slice(0,3).join(" · ").toUpperCase()}</div>
            <div style={{ color:"#3A3A3A", fontSize:10, fontFamily:"monospace" }}>
              {new Date(lastWorkout.completedAt).toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})}
              {lastWorkout.circuitTime>0&&<span style={{ marginLeft:8, color:"#FF4D1C" }}>{Math.floor(lastWorkout.circuitTime/60)}:{String(lastWorkout.circuitTime%60).padStart(2,"0")} circuit</span>}
            </div>
          </div>
        </div>
      </div>}

      {/* Generate */}
      <button onClick={()=>setShowSoreModal(true)} disabled={generating}
        style={{ width:"100%", padding:"20px 22px", background:generating?"#111":"#FF4D1C", border:generating?"1px solid #FF4D1C":"none", borderRadius:12, cursor:generating?"not-allowed":"pointer", display:"flex", alignItems:"center", justifyContent:"space-between", transition:"all 0.3s ease" }}
        onMouseEnter={e=>{if(!generating)e.currentTarget.style.background="#E03A10";}}
        onMouseLeave={e=>{if(!generating)e.currentTarget.style.background=generating?"#111":"#FF4D1C";}}>
        <div style={{ textAlign:"left" }}>
          <div style={{ fontSize:20, fontWeight:900, fontFamily:"'Barlow Condensed', sans-serif", letterSpacing:"0.08em", color:generating?"#FF4D1C":"#000" }}>{generating?"GENERATING...":"GENERATE WORKOUT"}</div>
          <div style={{ fontSize:9.5, fontFamily:"monospace", color:generating?"#FF4D1C55":"#00000077", marginTop:2, letterSpacing:"0.08em" }}>{generating?"BUILDING YOUR PROGRAM":"OPTIMIZED FOR TODAY"}</div>
        </div>
        <div style={{ width:42, height:42, borderRadius:"50%", background:generating?"transparent":"#00000018", display:"flex", alignItems:"center", justifyContent:"center", color:generating?"#FF4D1C":"#000", animation:generating?"spin 1s linear infinite":"none" }}>
          {generating?<Icons.Refresh/>:<Icons.Lightning/>}
        </div>
      </button>

      <div style={{ height:56 }}/>
    </div>

    {toast&&<div style={{ position:"fixed", bottom:28, left:"50%", transform:"translateX(-50%)", background:"#22C55E", color:"#000", borderRadius:8, padding:"12px 20px", fontFamily:"monospace", fontSize:11, fontWeight:700, letterSpacing:"0.1em", zIndex:300, whiteSpace:"nowrap", boxShadow:"0 4px 28px #22C55E44" }}>{toast}</div>}
    <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}} @keyframes slideUp{from{transform:translateY(40px);opacity:0}to{transform:translateY(0);opacity:1}}`}</style>
  </div>;
}
