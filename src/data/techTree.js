// The skills tech tree. Each node sits in a lane (a branch of the tree) at a
// column (how far along the branch) and a row (its height in the tree, in node
// rows, can be fractional). `requires` draws the lines from earlier skills.
// Which missions used a skill comes from the `tech` lists in missions.js.
// rows: the first and last node row in the lane
export const LANES = [
  { id: 'mobile', label: 'Mobile', rows: [0, 2.15] },
  { id: 'ai', label: 'AI & Data', rows: [3.15, 5] },
  { id: 'automation', label: 'Automation', rows: [6.3, 7.2] },
  { id: 'tools', label: 'Foundations', rows: [8.5, 8.5] },
]

export const COLUMNS = 5

export const SKILLS = [
  // Mobile
  { id: 'basics', label: 'C · C++ · Java', col: 0, row: 0.5, requires: [] },
  { id: 'figma', label: 'Figma (UI/UX)', col: 0, row: 1.7, requires: [] },
  { id: 'dart', label: 'Dart', col: 1, row: 0.5, requires: ['basics'] },
  { id: 'flutter', label: 'Flutter', col: 2, row: 1, requires: ['dart', 'figma'] },
  { id: 'getx', label: 'GetX', col: 3, row: 0, requires: ['flutter'] },
  { id: 'rest', label: 'REST APIs · Dio', col: 3, row: 1, requires: ['flutter'] },
  { id: 'firebase', label: 'Firebase', col: 3, row: 2, requires: ['flutter'] },
  { id: 'payments', label: 'ABA PayWay · KHQR', col: 4, row: 0.5, requires: ['rest'] },
  { id: 'qr', label: 'QR · Geofencing', col: 4, row: 2.15, requires: ['flutter'] },

  // AI & Data
  { id: 'python', label: 'Python', col: 0, row: 3.6, requires: [] },
  { id: 'pandas', label: 'Pandas · NumPy', col: 1, row: 3.15, requires: ['python'] },
  { id: 'roboflow', label: 'Roboflow', col: 1, row: 4.1, requires: ['python'] },
  { id: 'opencv', label: 'OpenCV', col: 2, row: 3.15, requires: ['pandas'] },
  { id: 'pytorch', label: 'PyTorch', col: 3, row: 3.15, requires: ['opencv'] },
  { id: 'yolo', label: 'YOLOv8', col: 4, row: 3.6, requires: ['pytorch', 'roboflow'] },
  { id: 'sql', label: 'SQL', col: 0, row: 5, requires: [] },
  { id: 'mysql', label: 'MySQL', col: 1, row: 5, requires: ['sql'] },

  // Automation
  { id: 'o365', label: 'Office 365', col: 0, row: 6.75, requires: [] },
  { id: 'powerapps', label: 'Power Apps', col: 1, row: 6.75, requires: ['o365'] },
  { id: 'sharepoint', label: 'SharePoint', col: 2, row: 6.3, requires: ['powerapps'] },
  { id: 'automate', label: 'Power Automate', col: 2, row: 7.2, requires: ['powerapps'] },

  // Foundations
  { id: 'web', label: 'HTML · CSS · JavaScript', col: 0, row: 8.5, requires: [] },
  { id: 'git', label: 'Git · GitHub', col: 1, row: 8.5, requires: [] },
]

export const SKILL_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s]))

// a skill plus everything leading up to it
export function withPrerequisites(id, out = new Set()) {
  if (out.has(id)) return out
  out.add(id)
  for (const req of SKILL_BY_ID[id]?.requires ?? []) withPrerequisites(req, out)
  return out
}
