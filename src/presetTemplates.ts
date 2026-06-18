import { v4 as uuidv4 } from 'uuid';
import type { Template, Shape, Viewport } from './types';

const defaultViewport: Viewport = { offsetX: 50, offsetY: 50, scale: 1 };

const makeRect = (x: number, y: number, w: number, h: number, fill: string, stroke: string, strokeWidth = 2): Shape => ({
  id: uuidv4(),
  type: 'rectangle',
  x, y, width: w, height: h,
  strokeColor: stroke,
  fillColor: fill,
  strokeWidth,
  opacity: 1,
  locked: false,
  hidden: false,
  name: `矩形-${Math.random().toString(36).slice(2, 8)}`,
});

const makeText = (x: number, y: number, text: string, fontSize = 16, color = '#000000'): Shape => {
  const w = text.length * fontSize * 0.6 + 20;
  return {
    id: uuidv4(),
    type: 'text',
    x, y,
    width: w,
    height: fontSize + 8,
    strokeColor: color,
    fillColor: 'transparent',
    strokeWidth: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    name: `文本-${Math.random().toString(36).slice(2, 8)}`,
    text,
    fontSize,
  };
};

const makeLine = (x1: number, y1: number, x2: number, y2: number, color = '#666666', width = 2): Shape => ({
  id: uuidv4(),
  type: 'line',
  x: Math.min(x1, x2),
  y: Math.min(y1, y2),
  width: Math.abs(x2 - x1),
  height: Math.abs(y2 - y1),
  strokeColor: color,
  fillColor: 'transparent',
  strokeWidth: width,
  opacity: 1,
  locked: false,
  hidden: false,
  name: `直线-${Math.random().toString(36).slice(2, 8)}`,
  startPoint: { x: x1, y: y1 },
  endPoint: { x: x2, y: y2 },
});

const makeCircle = (x: number, y: number, w: number, h: number, fill: string, stroke: string): Shape => ({
  id: uuidv4(),
  type: 'circle',
  x, y, width: w, height: h,
  strokeColor: stroke,
  fillColor: fill,
  strokeWidth: 2,
  opacity: 1,
  locked: false,
  hidden: false,
  name: `圆形-${Math.random().toString(36).slice(2, 8)}`,
});

const generateThumbnail = (shapes: Shape[]): string => {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 200;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 320, 200);

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  shapes.forEach((s) => {
    if (s.type === 'line') {
      minX = Math.min(minX, s.startPoint.x, s.endPoint.x);
      minY = Math.min(minY, s.startPoint.y, s.endPoint.y);
      maxX = Math.max(maxX, s.startPoint.x, s.endPoint.x);
      maxY = Math.max(maxY, s.startPoint.y, s.endPoint.y);
    } else if (s.type === 'pen') {
      s.points.forEach((p) => {
        minX = Math.min(minX, p.x);
        minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x);
        maxY = Math.max(maxY, p.y);
      });
    } else {
      minX = Math.min(minX, s.x);
      minY = Math.min(minY, s.y);
      maxX = Math.max(maxX, s.x + s.width);
      maxY = Math.max(maxY, s.y + s.height);
    }
  });

  const padding = 20;
  const contentW = maxX - minX || 1;
  const contentH = maxY - minY || 1;
  const scale = Math.min((320 - padding * 2) / contentW, (200 - padding * 2) / contentH, 1);
  const offsetX = padding - minX * scale + (320 - padding * 2 - contentW * scale) / 2;
  const offsetY = padding - minY * scale + (200 - padding * 2 - contentH * scale) / 2;

  const viewport = { offsetX, offsetY, scale };

  shapes.forEach((shape) => {
    if (shape.hidden) return;
    ctx.save();
    ctx.globalAlpha = shape.opacity;
    ctx.strokeStyle = shape.strokeColor;
    ctx.fillStyle = shape.fillColor;
    ctx.lineWidth = shape.strokeWidth * scale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (shape.type) {
      case 'pen':
        if (shape.points.length >= 2) {
          ctx.beginPath();
          ctx.moveTo(shape.points[0].x * scale + offsetX, shape.points[0].y * scale + offsetY);
          for (let i = 1; i < shape.points.length; i++) {
            ctx.lineTo(shape.points[i].x * scale + offsetX, shape.points[i].y * scale + offsetY);
          }
          ctx.stroke();
        }
        break;
      case 'rectangle':
        if (shape.fillColor !== 'transparent') {
          ctx.fillRect(shape.x * scale + offsetX, shape.y * scale + offsetY, shape.width * scale, shape.height * scale);
        }
        ctx.strokeRect(shape.x * scale + offsetX, shape.y * scale + offsetY, shape.width * scale, shape.height * scale);
        break;
      case 'circle': {
        const cx = (shape.x + shape.width / 2) * scale + offsetX;
        const cy = (shape.y + shape.height / 2) * scale + offsetY;
        const rx = Math.abs(shape.width / 2) * scale;
        const ry = Math.abs(shape.height / 2) * scale;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        if (shape.fillColor !== 'transparent') ctx.fill();
        ctx.stroke();
        break;
      }
      case 'line':
        ctx.beginPath();
        ctx.moveTo(shape.startPoint.x * scale + offsetX, shape.startPoint.y * scale + offsetY);
        ctx.lineTo(shape.endPoint.x * scale + offsetX, shape.endPoint.y * scale + offsetY);
        ctx.stroke();
        break;
      case 'text':
        ctx.font = `${shape.fontSize * scale}px sans-serif`;
        ctx.textBaseline = 'top';
        ctx.fillStyle = shape.strokeColor;
        ctx.fillText(shape.text, shape.x * scale + offsetX, shape.y * scale + offsetY);
        break;
    }
    ctx.restore();
  });

  return canvas.toDataURL('image/png');
};

