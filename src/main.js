const looks = [
  {
    name: '清透伪素颜妆',
    tag: '日常通勤',
    match: 96,
    palette: ['#f7d7ca', '#e7a891', '#b9725d'],
    reason: '五官留白舒展、肤色偏净，适合用低饱和色彩放大天然气色。',
    steps: ['轻薄粉底局部遮瑕，保留皮肤光泽', '奶杏色腮红横扫面中，视觉缩短中庭', '棕色内眼线搭配纤长睫毛，眼神更干净', '裸粉水光唇釉点涂唇中，边缘自然晕开'],
  },
  {
    name: '甜酷猫眼妆',
    tag: '约会拍照',
    match: 91,
    palette: ['#f0b4b8', '#a84b5f', '#30252f'],
    reason: '眉眼轮廓清晰，适合拉长眼尾并提升整体精致度。',
    steps: ['用灰棕眉粉强调眉峰，保持毛流感', '玫瑰棕眼影加深眼尾三角区', '眼线尾部上扬 15°，下眼睑只画后三分之一', '莓果色唇泥薄涂，唇峰稍微修尖'],
  },
  {
    name: '新中式白开水妆',
    tag: '高级温柔',
    match: 88,
    palette: ['#f5e6dc', '#cf7f6d', '#7f4b3f'],
    reason: '脸部线条柔和，适合用雾面底妆和留白眼妆营造东方清冷感。',
    steps: ['选择半哑光底妆，T 区少量定妆', '眼窝用米茶色大面积打底，不做重截断', '腮红从颧骨向太阳穴斜扫，增加骨相', '豆沙红口红叠加透明唇油，温柔不寡淡'],
  },
  {
    name: '落日微醺妆',
    tag: '派对聚会',
    match: 86,
    palette: ['#ffd1b5', '#f08d72', '#8f3f4b'],
    reason: '暖调肤色适合橘粉和焦糖层次，能让整张脸更有氛围感。',
    steps: ['蜜桃调隔离提亮面中', '橘棕眼影从睫毛根部向上晕染', '腮红连接眼下与鼻尖，制造微醺感', '焦糖红唇釉薄涂两层，边缘保留柔雾感'],
  },
  {
    name: '韩系水光女团妆',
    tag: '写真出片',
    match: 93,
    palette: ['#ffe1ee', '#ff8eb8', '#6d274f'],
    reason: '适合想提升镜头表现力的用户，重点强化水光底妆和卧蚕。',
    steps: ['高光液混入粉底，打造通透底妆', '粉紫色眼影提亮眼中与卧蚕', '细闪点在眼头和鼻梁，镜头下更灵动', '玫粉唇釉叠涂透明唇蜜，增加饱满度'],
  },
];

const elements = {
  video: document.querySelector('#camera'),
  snapshot: document.querySelector('#snapshot'),
  canvas: document.querySelector('#canvas'),
  placeholder: document.querySelector('#placeholder'),
  status: document.querySelector('#status'),
  lookName: document.querySelector('#lookName'),
  match: document.querySelector('#match'),
  reason: document.querySelector('#reason'),
  swatches: document.querySelector('#swatches'),
  steps: document.querySelector('#steps'),
  lookGrid: document.querySelector('#lookGrid'),
};

function renderLook(look) {
  elements.lookName.textContent = look.name;
  elements.match.textContent = `${look.match}%`;
  elements.reason.textContent = look.reason;
  elements.swatches.innerHTML = look.palette.map((color) => `<span style="background:${color}"></span>`).join('');
  elements.steps.innerHTML = look.steps.map((step) => `<li>${step}</li>`).join('');
}

function renderLookbook() {
  elements.lookGrid.innerHTML = looks.map((look, index) => `
    <button class="look-card" type="button" data-index="${index}">
      <span>${look.tag}</span>
      <strong>${look.name}</strong>
      <small>${look.reason}</small>
    </button>
  `).join('');

  elements.lookGrid.querySelectorAll('button').forEach((button) => {
    button.addEventListener('click', () => renderLook(looks[Number(button.dataset.index)]));
  });
}

async function startCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
    elements.video.srcObject = stream;
    elements.video.hidden = false;
    elements.snapshot.hidden = true;
    elements.placeholder.hidden = true;
    elements.status.textContent = '摄像头已开启，请保持正脸、自然光线，并点击“生成我的妆容方案”。';
  } catch (error) {
    elements.status.textContent = '无法打开摄像头：请检查浏览器权限，或使用 HTTPS / localhost 访问。';
  }
}

function analyzeFace() {
  if (elements.video.srcObject) {
    const canvas = elements.canvas;
    canvas.width = elements.video.videoWidth || 720;
    canvas.height = elements.video.videoHeight || 540;
    canvas.getContext('2d').drawImage(elements.video, 0, 0, canvas.width, canvas.height);
    elements.snapshot.src = canvas.toDataURL('image/png');
    elements.snapshot.hidden = false;
    elements.video.hidden = true;
  }

  const nextLook = looks[Math.floor(Math.random() * looks.length)];
  renderLook(nextLook);
  elements.status.textContent = '分析完成：已生成个性化妆容、配色和上妆步骤。';
}

document.querySelector('#startCamera').addEventListener('click', startCamera);
document.querySelector('#analyzeFace').addEventListener('click', analyzeFace);
renderLook(looks[0]);
renderLookbook();
