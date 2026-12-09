export const MAX_HABITS = 10;

export const TONES = [
  { color: '#4772FA', background: '#EBF0FF' },
  { color: '#23A455', background: '#EAF8EF' },
  { color: '#E88600', background: '#FFF4E2' },
  { color: '#EF6C35', background: '#FFF0E9' },
  { color: '#8155C5', background: '#F2EDFB' },
  { color: '#008F8F', background: '#E7F6F6' }
];

export const HABIT_ICON_OPTIONS = [
  { key: 'book', label: '读' },
  { key: 'activity', label: '动' },
  { key: 'sunrise', label: '早' },
  { key: 'droplet', label: '水' },
  { key: 'type', label: '字' },
  { key: 'lotus', label: '静' },
  { key: 'ledger', label: '账' },
  { key: 'moon', label: '月' },
  { key: 'dumbbell', label: '练' },
  { key: 'music', label: '乐' },
  { key: 'brush', label: '画' },
  { key: 'leaf', label: '叶' },
  { key: 'pill', label: '药' },
  { key: 'code', label: '码' },
  { key: 'walk', label: '走' },
  { key: 'bike', label: '骑' },
  { key: 'zzz', label: '眠' },
  { key: 'coffee', label: '咖' },
  { key: 'smile', label: '笑' },
  { key: 'heart', label: '心' },
  { key: 'star', label: '星' },
  { key: 'target', label: '靶' },
  { key: 'pen', label: '写' },
  { key: 'phoneoff', label: '离' },
  { key: 'sun', label: '阳' },
  { key: 'alarm', label: '钟' },
  { key: 'award', label: '奖' },
  { key: 'gift', label: '礼' },
  { key: 'apple', label: '果' },
  { key: 'briefcase', label: '工' },
  { key: 'bag', label: '购' },
  { key: 'home', label: '家' }
];

export function habitIconLabel(icon: string) {
  return HABIT_ICON_OPTIONS.find(item => item.key === icon)?.label || '习';
}