const createMindMap = (): Shape[] => {
  const shapes: Shape[] = [];
  shapes.push(makeCircle(380, 180, 140, 80, '#3b82f6', '#1d4ed8'));
  shapes.push(makeText(400, 205, '中心主题', 20, '#ffffff'));

  const nodes = [
    { x: 100, y: 60, text: '分支一', color: '#10b981', stroke: '#059669' },
    { x: 660, y: 60, text: '分支二', color: '#f59e0b', stroke: '#d97706' },
    { x: 100, y: 300, text: '分支三', color: '#ef4444', stroke: '#dc2626' },
    { x: 660, y: 300, text: '分支四', color: '#8b5cf6', stroke: '#7c3aed' },
  ];

  nodes.forEach((n) => {
    shapes.push(makeRect(n.x, n.y, 140, 60, n.color, n.stroke));
    shapes.push(makeText(n.x + 30, n.y + 18, n.text, 16, '#ffffff'));
    shapes.push(makeLine(380 + 70, 180 + 40, n.x + 70, n.y + 30, n.stroke, 2));
  });

  const subNodes = [
    { px: 100, py: 60, subs: [{ x: 0, y: -60, text: '子主题 1' }, { x: 0, y: 120, text: '子主题 2' }] },
    { px: 660, py: 60, subs: [{ x: 0, y: -60, text: '子主题 1' }, { x: 0, y: 120, text: '子主题 2' }] },
  ];

  subNodes.forEach((group) => {
    group.subs.forEach((s) => {
      shapes.push(makeRect(group.px + s.x, group.py + s.y, 100, 40, '#f3f4f6', '#9ca3af'));
      shapes.push(makeText(group.px + s.x + 15, group.py + s.y + 10, s.text, 14));
      shapes.push(makeLine(group.px + 70, group.py + 30, group.px + s.x + 50, group.py + s.y + 20, '#9ca3af', 1));
    });
  });

  return shapes;
};

