/* =============================================================================
 * 紫微斗數 結構標記  ziwei-structure.js
 * 小六太乙 · 紫微斗數盤工具
 *
 * 只「算結構」，不寫斷語：
 *   - 本命結構標記（空劫四結構、截空、祿存乘旺單守、四煞交叉、昌曲左右同宮、
 *     紫微見不見左右、天府實庫、財蔭夾印、日月、魁鉞、主星固定結構、雜曜…）
 *   - 行運提示（指定年份：大限／流年命宮落點、拱制年份、七殺流鉞年、四化三層效期…）
 * 判讀依據整理自占驗派研究筆記；斷語內容留在解盤技能，不放在公開工具頁。
 * 輸入為 ziwei-engine.js 的 computeChart() 結果。純函式，瀏覽器與 node 皆可用。
 * ============================================================================= */
(function (global, factory) {
  typeof module !== 'undefined' && module.exports ? (module.exports = factory())
    : (global.ziweiStructure = factory());
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const ZHI = '子丑寅卯辰巳午未申酉戌亥';
  const GAN = '甲乙丙丁戊己庚辛壬癸';
  const SHA4 = ['擎羊', '陀羅', '火星', '鈴星'];
  const KUI_YUE = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [6, 2], [3, 5], [3, 5]]; // 甲..癸 天魁/天鉞（同引擎）
  const md = n => ((n % 12) + 12) % 12;

  function helpers(c) {
    const P = z => c.palaces[md(z)];
    const has = (z, n) => P(z).stars.some(s => s.name === n);
    const hasAny = (z, arr) => arr.some(n => has(z, n));
    const find = n => { for (let z = 0; z < 12; z++) if (has(z, n)) return z; return -1; };
    const majors = z => P(z).stars.filter(s => s.type === '主').map(s => s.name);
    const hua = (z, h) => P(z).stars.some(s => s.hua === h);
    const san = z => [md(z), md(z + 4), md(z + 8)];          // 「會」＝三方（不含對宮）
    const sz = z => [md(z), md(z + 4), md(z + 8), md(z + 6)]; // 三方四正
    const pn = z => P(z).palaceName;
    const lab = z => `${pn(z)}（${ZHI[md(z)]}）`;
    return { P, has, hasAny, find, majors, hua, san, sz, pn, lab };
  }

  // 空劫四結構（由出生時辰決定）
  function kongJie(c) {
    const H = helpers(c), kz = H.find('地空'), jz = H.find('地劫');
    const df = md(kz - jz), dd = Math.min(df, 12 - df);
    let type, aff;
    if (dd === 0) { type = '同宮'; aff = [kz]; }
    else if (dd === 2) { type = '夾制'; aff = [df === 2 ? md(jz + 1) : md(kz + 1)]; }
    else if (dd === 4) { type = '拱制'; aff = [md(kz + 4), md(kz + 8)].filter(x => x !== jz && [md(jz + 4), md(jz + 8)].includes(x)); }
    else { type = '交馳'; aff = [kz, jz]; }
    return { type, kong: kz, jie: jz, affected: aff };
  }

  // 主星固定結構（坐命時夥伴星必在的宮）
  const PARTNERS = {
    武曲: ['廉貞'], 廉貞: ['武曲'], 天同: ['武曲'], 天府: ['七殺', '天相'], 天相: ['破軍', '七殺', '天梁'],
    天梁: ['巨門'], 七殺: ['太陰', '破軍'], 破軍: ['巨門', '天相'], 貪狼: ['七殺', '破軍'], 太陰: ['太陽'], 巨門: ['太陽']
  };

  function analyze(c) {
    const H = helpers(c), tags = [];
    const add = (cat, key, label, zs) => tags.push({ cat, key, label, zhi: (zs || []).map(md) });
    const ming = c.mingGong;

    // ── 空亡 ──
    const kj = kongJie(c);
    add('空亡', 'kongjie', `空劫${kj.type}：${kj.affected.map(H.lab).join('、')}` , kj.affected.concat(kj.type === '同宮' ? [] : [kj.kong, kj.jie]));
    const jk = H.find('截空');
    if (jk >= 0) add('空亡', 'jiekong', `截空：${H.lab(jk)}`, [jk]);

    // ── 祿存與四煞 ──
    const lc = H.find('祿存');
    add('祿存四煞', H.majors(lc).length ? 'lucun_strong' : 'lucun_alone',
      `祿存${H.majors(lc).length ? '乘旺（同宮有主星）' : '單守（同宮無主星）'}：${H.lab(lc)}`, [lc]);
    const CROSS = [['火星', '擎羊'], ['鈴星', '陀羅'], ['火星', '陀羅'], ['鈴星', '擎羊']];
    CROSS.forEach(([a, b]) => { const z = H.find(a); if (z >= 0 && H.has(z, b)) add('祿存四煞', 'sha_cross', `${a}${b}同宮（交叉組）：${H.lab(z)}`, [z]); });
    if (!H.majors(ming).length) {
      ['火星', '鈴星', '擎羊', '陀羅', '祿存'].forEach(n => { if (H.has(ming, n)) add('祿存四煞', 'alone_ming', `${n}單守命宮`, [ming]); });
    }
    const tf = H.find('天府');
    const tfSha = SHA4.filter(n => H.has(tf, n));
    if (tfSha.length) add('祿存四煞', 'tianfu_sha', `天府與${tfSha.join('、')}同宮：${H.lab(tf)}`, [tf]);
    const tl = H.find('貪狼');
    const tlHL = ['火星', '鈴星'].filter(n => H.has(tl, n));
    if (tlHL.length) add('祿存四煞', 'tanlang_huoling', `貪狼與${tlHL.join('、')}同宮：${H.lab(tl)}`, [tl]);

    // ── 六吉 ──
    for (let z = 0; z < 12; z++) {
      if (H.has(z, '文昌') && H.has(z, '文曲')) add('六吉', 'changqu_same', `昌曲同宮：${H.lab(z)}`, [z]);
      if (H.has(z, '左輔') && H.has(z, '右弼')) add('六吉', 'zuoyou_same', `左右同宮：${H.lab(z)}`, [z]);
    }
    const zw = H.find('紫微');
    const zwZY = H.sz(zw).filter(z => H.hasAny(z, ['左輔', '右弼']));
    add('六吉', zwZY.length ? 'ziwei_zuoyou' : 'ziwei_nozuoyou',
      `紫微三方四正${zwZY.length ? '見' : '不見'}左右（紫微在${H.lab(zw)}）`, [zw].concat(zwZY));
    const mK = H.sz(ming).filter(z => H.has(z, '天魁')), mY = H.sz(ming).filter(z => H.has(z, '天鉞'));
    add('六吉', 'kuiyue', `命宮三方四正魁鉞：${mK.length && mY.length ? '齊見' : mK.length ? '只見天魁' : mY.length ? '只見天鉞' : '皆不見'}`, mK.concat(mY));

    // ── 主星結構 ──
    H.majors(ming).forEach(m => {
      (PARTNERS[m] || []).forEach(q => { const z = H.find(q); add('主星結構', 'partner', `命宮${m} → ${q}在${H.lab(z)}`, [ming, z]); });
    });
    // 天府庫（會＝三方）
    const tfSan = H.san(tf);
    const shi = tfSan.some(z => H.has(z, '祿存') || H.hua(z, '祿'));
    const kongZ = tfSan.filter(z => H.has(z, '地空') || H.has(z, '截空'));
    add('主星結構', shi ? 'tianfu_shi' : 'tianfu_noshi', `天府三方${shi ? '見' : '不見'}祿存或化祿（天府在${H.lab(tf)}）`, tfSan);
    if (kongZ.length) add('主星結構', 'tianfu_kong', `天府三方見地空／截空：${kongZ.map(H.lab).join('、')}（空庫判準待定）`, kongZ);
    // 財蔭夾印
    const tx = H.find('天相'), L = md(tx - 1), R = md(tx + 1);
    const cai = z => H.has(z, '祿存') || H.hua(z, '祿');
    if ((H.has(L, '天梁') && cai(R)) || (H.has(R, '天梁') && cai(L))) {
      const clean = !SHA4.some(n => H.has(tx, n)) && !SHA4.some(n => H.has(tx + 6, n));
      add('主星結構', clean ? 'caiyin' : 'caiyin_broken', `財蔭夾印${clean ? '' : '（同宮或對宮見煞）'}：天相在${H.lab(tx)}`, [tx, L, R]);
    }
    // 日月
    const sun = H.find('太陽'), moon = H.find('太陰');
    const sunW = sun >= 2 && sun <= 7;
    const moonB = (H.P(moon).stars.find(s => s.name === '太陰') || {}).brightness || '';
    add('主星結構', 'riyue', `日月：太陽在${H.lab(sun)}${sunW ? '旺' : '陷'}、太陰在${H.lab(moon)}${moonB}`, [sun, moon]);
    const sunKong = H.san(sun).filter(z => H.has(z, '地空'));
    if (sunKong.length) add('主星結構', 'sun_kong', `太陽三方見地空：${sunKong.map(H.lab).join('、')}`, [sun].concat(sunKong));
    // 七殺坐命：三方天鉞
    if (H.has(ming, '七殺')) {
      const y = H.san(ming).filter(z => H.has(z, '天鉞'));
      add('主星結構', y.length ? 'qisha_yue' : 'qisha_noyue', `七殺坐命，三方${y.length ? '見' : '不見'}天鉞`, y.length ? y : [ming]);
    }

    // ── 雜曜 ──
    if (H.hasAny(ming, ['孤辰', '寡宿'])) add('雜曜', 'gugua_ming', `孤辰／寡宿入命`, [ming]);
    for (let z = 0; z < 12; z++) if (H.has(z, '紅鸞') && H.has(z, '天姚')) add('雜曜', 'luan_yao', `紅鸞天姚同宮：${H.lab(z)}`, [z]);
    const tm = H.find('天馬');
    const tmLu = H.san(tm).some(z => H.hua(z, '祿')), tmKe = H.san(tm).some(z => H.hua(z, '科'));
    if (tmLu || tmKe) add('雜曜', 'tianma_hua', `天馬三方見${[tmLu ? '化祿' : '', tmKe ? '化科' : ''].filter(Boolean).join('、')}（天馬在${H.lab(tm)}）`, H.san(tm));
    const ys = H.find('陰煞');
    if (ys >= 0) add('雜曜', 'yinsha', `陰煞：${H.lab(ys)}`, [ys]);

    return { tags, kongjie: { type: kj.type, affected: kj.affected.map(z => ZHI[z]) }, jiekong: jk >= 0 ? ZHI[jk] : null, yinsha: ys >= 0 ? ZHI[ys] : null };
  }

  // 行運提示（指定西元年）
  function luck(c, year, opt) {
    opt = opt || {};
    const H = helpers(c), items = [], add = (cat, key, label, zs) => items.push({ cat, key, label, zhi: (zs || []).map(md) });
    const birthY = c.lunarBirthYear, age = year - birthY + 1;
    const da = c.daList.find(d => age >= d.start && age <= d.end);
    const daZ = da ? da.zhiIndex : -1;
    const lnZ = md(year - 4);
    const kj = kongJie(c), jk = H.find('截空');
    const yr = a => birthY + a - 1;

    // 四化三層效期
    add('四化三層', 'hua_layers', `生年四化：終身｜大限四化：${da ? `${da.start}–${da.end}歲（${yr(da.start)}–${yr(da.end)}）` : '未起運'}｜流年四化：${year}`, []);

    if (da) {
      add('大限', 'da_ming', `大限命宮：${H.lab(daZ)}（${da.start}–${da.end}歲）`, [daZ]);
      if (kj.affected.includes(daZ)) add('大限', 'da_kongjie', `大限命宮落在空劫${kj.type}之宮`, [daZ]);
      if (daZ === jk) add('大限', 'da_jiekong', `大限命宮落在截空宮`, [daZ]);
      if (H.hasAny(daZ, ['七殺', '破軍'])) add('大限', 'da_shapo', `大限命宮見${['七殺', '破軍'].filter(n => H.has(daZ, n)).join('、')}：前五年 ${yr(da.start)}–${yr(da.start + 4)}／後五年 ${yr(da.start + 5)}–${yr(da.end)}`, [daZ]);
      if (H.has(daZ, '太陰')) add('大限', 'da_taiyin', `大限命宮見太陰：應期偏後五年（${yr(da.start + 5)}–${yr(da.end)}）`, [daZ]);
    }
    add('流年', 'ln_ming', `流年命宮：${H.lab(lnZ)}（${year}，虛歲${age}）`, [lnZ]);
    if (kj.affected.includes(lnZ)) add('流年', 'ln_kongjie', `流年命宮落在空劫${kj.type}之宮`, [lnZ]);
    if (lnZ === jk) add('流年', 'ln_jiekong', `流年命宮落在截空宮`, [lnZ]);
    if (H.has(lnZ, '太陰')) add('流年', 'ln_taiyin', `流年命宮見太陰：應期偏下半年`, [lnZ]);
    const zs = ['天馬', '天刑', '紅鸞', '天姚', '華蓋', '陰煞'].filter(n => H.has(lnZ, n));
    if (zs.length) add('流年', 'ln_zayao', `流年命宮見${zs.join('、')}`, [lnZ]);

    // 拱制年份（命運落入拱制宮）
    if (kj.type === '拱制') {
      const t = kj.affected[0];
      const daHit = c.daList.filter(d => d.zhiIndex === t).map(d => `${d.start}–${d.end}歲（${yr(d.start)}–${yr(d.end)}）`);
      const lnHit = []; for (let y = year; y <= year + 36; y++) if (md(y - 4) === t) lnHit.push(y);
      add('拱制', 'gongzhi_years', `空劫拱制之宮 ${H.lab(t)}：大限 ${daHit.join('、') || '—'}；流年 ${lnHit.join('、')}`, [t]);
    }
    // 七殺坐命：流鉞入三方（候選讀法）
    if (H.has(c.mingGong, '七殺')) {
      const S = H.san(c.mingGong), ys = [];
      for (let y = year; y <= year + 20; y++) if (S.includes(KUI_YUE[((y - 4) % 10 + 10) % 10][1])) ys.push(y);
      add('候選', 'qisha_liuyue', `七殺坐命，流鉞入命宮三方之年（候選讀法，待裁定）：${ys.join('、')}`, S);
    }
    return { year, age, daxian: da ? { zhi: ZHI[daZ], start: da.start, end: da.end } : null, liunianZhi: ZHI[lnZ], items };
  }

  return { analyze, luck, kongJie };
}));
