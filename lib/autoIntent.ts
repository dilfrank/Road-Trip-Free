import { topicRules } from './topicPreview';
import { categorizedLines } from './intentCategories';
import type { Observation } from './services';
import type { Preference } from './planner';

// Classification describes the text, not the traveller. Preserve negation verbatim.
export function classifyText(text:string):Observation[] {
 const observations:Observation[]=[];
 for(const line of text.split('\n')) {
  const explicit=categorizedLines(line);
  if(explicit.length){observations.push(...explicit);continue;}
  if(/^[^：:]+[：:]\s*$/.test(line))continue;
  for(const clause of line.split(/[，,。！？；;]+/).map(s=>s.trim()).filter(Boolean)) {
   for(const rule of topicRules) if(rule.pattern.test(clause)) observations.push({
    category:rule.key,value:clause,evidence:clause,source:'user_explicit',
    stage:/上次|以前|曾经|回忆|怀念|小时候/.test(clause)?'recalled':/想|希望|期待|打算/.test(clause)?'anticipated':rule.key==='feeling'?'current':'unknown',valence:'unknown'
   });
  }
 }
 return observations.slice(0,20);
}
export function explicitPreferences(text:string):Preference[] {
 const clauses=text.split(/[，,。！？；;\n]+/).filter(s=>!/(不|别|避免|拒绝|讨厌|怕|担心|不能)/.test(s));
 const rules:[Preference,RegExp][]=[['休息',/放松|休息|放空|慢游|慢慢/],['自然',/自然|海边|看海|山水|竹林|湖畔|森林/],['文化',/园林|古镇|历史|文化|博物馆|老城/],['挑战',/挑战|攀登/]];
 return rules.filter(([,pattern])=>clauses.some(s=>pattern.test(s))).map(([p])=>p);
}