const createFlowchart = (): Shape[] => {
  const shapes: Shape[] = [];
  const nodeW = 160, nodeH = 60;
  const cx = 380;

  shapes.push(makeCircle(cx - 40, 30, 80, 60, '#10b981', '#059669'));
  shapes.push(makeText(cx - 15, 50, '开始', 16, '#ffffff'));

  shapes.push(makeLine(cx, 90, cx, 130, '#374151', 2));

  shapes.push(makeRect(cx - nodeW / 2, 130, nodeW, nodeH, '#3b82f6', '#1d4ed8'));
  shapes.push(makeText(cx - 45, 150, '输入数据', 16, '#ffffff'));

  shapes.push(makeLine(cx, 190, cx, 230, '#374151', 2));

  shapes.push(makeCircle(cx - nodeW / 2, 230, nodeW, nodeH, '#f59e0b', '#d97706'));
  shapes.push(makeText(cx - 55, 252, '条件判断?', 16, '#ffffff'));

  shapes.push(makeLine(cx - nodeW / 2, 260, 150, 260, '#374151', 2));
  shapes.push(makeLine(150, 260, 150, 330, '#374151', 2));

  shapes.push(makeRect(70, 330, 160, nodeH, '#ef4444', '#dc2626'));
  shapes.push(makeText(95, 350, '处理A', 16, '#ffffff'));
  shapes.push(makeText(175, 275, '否', 14, '#ef4444'));

  shapes.push(makeLine(cx + nodeW / 2, 260, 610, 260, '#374151', 2));
  shapes.push(makeLine(610, 260, 610, 330, '#374151', 2));

  shapes.push(makeRect(530, 330, 160, nodeH, '#10b981', '#059669'));
  shapes.push(makeText(555, 350, '处理B', 16, '#ffffff'));
  shapes.push(makeText(570, 275, '是', 14, '#10b981'));

  shapes.push(makeLine(150, 390, 150, 460, '#374151', 2));
  shapes.push(makeLine(610, 390, 610, 460, '#374151', 2));
  shapes.push(makeLine(150, 460, 380, 460, '#374151', 2));

  shapes.push(makeRect(cx - nodeW / 2, 460, nodeW, nodeH, '#8b5cf6', '#7c3aed'));
  shapes.push(makeText(cx - 30, 480, '输出结果', 16, '#ffffff'));

  shapes.push(makeLine(cx, 520, cx, 560, '#374151', 2));

  shapes.push(makeCircle(cx - 40, 560, 80, 60, '#6b7280', '#4b5563'));
  shapes.push(makeText(cx - 15, 580, '结束', 16, '#ffffff'));

  return shapes;
};

const createSwimlane = (): Shape[] => {
  const shapes: Shape[] = [];
  const laneW = 760, laneH = 140;
  const labelW = 100;

  const lanes = [
    { y: 30, color: '#dbeafe', label: '产品部', labelColor: '#1d4ed8' },
    { y: 170, color: '#dcfce7', label: '研发部', labelColor: '#166534' },
    { y: 310, color: '#fef3c7', label: '运营部', labelColor: '#92400e' },
  ];

  lanes.forEach((lane) => {
    shapes.push(makeRect(labelW, lane.y, laneW - labelW, laneH, lane.color, '#9ca3af', 1));
    shapes.push(makeRect(0, lane.y, labelW, laneH, lane.color, '#9ca3af', 1));
    shapes.push(makeText(15, lane.y + laneH / 2 - 10, lane.label, 16, lane.labelColor));
  });

  shapes.push(makeRect(150, 50, 120, 50, '#3b82f6', '#1d4ed8'));
  shapes.push(makeText(170, 65, '需求提出', 14, '#ffffff'));

  shapes.push(makeLine(270, 75, 360, 75, '#374151', 2));

  shapes.push(makeRect(360, 50, 120, 50, '#8b5cf6', '#7c3aed'));
  shapes.push(makeText(375, 65, '需求评审', 14, '#ffffff'));

  shapes.push(makeLine(480, 75, 480, 215, '#374151', 2));

  shapes.push(makeRect(380, 210, 120, 50, '#10b981', '#059669'));
  shapes.push(makeText(405, 225, '开发实现', 14, '#ffffff'));

  shapes.push(makeLine(440, 260, 440, 350, '#374151', 2));

  shapes.push(makeRect(380, 350, 120, 50, '#f59e0b', '#d97706'));
  shapes.push(makeText(405, 365, '上线运营', 14, '#ffffff'));

  shapes.push(makeLine(500, 375, 620, 375, '#374151', 2));

  shapes.push(makeRect(620, 350, 120, 50, '#ef4444', '#dc2626'));
  shapes.push(makeText(635, 365, '数据反馈', 14, '#ffffff'));

  return shapes;
};

