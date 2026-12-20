'use strict';
const $ = selector => document.querySelector(selector);
const arrow = '<svg aria-hidden="true"><use href="#arrow"/></svg>';
const key = 'physics-7-density-v1';
const fresh = () => tasks.map(t => ({value:'',unit:t.units ? Object.keys(t.units)[0] : '',status:''}));
let index = 0, records = fresh();
try {
  const data = JSON.parse(localStorage.getItem(key));
  if (data && tasks[data.index] && data.records?.length === tasks.length) {
    records = data.records;
    index = data.index;
  }
} catch {}
function save(){
  try { localStorage.setItem(key,JSON.stringify({index,records})); }
  catch { $('#storage').textContent = 'Прогресс доступен до закрытия страницы'; }
}
const count = () => records.filter(r => r.status === 'ok').length;
const number = i => String(i+1).padStart(2,'0');
const format = x => x.toLocaleString('ru-RU');
const labels = {ok:'Верно',bad:'Повторить','':'Не решено'};
const modal = $('#modal');
function update(){
  $('#score').textContent = count()+' из 9';
  $('#progress').style.setProperty('--done',100*count()/9+'%');
  $('#start span').textContent = count()===9?'Мои результаты':records.some(r=>r.value!=='')?'Продолжить тренировку':'Начать тренировку';
  $$('#list button').forEach((btn,i)=>{
    const status=records[i].status;
    btn.setAttribute('aria-current',i===index);
    btn.setAttribute('aria-label','Задача '+(i+1)+'. '+tasks[i].title+'. '+labels[status]);
    btn.querySelector('.status').textContent = status==='ok'?'✓':status==='bad'?'!':'';
  });
}
function $$(selector){return document.querySelectorAll(selector)}
$('#list').innerHTML = tasks.map((t,i)=>`<button class="folder" data-task="${i}"><span class="num">${number(i)}</span><span class="label">${t.title}</span><span class="status"></span></button>`).join('');
function densityLine(i){
  const entry=densities.find(d=>d[2]===i+1);
  return !entry || i===8 ? '' : `<button class="reference" data-open="table">${entry[0]} · ρ = ${format(entry[1])} кг/м³ ↗</button>`;
}
function inputs(t){
  if(t.options) return t.options.map((item,i)=>`<label class="option"><input type="radio" name="choice" value="${i}">${item}</label>`).join('');
  const units=Object.keys(t.units);
  return '<input type="text" inputmode="decimal" id="value" autocomplete="off" aria-label="Числовой ответ" placeholder="Введи число">'+
    (units.length>1 ? `<select id="unit" aria-label="Единица измерения">${units.map(unit=>`<option>${unit}</option>`).join('')}</select>`:`<span class="unit">${units[0]}</span>`);
}
function render(){
  const t=tasks[index], r=records[index];
  $('#task').innerHTML=`
    <div class="taskHead"><h2>Задача ${number(index)}</h2><span>${t.topic}</span></div>
    <p class="condition">${t.text}</p>
    ${densityLine(index)}
    <form>
      <fieldset><legend>Твой ответ</legend><div class="answer">${inputs(t)}
      <button class="primary" type="submit">Проверить</button></div></fieldset>
      <div id="message" role="status"></div>
    </form>
    <details><summary>Подсказка</summary><div class="explain">${t.hint}</div></details>
    <details><summary>Пошаговое решение</summary><div class="explain">${t.steps.map(([name,step],i)=>`<p><b>${i+1}. ${name}</b>${step}</p>`).join('')}
      <p class="final">Ответ — ${t.answer}</p><p>${t.check}</p></div></details>
    <div class="turns"><button data-task="${index-1}" ${index===0?'disabled':''}>${arrow} Назад</button>
    ${index===8||count()===9?'<button data-open="results">Мои результаты '+arrow+'</button>':`<button data-task="${index+1}">Следующая задача ${arrow}</button>`}</div>`;
  if(t.units){
    $('#value').value=r.value;
    if($('#unit')) $('#unit').value=r.unit;
  }else $$('.option input').forEach(input=>input.checked=input.value===r.value);
  $('form').oninput=edit;
  $('form').onsubmit=grade;
  feedback();update();save();
}
function edit(){
  const r=records[index];
  r.value=$('#value')?.value ?? $('input:checked')?.value ?? '';
  if($('#unit')) r.unit=$('#unit').value;
  if(r.status==='ok' && count()===9 && index<8){
    $('.turns button:last-child').outerHTML=`<button data-task="${index+1}">Следующая задача ${arrow}</button>`;
  }
  r.status='';feedback();update();save();
}
function grade(event){
  event.preventDefault();
  const t=tasks[index],r=records[index];
  const raw=r.value.trim().replace(/(\d)[ \u00a0\u202f](?=\d{3}(?:[.,]|$))/g,'$1').replace(',','.');
  if(!raw || (t.units && !/^(?:\d+\.?\d*|\.\d+)$/.test(raw))){
    $('#message').textContent=t.units?'Введи число. Дробную часть можно отделить запятой или точкой.':'Выбери один из ответов.';
    return;
  }
  const ok=t.units ? Number(raw)===t.units[r.unit] : Number(raw)===t.correct;
  r.status=ok?'ok':'bad';
  feedback();update();save();
  if(count()===9) $('.turns button:last-child').outerHTML='<button data-open="results">Мои результаты '+arrow+'</button>';
}
function feedback(){
  const state=records[index].status, el=$('#message');
  el.className=state;
  el.textContent=state==='ok'?(count()===9?'Верно! Все 9 задач решены.':'Верно! '+tasks[index].answer):state==='bad'?
    ['Проверь, в каких единицах получился объём.','Сколько секунд в четырёх минутах?','В одном кубическом метре 1 000 дм³.','Проверь толщину в метрах и массу одного листа.','Переведи полтора часа в минуты.','Сравни массу шара с массой такого же сплошного шара.','Вычти массу пустого сосуда.','Раздели весь путь на общее время поездки.','Проверь массу картофеля в одном кузове.'].map(s=>'Пока неверно. '+s)[index]:'';
}
function go(i){
  if(!tasks[i]) return;
  if(modal.open) modal.close();
  index=i;render();
  $('#sheet').focus({preventScroll:true});
  $('#practice').scrollIntoView({block:'start'});
}
const rules=[
  ['С чего начать','<p>Выпиши известные величины вместе с единицами. Обозначь вопрос буквой и поставь рядом знак вопроса. Если даны граммы и сантиметры, используй г/см³. Если килограммы и метры — кг/м³.</p><p>Вырази неизвестное из формулы, подставь числа и запиши единицу ответа. Затем проверь, получится ли исходное число при обратном действии.</p>'],
  ['Плотность, масса и объём','<p>Плотность ρ (читается «ро») показывает массу единицы объёма. Буква m обозначает массу, заглавная V — объём.</p><div class="formula"><span>ρ = m / V</span><span>m = ρ × V</span><span>V = m / ρ</span></div><p>Чтобы найти массу, умножь плотность на объём. Чтобы узнать объём, раздели массу на плотность.</p><p>Если известны размеры прямоугольного бруска, перемножь длину, ширину и высоту в одинаковых единицах. V = a × b × c.</p>'],
  ['Скорость, путь и время','<p>Скорость v показывает, какой путь s проходит тело за единицу времени t. При равномерном движении за каждую секунду тело проходит одинаковый путь.</p><div class="formula"><span>v = s / t</span><span>s = v × t</span><span>t = s / v</span></div><p>Если путь дан в километрах, а время в часах, скорость получится в км/ч. Для м/с используй метры и секунды.</p>'],
  ['Средняя скорость','<p>Посчитай, сколько времени занял каждый участок. Учти время остановок, если они были. Сложи все расстояния и раздели на всё затраченное время.</p><div class="formula">v<sub>ср</sub> = (s₁ + s₂) / (t₁ + t₂)</div><p>Складывать скорости и делить на два можно только при равном времени движения на двух участках.</p>'],
  ['Перевод единиц','<p><b>Масса и длина</b>1 т = 1 000 кг. 1 кг = 1 000 г.<br>1 м = 10 дм = 100 см = 1 000 мм.</p><p><b>Объём и плотность</b>1 м³ = 1 000 дм³ = 1 000 000 см³.<br>1 дм³ = 1 л = 1 000 мл. 1 мл = 1 см³.<br>1 г/см³ = 1 000 кг/м³ = 1 кг/л.</p><p><b>Время и скорость</b>1 ч = 60 мин = 3 600 с. 1 мин = 60 с.<br>Из км/ч в м/с дели на 3,6. Для обратного перевода умножай на 3,6. Это следует из соотношения 1 км / 1 ч = 1 000 м / 3 600 с.</p>'],
  ['Как распознать полость','<p>Вычисли среднюю плотность тела по его массе и внешнему объёму. Сравни её с плотностью материала в тех же единицах. Если тело сделано из одного материала и его средняя плотность меньше табличной, внутри есть полость.</p><p>Чтобы найти её объём, вычти из внешнего объёма объём самого материала, равный m / ρ.</p>'],
  ['Как округлить число предметов','<p>Ориентируйся на вопрос. Если нужно уложиться в предел грузоподъёмности, возьми только целую часть. Если нужно увезти весь груз за один рейс, даже для небольшого остатка потребуется ещё одна машина.</p>']
];
function panel(page){
  const titles={rules:'Правила и формулы',table:'Таблица плотностей',results:'Мои результаты',reset:'Начать заново?'};
  $('#dialogTitle').textContent=titles[page];
  let html='';
  if(page==='rules'){
    html=rules.map(([name,body],i)=>`<details ${i===0?'open':''}><summary>${name}</summary><div class="explain">${body}</div></details>`).join('');
  }else if(page==='table'){
    html='<p>Значения для этого варианта. Выбирай столбец, в котором единицы совпадают с данными задачи.</p><table><thead><tr><th>Вещество</th><th>кг/м³</th><th>г/см³</th></tr></thead><tbody>'+
      densities.map(([name,d])=>`<tr><td>${name}</td><td>${format(d)}</td><td>${format(d/1000)}</td></tr>`).join('')+
      '</tbody></table><p>Плотности округлены по школьным таблицам. Для картофеля использовано значение из условия № 9.</p><p>Чтобы перевести кг/м³ в г/см³, раздели число на 1 000.</p>';
  }else if(page==='results'){
    html=`<p>Решено верно <b>${count()} из 9</b>. ${count()===9?'Вариант пройден!':'Выбери задачу, чтобы вернуться к ней.'}</p>`+
      tasks.map((t,i)=>`<button class="result" data-task="${i}"><span>${number(i)}. ${t.title}</span><span>${labels[records[i].status]} ↗</span></button>`).join('')+
      '<button class="reset" data-open="reset">Сбросить прогресс</button>';
  }else if(page==='reset'){
    html='<p>Все ответы и отметки по этому варианту будут удалены из браузера.</p><button class="primary" id="reset">Сбросить и начать заново</button><button class="reset" data-open="results">Отмена</button>';
  }
  $('#panel').innerHTML=html;
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;$('#close').focus();
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button) return;
  if(button.dataset.task!==undefined) go(Number(button.dataset.task));
  if(button.dataset.open) panel(button.dataset.open);
  if(button.id==='close') modal.close();
  if(button.id==='reset'){records=fresh();go(0)}
  if(button.id==='start'){
    if(count()===9) panel('results');
    else go(records[index].status==='ok'?records.findIndex(r=>r.status!=='ok'):index);
  }
});
modal.addEventListener('click',e=>{
  const b=modal.getBoundingClientRect();
  if(e.target===modal && (e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)) modal.close();
});
// A fixed torn edge, identical on reload.
let seed=821;
const random=()=> (seed=seed*16807%2147483647)/2147483647;
function tear(y,color){
  let points='0,60 ',drift=0;
  for(let x=0;x<=1444;x+=2){
    drift=.88*drift+(random()-.5)*8;
    points+=x+','+Math.round(y+drift+random()*6)+' ';
  }
  return '<polygon points="'+points+'1444,60" fill="'+color+'"/>';
}
$('.tear').innerHTML=tear(19,'#eae4d8')+tear(30,'#faf6ea');
render();
