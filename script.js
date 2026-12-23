'use strict';
const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const form = document.querySelector('#planner-form');
const rows = document.querySelector('#rows');
const results = document.querySelector('#results');
const error = document.querySelector('#error');
const download = document.querySelector('#download');
const daySelect = document.querySelector('#day-select');
const weeklyBtn = document.querySelector('#weekly-btn');
const dailyBtn = document.querySelector('#daily-btn');
let timetable = [];
let view = 'weekly';
function formatTime(mins) {
  // Local clock time, starting at 16:00.
  const total = (16 * 60 + mins) % 1440;
  const h = Math.floor(total / 60);
  return `${String(h % 12 || 12).padStart(2,'0')}:${String(total % 60).padStart(2,'0')} ${h >= 12 ? 'PM' : 'AM'}`;
}
function render() {
  const selected = view === 'weekly' ? timetable : timetable.filter(r => r.day === daySelect.value);
  rows.replaceChildren();
  const fragment = document.createDocumentFragment();
  selected.forEach(row => {
    const tr = document.createElement('tr');
    [row.day,row.start,row.end,row.subject].forEach(value => {
      const td = document.createElement('td');
      td.textContent = value;
      tr.append(td);
    });
    fragment.append(tr);
  });
  rows.append(fragment);
  weeklyBtn.classList.toggle('active',view==='weekly');
  dailyBtn.classList.toggle('active',view==='daily');
  weeklyBtn.setAttribute('aria-pressed',String(view==='weekly'));
  dailyBtn.setAttribute('aria-pressed',String(view==='daily'));
  document.querySelector('#daily-picker').hidden = view !== 'daily';
}
function setView(next) {view=next;render();}
weeklyBtn.addEventListener('click',()=>setView('weekly'));
dailyBtn.addEventListener('click',()=>setView('daily'));
daySelect.addEventListener('change',render);
form.addEventListener('submit',event => {
  event.preventDefault();
  error.hidden = true;
  const subjects = [...new Set(document.querySelector('#subjects').value.split(',').map(s=>s.trim()).filter(Boolean))];
  const hoursRaw = document.querySelector('#hours').value.trim();
  const hours = Number(hoursRaw);
  if (!subjects.length) {error.textContent='Enter at least one subject.';error.hidden=false;return;}
  if (!hoursRaw || !Number.isFinite(hours) || hours < .5 || hours > 8) {error.textContent='Enter study hours between 0.5 and 8.';error.hidden=false;return;}
  const difficult = document.querySelector('#difficult').value.trim();
  const priority = subjects.find(s=>s.toLowerCase()===difficult.toLowerCase());
  const weighted = priority ? [...subjects,priority] : subjects;
  const dailyMinutes = Math.round(hours * 60);
  const schedule = [];
  days.forEach((day,dayIndex)=>{
    let elapsed=0,subjectIndex=dayIndex;
    while(elapsed<dailyMinutes){
      const duration=Math.min(45,dailyMinutes-elapsed);
      if(duration<15)break;
      schedule.push({day,start:formatTime(elapsed),end:formatTime(elapsed+duration),subject:weighted[subjectIndex%weighted.length]});
      elapsed+=duration; subjectIndex++;
      if(dailyMinutes-elapsed>10)elapsed+=10;
    }
  });
  timetable=schedule;
  daySelect.replaceChildren(...days.map(day=>{const opt=document.createElement('option');opt.value=day;opt.textContent=day;return opt;}));
  document.querySelector('#summary').textContent=`${subjects.length} subjects · ${hours} hours/day · ${timetable.length} sessions · 6 days`;
  results.hidden=false;
  download.disabled=false;
  setView('weekly');
  results.scrollIntoView({behavior:'smooth',block:'start'});
});
function csvCell(value){return `"${String(value).replaceAll('"','""')}"`;}
download.addEventListener('click',()=>{
  if(!timetable.length)return;
  const csv = [['Day','Start Time','End Time','Subject'], ...timetable.map(r=>[r.day,r.start,r.end,r.subject])].map(row=>row.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  const a = document.createElement('a');
  a.href=url;a.download='study_timetable.csv';document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
});