const createGantt = (): Shape[] => {
  const shapes: Shape[] = [];
  const startX = 140, startY = 40;
  const rowH = 45, colW = 70;
  const months = ['1月', '2月', '3月', '4月', '5月', '6月'];
  const tasks = [
    { name: '需求分析', month: 0, len: 1.5, color: '#3b82f6' },
    { name: '设计', month: 1, len: 1.5, color: '#8b5cf6' },
    { name: '开发', month: 2, len: 3, color: '#10b981' },
    { name: '测试', month: 3.5, len: 1.5, color: '#f59e0b' },
    { name: '上线', month: 5, len: 1, color: '#ef4444' },
  ];

  months.forEach((m, i) => {
    shapes.push(makeRect(startX + i * colW, startY, colW, 30, '#f3f4f6', '#d1d5db', 1));
    shapes.push(makeText(startX + i * colW + 20, startY + 5, m, 14));
  });

  tasks.forEach((t, i) => {
    const y = startY + 30 + i * rowH + 5;
    shapes.push(makeRect(0, y, startX, rowH - 10, '#f9fafb', '#e5e7eb', 1));
    shapes.push(makeText(20, y + 8, t.name, 14));
    shapes.push(makeRect(startX + t.month * colW + 2, y, t.len * colW - 4, rowH - 14, t.color, t.color, 1));
  });

  shapes.push(makeRect(0, startY, startX, 30, '#e5e7eb', '#d1d5db', 1));
  shapes.push(makeText(40, startY + 5, '任务/时间', 14));

  return shapes;
};

const createOrgChart = (): Shape[] => {
  const shapes: Shape[] = [];
  const nodeW = 140, nodeH = 60;

  shapes.push(makeRect(330, 20, nodeW, nodeH, '#1e3a8a', '#1e40af'));
  shapes.push(makeText(355, 40, 'CEO', 18, '#ffffff'));

  shapes.push(makeLine(400, 80, 400, 120, '#374151', 2));
  shapes.push(makeLine(180, 120, 620, 120, '#374151', 2));

  const vps = [
    { x: 110, name: 'CTO', color: '#3b82f6' },
    { x: 330, name: 'COO', color: '#10b981' },
    { x: 550, name: 'CFO', color: '#f59e0b' },
  ];

  vps.forEach((vp) => {
    shapes.push(makeLine(vp.x + nodeW / 2, 120, vp.x + nodeW / 2, 150, '#374151', 2));
    shapes.push(makeRect(vp.x, 150, nodeW, nodeH, vp.color, vp.color));
    shapes.push(makeText(vp.x + 45, 170, vp.name, 16, '#ffffff'));
  });

  shapes.push(makeLine(180, 210, 180, 250, '#374151', 2));
  shapes.push(makeLine(70, 250, 290, 250, '#374151', 2));

  const devs = [
    { x: 20, name: '前端组' },
    { x: 145, name: '后端组' },
    { x: 270, name: '测试组' },
  ];
  devs.forEach((d) => {
    shapes.push(makeLine(d.x + 50, 250, d.x + 50, 280, '#374151', 2));
    shapes.push(makeRect(d.x, 280, 100, 45, '#dbeafe', '#93c5fd'));
    shapes.push(makeText(d.x + 20, 293, d.name, 14));
  });

  shapes.push(makeLine(400, 210, 400, 250, '#374151', 2));
  shapes.push(makeLine(290, 250, 510, 250, '#374151', 2));

  const ops = [
    { x: 240, name: '市场部' },
    { x: 365, name: '人事部' },
    { x: 490, name: '行政部' },
  ];
  ops.forEach((o) => {
    shapes.push(makeLine(o.x + 50, 250, o.x + 50, 280, '#374151', 2));
    shapes.push(makeRect(o.x, 280, 100, 45, '#dcfce7', '#86efac'));
    shapes.push(makeText(o.x + 20, 293, o.name, 14));
  });

  shapes.push(makeLine(620, 210, 620, 280, '#374151', 2));
  shapes.push(makeRect(570, 280, 100, 45, '#fef3c7', '#fcd34d'));
  shapes.push(makeText(595, 293, '财务部', 14));

  return shapes;
};

const templateConfigs = [
  { name: '思维导图', description: '用于发散思维、头脑风暴的层级化图表', createFn: createMindMap },
  { name: '流程图', description: '标准流程符号描述业务或算法流程', createFn: createFlowchart },
  { name: '泳道图', description: '按部门/角色划分的跨职能流程图', createFn: createSwimlane },
  { name: '甘特图', description: '项目进度时间规划与任务排期表', createFn: createGantt },
  { name: '组织架构图', description: '公司/团队的层级关系组织结构图', createFn: createOrgChart },
];

export const getPresetTemplates = (): Template[] => {
  return templateConfigs.map((config, index) => {
    const shapes = config.createFn();
    return {
      id: `preset-${index}`,
      name: config.name,
      description: config.description,
      thumbnail: '',
      shapes,
      viewport: { ...defaultViewport },
      isPreset: true,
      createdAt: Date.now(),
    };
  });
};

export const generateTemplateThumbnail = generateThumbnail;
