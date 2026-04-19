// =====================
// LIMIT SYSTEM
// =====================
let smartUsage = parseInt(localStorage.getItem("smartUsage")) || 0;
let maxUsage = 5;
let cooldown = false;
let cooldownInterval = null;
let lastReset = parseInt(localStorage.getItem("smartResetTime")) || Date.now();

// RESET 12 HOURS
function checkReset(){
  let now = Date.now();
  if(now - lastReset > 12 * 60 * 60 * 1000){
    smartUsage = 0;
    localStorage.setItem("smartUsage", 0);
    localStorage.setItem("smartResetTime", now);
  }
}

// =====================
// COOLDOWN
// =====================
function startCooldown(){
  if(cooldown) return;

  cooldown = true;
  let time = 20;

  const timerBox = document.getElementById("cooldownTimer");

  if(cooldownInterval) clearInterval(cooldownInterval);

  cooldownInterval = setInterval(()=>{
    if(timerBox) timerBox.innerText = `Wait ${time}s...`;
    time--;

    if(time < 0){
      clearInterval(cooldownInterval);
      cooldown = false;
      if(timerBox) timerBox.innerText = "";
    }
  },1000);
}

// =====================
// COUNTER
// =====================
function updateCounter(){
  let el = document.getElementById("usageCounter");
  if(el){
    el.innerText = smartUsage >= maxUsage ? "Limit Reached (5/5)" : `${smartUsage}/5`;
  }
}

// =====================
// SAFE EVAL
// =====================
function safeEval(expr){
  try {
    if(!/^[0-9+\-*/().%^√\s]+$/.test(expr)){
      throw new Error("Invalid");
    }

    let clean = expr
      .replace(/×/g,"*")
      .replace(/÷/g,"/")
      .replace(/\^/g,"**")
      .replace(/sqrt\(([^)]+)\)/gi,"Math.sqrt($1)");

    return Function('"use strict";return (' + clean + ')')();

  } catch {
    throw new Error("Invalid Expression");
  }
}

// =====================
// TEACHER STEPS ENGINE
// =====================
function buildTeacherSteps(type, data){
  let steps = [];

  if(type === "quadratic"){
    let {a,b,c,D,x1,x2} = data;

    steps.push("📘 Given:");
    steps.push(`a=${a}, b=${b}, c=${c}`);

    steps.push("📗 Formula:");
    steps.push(`x = (-b ± √(b² - 4ac)) / 2a`);

    steps.push("📙 Calculation:");
    steps.push(`D = ${D}`);

    steps.push("📕 Substitution:");
    steps.push(`x = (-${b} ± √${D}) / ${2*a}`);

    steps.push("✅ Answer:");
    steps.push(`x₁=${x1}, x₂=${x2}`);
  }

  if(type === "trigonometry"){
    let {func,deg,result} = data;

    steps.push("📘 Given:");
    steps.push(`${func}(${deg}°)`);

    steps.push("📗 Convert:");
    steps.push(`${deg} × π/180`);

    steps.push("📙 Result:");
    steps.push(result);
  }

  if(type === "derivative"){
    let {a,n,result} = data;

    steps.push("📘 Given:");
    steps.push(`${a}x^${n}`);

    steps.push("📗 Rule:");
    steps.push(`n·x^(n-1)`);

    steps.push("📙 Result:");
    steps.push(result);
  }

  if(type === "integral"){
    let {n,result} = data;

    steps.push("📘 Given:");
    steps.push(`∫x^${n} dx`);

    steps.push("📗 Rule:");
    steps.push(`x^(n+1)/(n+1)`);

    steps.push("📙 Result:");
    steps.push(result + " + C");
  }

  return steps;
}

// =====================
// DETECT TYPE
// =====================
function detectType(input){
  if(/x\^2/.test(input)) return "quadratic";
  if(/sin|cos|tan/.test(input)) return "trigonometry";
  if(/d\/dx/.test(input)) return "derivative";
  if(/integrate|∫/.test(input)) return "integral";
  return "general";
}

// =====================
// SOLVERS
// =====================
function solveQuadratic(input){
  let m = input.match(/([\-]?\d*)x\^2([+\-]?\d*)x([+\-]?\d+)=0/);
  let a = parseFloat(m[1]||1);
  let b = parseFloat(m[2]||1);
  let c = parseFloat(m[3]);

  let D = b*b - 4*a*c;
  let x1 = (-b + Math.sqrt(D))/(2*a);
  let x2 = (-b - Math.sqrt(D))/(2*a);

  let steps = buildTeacherSteps("quadratic",{a,b,c,D,x1,x2});
  return showFinal(`✅ x=${x1}, ${x2}`, steps, input);
}

function solveTrig(input){
  let m = input.match(/(sin|cos|tan)\((\d+)\)/);
  let func = m[1];
  let deg = parseFloat(m[2]);
  let rad = deg*Math.PI/180;

  let result = Math[func](rad);

  let steps = buildTeacherSteps("trigonometry",{func,deg,result});
  return showFinal(`✅ ${result}`, steps, input);
}

function solveDerivative(input){
  let m = input.match(/(\d*)x\^(\d+)/);
  let a = parseInt(m[1]||1);
  let n = parseInt(m[2]);

  let result = `${a*n}x^${n-1}`;

  let steps = buildTeacherSteps("derivative",{a,n,result});
  return showFinal(`✅ ${result}`, steps, input);
}

function solveIntegral(input){
  let m = input.match(/(\d*)x\^(\d+)/);
  let n = parseInt(m[2]);

  let result = `x^${n+1}/${n+1}`;

  let steps = buildTeacherSteps("integral",{n,result});
  return showFinal(`✅ ${result} + C`, steps, input);
}

// =====================
// MAIN SOLVER
// =====================
function solveSmartMath(){

  checkReset();

  if(cooldown){
    alert("⏳ Wait...");
    return;
  }

  if(smartUsage >= maxUsage){
    startCooldown();
  } else {
    smartUsage++;
    localStorage.setItem("smartUsage", smartUsage);
  }

  updateCounter();

  try{
    let input = document.getElementById("smartInput").value.trim().toLowerCase();
    if(!input) return alert("Enter question!");

    if(detectType(input)==="quadratic") return solveQuadratic(input);
    if(detectType(input)==="trigonometry") return solveTrig(input);
    if(detectType(input)==="derivative") return solveDerivative(input);
    if(detectType(input)==="integral") return solveIntegral(input);

    let result = safeEval(input);
    return showFinal(`✅ ${result}`, [`Answer = ${result}`], input);

  } catch(e){
    console.error(e);
    alert("Invalid question");
  } finally {
    startCooldown();
  }
}

// =====================
// OUTPUT
// =====================
function showFinal(answer, steps){
  document.getElementById("result").innerText = answer;

  document.getElementById("steps").innerHTML =
    "<h4>Steps:</h4>" +
    steps.map(s=>`<p>${s}</p>`).join("");
}