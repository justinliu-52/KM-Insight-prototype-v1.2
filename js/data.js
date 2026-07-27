/**
 * KM Insight dashboard logic
 * Supports filtering by: timeRange, location, product, topic, service
 */

const DataModel = (function() {

  // Section
  const DIMENSIONS = {
    timeRange: ['7d','30d','90d','365d'],
    location: ['All','NA','EMEA','AP','LA'],
    product: ['All','ISG','IDG','MBG'],
    topic: ['All','Technical Knowledge','SOP','How-To','Product Knowledge'],
    service: ['All','Premier Support','Standard Warranty','Premium Care']
  };

  // Section
  function seededRandom(seed) {
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = ((h << 5) - h) + seed.charCodeAt(i) | 0;
    const x = Math.sin(h) * 10000;
    return x - Math.floor(x);
  }

  function hashFloat(seed, min, max) {
    return min + seededRandom(seed) * (max - min);
  }

  function hashInt(seed, min, max) {
    return Math.floor(hashFloat(seed, min, max + 0.999));
  }

  // Section
  function today() { return new Date('2026-06-08'); }
  function daysAgo(n) { const d = today(); d.setDate(d.getDate() - n); return d; }
  function formatDate(d) { return `${d.getMonth()+1}/${d.getDate()}`; }
  function formatDateLong(d) { const m = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']; return `${m[d.getMonth()]} ${d.getDate()}`; }

  // Section
  const MULTIPLIERS = {
    timeRange: { '7d': 0.25, '30d': 1, '90d': 3, '365d': 12 },
    location: { 'All': 1, 'NA': 0.38, 'EMEA': 0.28, 'AP': 0.22, 'LA': 0.12 },
    product: { 'All': 1, 'ISG': 0.35, 'IDG': 0.42, 'MBG': 0.23 },
    topic: { 'All': 1, 'Technical Knowledge': 0.45, 'SOP': 0.15, 'How-To': 0.25, 'Product Knowledge': 0.10 },
    service: { 'All': 1, 'Premier Support': 0.18, 'Standard Warranty': 0.52, 'Premium Care': 0.30 }
  };

  // Combined multiplier for a filter set
  function getMultiplier(filters) {
    return Object.keys(filters).reduce((acc, key) => {
      const val = filters[key];
      if (val && val !== 'All' && MULTIPLIERS[key] && MULTIPLIERS[key][val]) {
        return acc * MULTIPLIERS[key][val];
      }
      return acc;
    }, 1);
  }

  // Section
  const KPI_BASE = {
    totalViews: 1245600,
    helpfulPct: 84.5,
    activityRate: 42,
    slaCompliance: 96.2,
    totalArticles: 12480,
    drafts: 342,
    inReview: 156,
    published: 10892,
    archived: 1090,
    activeContributors: 87,
    newArticlesMonth: 203,
    avgReviewCycle: 3.2,
    pendingReviews: 156,
    brokenLinks: 14,
    expiring: 25,
    orphaned: 32,
    metadataIssues: 8,
    uniqueVisitors: 89200,
    avgTimeOnPage: 135, // seconds
    bounceRate: 38.5,
    pagesPerSession: 4.2,
    totalSearches: 85000,
    searchCTR: 72.3,
    zeroResultRate: 4.5,
    aiResolutionRate: 68.0,
    totalChannelCalls: 2340000,
    superAgentCalls: 890000,
    pdGuideCalls: 540000,
    nbaCalls: 420000,
    lenaCalls: 290000,
    openTasks: 47,
    overdueTasks: 12,
    avgResolutionDays: 3.2,
    closedThisMonth: 89,
    reopenRate: 4.5,
  };

  // Section
  function getKPIs(filters) {
    const m = getMultiplier(filters);
    const timeMul = MULTIPLIERS.timeRange[filters.timeRange || '30d'];
    const k = {};

    // Views/searches/channels scale by time AND dimensions
    k.totalViews = Math.round(KPI_BASE.totalViews * m);
    k.uniqueVisitors = Math.round(KPI_BASE.uniqueVisitors * m);
    k.totalSearches = Math.round(KPI_BASE.totalSearches * m);
    k.totalChannelCalls = Math.round(KPI_BASE.totalChannelCalls * m);
    k.superAgentCalls = Math.round(KPI_BASE.superAgentCalls * m);
    k.pdGuideCalls = Math.round(KPI_BASE.pdGuideCalls * m);
    k.nbaCalls = Math.round(KPI_BASE.nbaCalls * m);
    k.lenaCalls = Math.round(KPI_BASE.lenaCalls * m);

    // Section
    const articleMul = Math.sqrt(m); // dampen article count variation
    k.totalArticles = Math.round(KPI_BASE.totalArticles * articleMul);
    k.drafts = Math.round(KPI_BASE.drafts * articleMul);
    k.inReview = Math.round(KPI_BASE.inReview * articleMul);
    k.published = Math.round(KPI_BASE.published * articleMul);
    k.archived = Math.round(KPI_BASE.archived * articleMul);
    k.orphaned = Math.round(KPI_BASE.orphaned * articleMul);

    // Percentages vary slightly with filters
    k.helpfulPct = +(KPI_BASE.helpfulPct + hashFloat(filtersStr(filters)+'helpful', -3, 2)).toFixed(1);
    k.activityRate = +(KPI_BASE.activityRate + hashFloat(filtersStr(filters)+'activity', -3, 4)).toFixed(1);
    k.slaCompliance = +(KPI_BASE.slaCompliance + hashFloat(filtersStr(filters)+'sla', -2, 1)).toFixed(1);
    k.searchCTR = +(KPI_BASE.searchCTR + hashFloat(filtersStr(filters)+'ctr', -5, 4)).toFixed(1);
    k.zeroResultRate = +(KPI_BASE.zeroResultRate + hashFloat(filtersStr(filters)+'zero', -1, 2)).toFixed(1);
    k.aiResolutionRate = +(KPI_BASE.aiResolutionRate + hashFloat(filtersStr(filters)+'ai', -3, 3)).toFixed(1);
    k.bounceRate = +(KPI_BASE.bounceRate + hashFloat(filtersStr(filters)+'bounce', -3, 3)).toFixed(1);
    k.pagesPerSession = +(KPI_BASE.pagesPerSession + hashFloat(filtersStr(filters)+'pps', -0.3, 0.5)).toFixed(1);

    // Section
    k.activeContributors = Math.max(5, Math.round(KPI_BASE.activeContributors * Math.sqrt(m)));
    k.newArticlesMonth = Math.max(5, Math.round(KPI_BASE.newArticlesMonth * Math.sqrt(m)));
    k.pendingReviews = Math.max(5, Math.round(KPI_BASE.pendingReviews * Math.sqrt(m)));
    k.openTasks = Math.max(3, Math.round(KPI_BASE.openTasks * Math.sqrt(m)));
    k.overdueTasks = Math.max(0, Math.round(KPI_BASE.overdueTasks * Math.sqrt(m)));
    k.closedThisMonth = Math.max(5, Math.round(KPI_BASE.closedThisMonth * Math.sqrt(m)));

    // Absolute counts that don't scale with filters
    k.brokenLinks = Math.max(0, Math.round(KPI_BASE.brokenLinks + hashFloat(filtersStr(filters)+'broken', -3, 5)));
    k.expiring = Math.max(0, Math.round(KPI_BASE.expiring + hashFloat(filtersStr(filters)+'expire', -5, 8)));
    k.metadataIssues = Math.max(0, Math.round(KPI_BASE.metadataIssues + hashFloat(filtersStr(filters)+'meta', -2, 4)));

    // Time
    k.avgReviewCycle = +(KPI_BASE.avgReviewCycle + hashFloat(filtersStr(filters)+'review', -1, 1.5)).toFixed(1);
    k.avgResolutionDays = +(KPI_BASE.avgResolutionDays + hashFloat(filtersStr(filters)+'res', -0.5, 1)).toFixed(1);
    k.avgTimeOnPage = Math.round(KPI_BASE.avgTimeOnPage + hashFloat(filtersStr(filters)+'time', -15, 20));

    return k;
  }

  function filtersStr(f) {
    return `${f.timeRange}_${f.location}_${f.product}_${f.topic}_${f.service}`;
  }

  // Section
  function getDailyTrend(filters, days = 30) {
    const baseViews = 43000 * getMultiplier(filters);
    const result = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = daysAgo(i);
      const seed = filtersStr(filters) + i;
      const weekday = d.getDay();
      const weekendMul = (weekday === 0 || weekday === 6) ? 0.65 : 1;
      const noise = hashFloat(seed, 0.85, 1.15);
      const trend = 1 + (days - i) * 0.003; // slight growth
      const views = Math.round(baseViews * weekendMul * noise * trend);
      result.push({ date: formatDateLong(d), views, visitors: Math.round(views * hashFloat(seed+'v', 0.07, 0.09)) });
    }
    return result;
  }

  // Section
  function getMonthlyData(filters, months = 12) {
    const m = getMultiplier(filters);
    const labels = ['Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar','Apr','May','Jun'];
    const baseDraft = [280,290,310,300,320,315,330,325,340,335,350,342];
    const baseReview = [120,130,125,140,135,145,150,148,155,152,160,156];
    const basePub = [9800,9900,10000,10100,10200,10300,10400,10550,10680,10780,10850,10892];
    const baseArch = [800,820,850,870,900,920,950,970,1000,1030,1060,1090];

    const dampen = Math.sqrt(m);
    return {
      labels: labels.slice(-months),
      draft: baseDraft.slice(-months).map(v => Math.round(v * dampen)),
      review: baseReview.slice(-months).map(v => Math.round(v * dampen)),
      published: basePub.slice(-months).map(v => Math.round(v * dampen)),
      archived: baseArch.slice(-months).map(v => Math.round(v * dampen)),
    };
  }

  // Section
  function getTopicDistribution(filters) {
    const seed = filtersStr(filters);
    const base = [45, 25, 15, 10, 5];
    const labels = ['Device Issue Solving','How-To Guide','Parts Replacement SOP','HMM','Other'];
    // Jitter based on filters
    let values = base.map((v, i) => {
      const jitter = hashFloat(seed + 'topic' + i, -3, 3);
      return Math.max(2, v + jitter);
    });
    // Normalize to 100
    const sum = values.reduce((a, b) => a + b, 0);
    values = values.map(v => Math.round(v / sum * 100));
    // Adjust last to ensure exactly 100
    const total = values.slice(0, -1).reduce((a, b) => a + b, 0);
    values[values.length - 1] = 100 - total;
    return { labels, values };
  }

  // Section
  function getProductRanking(filters) {
    const base = [
      { name: 'ThinkPad', views: 285000 },
      { name: 'ThinkSystem', views: 240000 },
      { name: 'ThinkVision', views: 195000 },
      { name: 'Yoga', views: 165000 },
      { name: 'ideapad', views: 142000 },
      { name: 'Legion', views: 128000 },
      { name: 'ThinkCentre', views: 105000 },
      { name: 'ThinkStation', views: 88000 },
      { name: 'Moto', views: 72000 },
      { name: 'Tablet', views: 58000 },
    ];
    const m = getMultiplier(filters);
    // If specific product selected, boost it
    const seed = filtersStr(filters);
    return base.map((p, i) => {
      let mul = m;
      if (filters.product !== 'All') {
        const prodMap = { 'ISG': ['ThinkSystem','ThinkEdge','Storage','ThinkStation'],
          'IDG': ['ThinkPad','ThinkVision','Yoga','ideapad','Legion','ThinkCentre'],
          'MBG': ['Moto','Tablet','Motorola'] };
        const prods = prodMap[filters.product] || [];
        if (prods.includes(p.name)) mul *= 2.2;
        else mul *= 0.3;
      }
      const noise = hashFloat(seed + p.name, 0.9, 1.1);
      return { ...p, views: Math.round(p.views * mul * noise) };
    }).sort((a, b) => b.views - a.views);
  }

  // Section
  function getRegionData(filters) {
    const regions = ['North America','EMEA','Asia Pacific','Latin America'];
    const base = [473000, 349000, 274000, 149000];
    const m = getMultiplier(filters);
    return regions.map((r, i) => {
      let mul = m;
      if (filters.location !== 'All') {
        const locMap = { 'NA': 'North America', 'EMEA': 'EMEA', 'AP': 'Asia Pacific', 'LA': 'Latin America' };
        if (locMap[filters.location] === r) mul *= 2.5;
        else mul *= 0.35;
      }
      return { name: r, views: Math.round(base[i] * mul) };
    });
  }

  // Section
  function getSearchFunnel(filters) {
    const m = getMultiplier(filters);
    const searches = Math.round(KPI_BASE.totalSearches * m);
    const shown = Math.round(searches * 0.955);
    const clicked = Math.round(searches * 0.723);
    const helpful = Math.round(searches * 0.615);
    const resolved = Math.round(searches * 0.444);
    return { searches, shown, clicked, helpful, resolved };
  }

  // Section
  function getTopSearchTerms(filters) {
    const base = ['screen flickering','no power','firmware update','battery drain','driver download','blue screen','wifi issue','overheating','keyboard not working','slow performance'];
    const seed = filtersStr(filters);
    return base.map((term, i) => ({
      term,
      volume: Math.round((4200 - i * 280) * hashFloat(seed + term, 0.7, 1.3)),
      ctr: +(hashFloat(seed + term + 'ctr', 60, 92)).toFixed(1),
    }));
  }

  // Section
  function getZeroResultTerms(filters) {
    const base = [
      { term: 'Legion Go S Linux drivers', volume: 850, trend: '+35%', component: 'Software > Drivers' },
      { term: 'R34W-30 downgrade firmware', volume: 420, trend: '+18%', component: 'Display > Firmware' },
      { term: 'ThinkPad X1 Gen12 BIOS', volume: 310, trend: '+22%', component: 'System > BIOS' },
      { term: 'Yoga 9i stylus setup', volume: 280, trend: 'Flat', component: 'Accessories > Stylus' },
      { term: 'Chromebook recovery', volume: 195, trend: '+8%', component: 'OS > ChromeOS' },
      { term: 'ISG RAID config guide', volume: 165, trend: '+12%', component: 'Storage > RAID' },
      { term: 'ThinkPad dock firmware', volume: 142, trend: '+15%', component: 'Accessories > Dock' },
      { term: 'Legion laptop Linux dual boot', volume: 128, trend: '+20%', component: 'Software > OS' },
    ];
    const m = getMultiplier(filters);
    const seed = filtersStr(filters);
    return base.map((r, i) => ({
      ...r,
      volume: Math.max(20, Math.round(r.volume * m * hashFloat(seed + r.term, 0.6, 1.4))),
    }));
  }

  // Section
  function getContributors(filters) {
    const base = [
      { name: 'Zhang*', geo: 'AP-CAP', articles: 15, views: 24500, helpful: 92.1, rating: 'Exceeds' },
      { name: 'M. Smith', geo: 'NA-US', articles: 12, views: 18200, helpful: 89.5, rating: 'Meets' },
      { name: 'L. Muller', geo: 'EMEA-DACH', articles: 9, views: 22100, helpful: 94.0, rating: 'Exceeds' },
      { name: 'R. Patel', geo: 'NA-CA', articles: 8, views: 15300, helpful: 88.2, rating: 'Meets' },
      { name: 'A. Chen', geo: 'AP-CN', articles: 7, views: 12800, helpful: 91.3, rating: 'Exceeds' },
      { name: 'K. Suzuki', geo: 'AP-JP', articles: 6, views: 10500, helpful: 87.0, rating: 'Meets' },
      { name: 'J. Kim', geo: 'AP-KR', articles: 6, views: 9800, helpful: 85.5, rating: 'Meets' },
      { name: 'S. Brown', geo: 'EMEA-UK', articles: 5, views: 8200, helpful: 82.3, rating: 'Developing' },
      { name: 'Y. Tanaka', geo: 'AP-JP', articles: 4, views: 7600, helpful: 90.1, rating: 'Exceeds' },
      { name: 'D. Lee', geo: 'NA-US', articles: 4, views: 6900, helpful: 84.8, rating: 'Meets' },
    ];
    const m = Math.sqrt(getMultiplier(filters));
    const seed = filtersStr(filters);
    return base.map(c => ({
      ...c,
      articles: Math.max(1, Math.round(c.articles * m)),
      views: Math.round(c.views * m * hashFloat(seed + c.name, 0.85, 1.15)),
      helpful: +(c.helpful + hashFloat(seed + c.name + 'h', -2, 2)).toFixed(1),
    }));
  }

  // Section
  function getBadCaseTasks(filters) {
    const base = [
      { id: '#142', source: 'Portal FB', type: 'Incorrect info', article: 'No Power Troubleshooting', priority: 'P1', owner: 'Li', status: 'In Progress', attribution: 'Knowledge Issue', product: 'IDG' },
      { id: '#141', source: 'Zero Search', type: 'Missing coverage', article: 'Linux Driver Install Guide', priority: 'P1', owner: 'Wang', status: 'Open', attribution: 'Knowledge Issue', product: 'IDG' },
      { id: '#140', source: 'Channel FB', type: 'Low relevance', article: 'Battery Replacement SOP', priority: 'P2', owner: 'Chen', status: 'In Review', attribution: 'Knowledge Issue', product: 'IDG' },
      { id: '#139', source: 'Portal FB', type: 'Outdated steps', article: 'BIOS Update Procedure', priority: 'P2', owner: 'Li', status: 'Open', attribution: 'Knowledge Issue', product: 'IDG' },
      { id: '#138', source: 'NBA FB', type: 'Confusing text', article: 'Warranty Check Guide', priority: 'P3', owner: 'Smith', status: 'Blocked', attribution: 'Channel Issue', product: 'IDG' },
      { id: '#137', source: 'Portal FB', type: 'Missing details', article: 'Screen Flickering Fix', priority: 'P2', owner: 'Zhang*', status: 'Open', attribution: 'Knowledge Issue', product: 'IDG' },
      { id: '#136', source: 'Low CTR', type: 'Poor search match', article: 'Power Supply Check', priority: 'P3', owner: 'Patel', status: 'Closed', attribution: 'Agent Issue', product: 'IDG' },
      { id: '#135', source: 'Portal FB', type: 'Wrong product info', article: 'Memory Compatibility List', priority: 'P2', owner: 'Muller', status: 'In Progress', attribution: 'Knowledge Issue', product: 'ISG' },
      { id: '#134', source: 'Portal FB', type: 'Incorrect info', article: 'ThinkSystem SR650 Memory Replacement', priority: 'P1', owner: 'Admin_Li', status: 'Open', attribution: 'Knowledge Issue', product: 'ISG' },
      { id: '#133', source: 'Zero Search', type: 'Missing coverage', article: 'ThinkEdge SE350 RAID Config', priority: 'P1', owner: 'Patel', status: 'Open', attribution: 'Knowledge Issue', product: 'ISG' },
      { id: '#132', source: 'Channel FB', type: 'Low relevance', article: 'ThinkPad X1 Gen12 Dock Setup', priority: 'P2', owner: 'Zhang*', status: 'In Review', attribution: 'Knowledge Issue', product: 'IDG' },
      { id: '#131', source: 'NBA FB', type: 'Confusing text', article: 'ThinkVision R34W-30 Firmware', priority: 'P3', owner: 'Chen', status: 'Blocked', attribution: 'Channel Issue', product: 'IDG' },
      { id: '#130', source: 'Portal FB', type: 'Outdated steps', article: 'Yoga 9i Stylus Calibration', priority: 'P2', owner: 'Wang', status: 'In Progress', attribution: 'Knowledge Issue', product: 'IDG' },
      { id: '#129', source: 'Low CTR', type: 'Poor search match', article: 'Legion Go S Controller Pairing', priority: 'P3', owner: 'Kim', status: 'Closed', attribution: 'Agent Issue', product: 'IDG' },
      { id: '#128', source: 'Portal FB', type: 'Missing details', article: 'Moto G Power Battery Drain', priority: 'P2', owner: 'Lee', status: 'Open', attribution: 'Knowledge Issue', product: 'MBG' },
      { id: '#127', source: 'Zero Search', type: 'Missing coverage', article: 'Tablet P11 Pro Pen Not Responding', priority: 'P1', owner: 'Tanaka', status: 'Open', attribution: 'Knowledge Issue', product: 'MBG' },
      { id: '#126', source: 'Channel FB', type: 'Incorrect info', article: 'Chromebook Recovery Mode', priority: 'P2', owner: 'Brown', status: 'In Review', attribution: 'Knowledge Issue', product: 'MBG' },
      { id: '#125', source: 'Portal FB', type: 'Outdated steps', article: 'ThinkStation P620 GPU Swap', priority: 'P2', owner: 'Smith', status: 'Open', attribution: 'Knowledge Issue', product: 'ISG' },
      { id: '#124', source: 'NBA FB', type: 'Confusing text', article: 'ideapad Flex 5 Touchscreen Not Working', priority: 'P3', owner: 'Suzuki', status: 'Blocked', attribution: 'Channel Issue', product: 'IDG' },
      { id: '#123', source: 'Portal FB', type: 'Wrong product info', article: 'ThinkCentre M90q SSD Upgrade', priority: 'P2', owner: 'Muller', status: 'In Progress', attribution: 'Knowledge Issue', product: 'IDG' },
      { id: '#122', source: 'Low CTR', type: 'Poor search match', article: 'ThinkSystem Storage Pool Expansion', priority: 'P3', owner: 'Patel', status: 'Closed', attribution: 'Agent Issue', product: 'ISG' },
      { id: '#121', source: 'Portal FB', type: 'Missing details', article: 'Motorola Edge 30 NFC Not Working', priority: 'P2', owner: 'Kim', status: 'Open', attribution: 'Knowledge Issue', product: 'MBG' },
      { id: '#120', source: 'Zero Search', type: 'Missing coverage', article: 'ThinkPad T14s Fingerprint Setup', priority: 'P1', owner: 'Li', status: 'Open', attribution: 'Knowledge Issue', product: 'IDG' },
      { id: '#119', source: 'Channel FB', type: 'Low relevance', article: 'ThinkVision T27h-30 Color Calibration', priority: 'P2', owner: 'Chen', status: 'In Review', attribution: 'Knowledge Issue', product: 'IDG' },
    ];
    // Filter by product
    let result = base;
    if (filters.product !== 'All') {
      result = base.filter(t => t.product === filters.product);
    }
    // If no results after product filter, show all (fallback)
    if (result.length === 0) result = base;
    return result;
  }

  // Section
  function getExpiringArticles(filters) {
    const base = [
      { title: 'ThinkSystem SR650 Memory Replacement SOP', status: 'Active', expires: '2026-06-15', owner: 'Admin_Li', action: 'Renew' },
      { title: 'Premier Support Cross-Region Service Policy', status: 'In Review', expires: '2026-06-10', owner: 'J. Doe', action: 'Escalate' },
      { title: 'Lenovo Vantage Installation Error 0x800', status: 'Active', expires: 'N/A', owner: 'System', action: 'Archive' },
      { title: 'BIOS Update Guide for ThinkPad X1 Gen 12', status: 'Active', expires: '2026-06-18', owner: 'Zhang*', action: 'Renew' },
      { title: 'Legacy Driver Pack for Windows 7 (EOL)', status: 'Active', expires: '2026-06-08', owner: 'System', action: 'Archive' },
      { title: 'ThinkVision R34W-30 Firmware Update', status: 'Active', expires: '2026-06-22', owner: 'Chen', action: 'Renew' },
      { title: 'ThinkEdge SE350 Hardware Maintenance', status: 'In Review', expires: '2026-06-14', owner: 'Patel', action: 'Escalate' },
    ];
    const seed = filtersStr(filters);
    // Filter by product keywords
    if (filters.product !== 'All') {
      const prodMap = { 'ISG': ['ThinkSystem','ThinkEdge','Storage','Server'],
        'IDG': ['ThinkPad','ThinkVision','Yoga','ideapad','Legion','ThinkCentre'],
        'MBG': ['Moto','Tablet','Chromebook'] };
      const keywords = prodMap[filters.product] || [];
      return base.filter(a => keywords.some(k => a.title.includes(k)));
    }
    return base;
  }

  // Section
  function getBrokenLinkTrend(filters) {
    const base = [22, 18, 25, 20, 16, 14];
    const seed = filtersStr(filters);
    return base.map((v, i) => Math.max(0, Math.round(v + hashFloat(seed + 'broken' + i, -4, 5))));
  }

  // Section
  function getOrphanedByTopic(filters) {
    const base = [12, 8, 6, 4, 2];
    const labels = ['Device Issue Solving','How-To Guide','SOP','Product Knowledge','HMM'];
    const m = Math.sqrt(getMultiplier(filters));
    const seed = filtersStr(filters);
    return {
      labels,
      values: base.map((v, i) => Math.max(0, Math.round(v * m * hashFloat(seed + 'orph' + i, 0.7, 1.3)))),
    };
  }

  // Section
  function getChannelDistribution(filters) {
    const base = [34, 28, 38];
    const labels = ['Knowledge Taxonomy Issue','Knowledge Ontology Issue','Knowledge Content Issue'];
    const seed = filtersStr(filters);
    let values = base.map((v, i) => Math.max(1, v + hashFloat(seed + 'ki' + i, -4, 4)));
    const sum = values.reduce((a, b) => a + b, 0);
    values = values.map(v => Math.round(v / sum * 100));
    const total = values.slice(0, -1).reduce((a, b) => a + b, 0);
    values[values.length - 1] = 100 - total;
    return { labels, values };
  }

  function getChannelTrend(filters) {
    const labels = ['Jan','Feb','Mar','Apr','May','Jun'];
    const m = Math.sqrt(getMultiplier(filters));
    const seed = filtersStr(filters);
    return {
      labels,
      taxonomy: [18,22,20,26,24,29].map(v => Math.round(v * m * hashFloat(seed+'tax', 0.85, 1.15))),
      ontology: [16,15,19,21,23,25].map(v => Math.round(v * m * hashFloat(seed+'ont', 0.85, 1.15))),
      content: [24,27,30,28,34,36].map(v => Math.round(v * m * hashFloat(seed+'con', 0.85, 1.15))),
    };
  }

  // Section
  function getChannelContentType(filters) {
    const seed = filtersStr(filters);
    const channels = ['Super Agent','Resolve App','LUPE','IVA','PD Guide'];
    const types = ['Knowledge Taxonomy Issue','Knowledge Ontology Issue','Knowledge Content Issue'];
    const base = [
      [32,24,44], [28,30,42], [36,26,38], [30,34,36], [24,28,48]
    ];
    const data = base.map((row, ci) =>
      row.map((v, ti) => Math.max(0, Math.min(100, v + hashFloat(seed + 'kisrc' + ci + ti, -5, 5))))
    );
    // Normalize rows to 100
    return data.map(row => {
      const s = row.reduce((a, b) => a + b, 0);
      return row.map(v => Math.round(v / s * 100));
    });
  }

  // Section
  function getKnowledgeIssues(filters) {
    const base = [
      { id: 'KI-238', channel: 'Super Agent', session: 'S-88421 / T-03', type: 'Knowledge Content Issue', evidence: 'Troubleshooting step missing reset boundary', owner: 'UKM Ops', status: 'Open', product: 'IDG' },
      { id: 'KI-237', channel: 'Resolve App', session: 'S-88394 / T-02', type: 'Knowledge Ontology Issue', evidence: 'Symptom maps to wrong failure family', owner: 'Taxonomy Lead', status: 'In Review', product: 'IDG' },
      { id: 'KI-236', channel: 'LUPE', session: 'S-88351 / T-05', type: 'Knowledge Taxonomy Issue', evidence: 'Region and product tags do not match query context', owner: 'Metadata Owner', status: 'Open', product: 'ISG' },
      { id: 'KI-235', channel: 'IVA', session: 'S-88290 / T-01', type: 'Knowledge Content Issue', evidence: 'Warranty rule outdated for Premium Care flow', owner: 'Policy Owner', status: 'In Progress', product: 'IDG' },
      { id: 'KI-234', channel: 'PD Guide', session: 'S-88217 / T-04', type: 'Knowledge Ontology Issue', evidence: 'Solution relation missing between symptom and part', owner: 'Ontology Owner', status: 'Open', product: 'MBG' },
      { id: 'KI-233', channel: 'Super Agent', session: 'S-88162 / T-02', type: 'Knowledge Taxonomy Issue', evidence: 'Topic node too broad for Legion driver issue', owner: 'Metadata Owner', status: 'Closed', product: 'IDG' },
      { id: 'KI-232', channel: 'Resolve App', session: 'S-88110 / T-06', type: 'Knowledge Content Issue', evidence: 'Action step not executable without tool prerequisite', owner: 'UKM Ops', status: 'In Review', product: 'ISG' },
    ];
    const result = filters.product === 'All' ? base : base.filter(i => i.product === filters.product);
    return result.length ? result : base;
  }

  function getAgentQACases(filters) {
    const base = [
      { session: 'S-88421', app: 'Super Agent', granularity: 'By Turn', failed: 'Answer Generation', root: 'Knowledge', evidence: 'Knowledge evidence KI-238', ownerPath: 'Channel Consumption', status: 'Open', issueId: 'KI-238', product: 'IDG' },
      { session: 'S-88403', app: 'Resolve App', granularity: 'By Session', failed: 'Context Continuity', root: 'Agent Reasoning', evidence: 'Reasoning trace route switch', ownerPath: 'Agent Backlog', status: 'In Progress', issueId: '', product: 'IDG' },
      { session: 'S-88394', app: 'Resolve App', granularity: 'By Turn', failed: 'Knowledge Use', root: 'Knowledge', evidence: 'Knowledge evidence KI-237', ownerPath: 'Channel Consumption', status: 'In Review', issueId: 'KI-237', product: 'IDG' },
      { session: 'S-88370', app: 'IVA', granularity: 'By Session', failed: 'Fallback Policy', root: 'Prompt/Strategy', evidence: 'Fallback threshold too strict', ownerPath: 'Prompt Optimization', status: 'Open', issueId: '', product: 'MBG' },
      { session: 'S-88351', app: 'LUPE', granularity: 'By Turn', failed: 'Retrieval Evidence', root: 'Knowledge', evidence: 'Knowledge evidence KI-236', ownerPath: 'Channel Consumption', status: 'Open', issueId: 'KI-236', product: 'ISG' },
      { session: 'S-88275', app: 'Super Agent', granularity: 'By Session', failed: 'Tool Call', root: 'System', evidence: 'Tool timeout in runtime log', ownerPath: 'System Ops', status: 'Blocked', issueId: '', product: 'ISG' },
      { session: 'S-88221', app: 'PD Guide', granularity: 'By Turn', failed: 'External Evidence', root: 'Data/Evidence', evidence: 'WO field missing close code', ownerPath: 'Data Governance', status: 'Open', issueId: '', product: 'MBG' },
    ];
    const result = filters.product === 'All' ? base : base.filter(i => i.product === filters.product);
    return result.length ? result : base;
  }

  function getAgentQATrend(filters) {
    const labels = ['Jan','Feb','Mar','Apr','May','Jun'];
    const m = Math.sqrt(getMultiplier(filters));
    const seed = filtersStr(filters);
    return {
      labels,
      turn: [42,46,44,52,57,61].map(v => Math.round(v * m * hashFloat(seed+'turn', 0.9, 1.1))),
      session: [18,21,25,24,29,31].map(v => Math.round(v * m * hashFloat(seed+'session', 0.9, 1.1))),
    };
  }

  function getTaskStatusBreakdown(filters) {
    const m = Math.sqrt(getMultiplier(filters));
    const seed = filtersStr(filters);
    return [
      Math.max(3, Math.round(47 * m * hashFloat(seed+'ts0', 0.85, 1.15))),
      Math.max(2, Math.round(28 * m * hashFloat(seed+'ts1', 0.85, 1.15))),
      Math.max(2, Math.round(18 * m * hashFloat(seed+'ts2', 0.85, 1.15))),
      Math.max(0, Math.round(12 * m * hashFloat(seed+'ts3', 0.7, 1.3))),
      Math.max(5, Math.round(89 * m * hashFloat(seed+'ts4', 0.85, 1.15))),
    ];
  }

  function getRecentActivity(filters) {
    const base = [
      { time: '10:32', user: 'Li', action: 'created article', subject: 'ThinkPad X1 Gen12 BIOS Update' },
      { time: '09:15', user: 'Wang', action: 'edited draft', subject: 'Yoga 9i Stylus Setup Guide' },
      { time: '08:47', user: 'Chen', action: 'submitted for review', subject: 'Legion Go S Linux Driver Install' },
      { time: '08:30', user: 'Smith', action: 'created draft', subject: 'R34W-30 Firmware Downgrade' },
      { time: '07:55', user: 'Muller', action: 'published', subject: 'Premier Support SLA Policy v3' },
      { time: '07:20', user: 'Zhang*', action: 'archived', subject: 'Windows 7 Driver Pack (EOL)' },
      { time: '06:45', user: 'Patel', action: 'updated', subject: 'ThinkSystem SR650 Memory SOP' },
      { time: '06:12', user: 'Kim', action: 'created draft', subject: 'Chromebook Recovery Procedure' },
    ];
    const m = Math.sqrt(getMultiplier(filters));
    return base.slice(0, Math.max(3, Math.round(base.length * Math.min(1, m))));
  }

  // Section
  function getUnusedTags(filters) {
    const base = [
      { name: 'Windows 7', uses: 0 },
      { name: 'Vista', uses: 0 },
      { name: '32-bit', uses: 2 },
      { name: 'Legacy BIOS', uses: 0 },
      { name: 'Old Driver', uses: 1 },
      { name: 'XP Mode', uses: 0 },
      { name: 'IDE Cable', uses: 0 },
      { name: 'Floppy Disk', uses: 0 },
    ];
    const m = getMultiplier(filters);
    return base.map(t => ({
      ...t,
      uses: Math.max(0, Math.round(t.uses * m * hashFloat(filtersStr(filters)+t.name, 0.5, 1.2))),
    }));
  }

  // Section
  function getAlerts(filters) {
    const k = getKPIs(filters);
    return [
      { type: 'critical', icon: '!', count: k.brokenLinks, text: 'Broken Links detected across active articles', desc: 'Last scan: 2 hours ago' },
      { type: 'warning', icon: 'W', count: k.expiring, text: 'Articles expiring within 7 days', desc: 'Across product families' },
      { type: 'warning', icon: 'T', count: Math.max(0, Math.round(k.avgReviewCycle > 5 ? k.avgReviewCycle - 5 + 2 : 0)), text: 'SLA breaches exceeding review cycle', desc: `Avg delay: ${Math.max(0, (k.avgReviewCycle - 3.2)).toFixed(1)} days` },
      { type: 'info', icon: 'i', count: k.metadataIssues, text: 'Taxonomy tags unused for 180+ days', desc: 'Recommended cleanup' },
    ].filter(a => a.count > 0);
  }

  function getValueMetrics(filters) {
    const m = getMultiplier(filters);
    return {
      funnel: [Math.round(2400000 * m), Math.round(1680000 * m), Math.round(1210000 * m), Math.round(865000 * m), Math.round(532000 * m)],
      channels: {
        labels: ['Portal', 'OpenAPI', 'Modular PD', 'Search'],
        calls: [480000, 920000, 310000, 690000].map(v => Math.round(v * m)),
        used: [318000, 504000, 181000, 421000].map(v => Math.round(v * m)),
      },
      assets: [
        ['ThinkPad X1 Gen12 BIOS Update', 'IDG', 48200, 93.2, 'High'],
        ['ThinkSystem SR650 Memory SOP', 'ISG', 36500, 91.4, 'High'],
        ['Premium Care Warranty Policy', 'IDG', 29800, 88.7, 'Medium'],
        ['Legion Go S Linux Driver Guide', 'IDG', 22400, 76.5, 'Needs work'],
        ['Moto Edge Battery Troubleshooting', 'MBG', 18700, 84.1, 'Medium'],
      ].map(r => [r[0], r[1], Math.round(r[2] * m).toLocaleString(), `${r[3]}%`, r[4]]),
    };
  }

  function getFeedbackMetrics(filters) {
    const m = getMultiplier(filters);
    return {
      kpis: [Math.round(182000 * m), 86.4, 64.8, 18.2, 7.6],
      outcome: { labels: ['Resolved', 'Partially resolved', 'Unresolved', 'Escalated', 'Unknown'], values: [64.8, 14.1, 9.7, 4.2, 7.2] },
      channels: { labels: ['Portal', 'OpenAPI', 'Super Agent', 'Modular PD'], values: [72, 61, 68, 57] },
      rows: [
        ['Portal', 'Resolved', 'Confirmed user feedback', '18,420', '0.9%'],
        ['OpenAPI', 'Unknown', 'No downstream outcome event', '92,000', '50.4%'],
        ['Super Agent', 'Partially resolved', 'Follow-up question closed', '8,640', '4.7%'],
        ['Modular PD', 'Escalated', 'Case transferred to human', '1,280', '0.7%'],
        ['Portal', 'Unresolved', 'Negative feedback / reopen', '3,920', '2.2%'],
      ],
    };
  }

  function getFeatureMetrics(filters) {
    const m = getMultiplier(filters);
    return {
      kpis: [91.2, 68.5, 74.1, 42.8, Math.round(1240000 * m)],
      adoption: {
        labels: ['AI Summary', 'AI Translation', 'AI Expansion', 'Portal Chat', 'Modular PD'],
        enabled: [88, 76, 69, 94, 61],
        active: [72, 48, 39, 81, 44],
      },
      channels: { labels: ['Portal Chat', 'OpenAPI', 'Modular PD', 'Agent QA'], values: [530000, 420000, 178000, 112000].map(v => Math.round(v * m)) },
      rows: [
        ['AI Summary', 'Portal', '88.0%', '72.0%', '534,200', 'Enabled + actively used'],
        ['AI Translation', 'Portal', '76.0%', '48.0%', '188,400', 'Language coverage gap'],
        ['AI Expansion / Rewrite', 'Portal', '69.0%', '39.0%', '142,800', 'Low repeat usage'],
        ['RAG / Query', 'OpenAPI', '100%', 'N/A', '420,000', 'Consumer-level toggle unavailable'],
        ['Modular PD', 'UKM', '61.0%', '44.0%', '178,000', 'Measure with module events'],
      ],
    };
  }

  function getTokenMetrics(filters) {
    const m = getMultiplier(filters);
    return {
      kpis: [Math.round(1840000 * m), Math.round(486000000 * m), Math.round(812000000 * m), 18420, 37.6],
      functions: { labels: ['Portal Chat', 'AI Summary', 'Translation', 'Expansion', 'OpenAPI RAG', 'Modular PD', 'Embedding', 'Rerank'], values: [182, 96, 42, 31, 214, 58, 84, 66].map(v => Math.round(v * m)) },
      trend: { labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], values: [28.4, 31.2, 30.1, 34.8, 36.2, 37.6].map(v => +(v * Math.sqrt(m)).toFixed(1)) },
      rows: [
        ['Portal Chat', 'Local LLM', '1,820,000', '486.0M', '$8,940', 'Success'],
        ['AI Summary', 'External LLM', '420,000', '96.0M', '$4,180', 'Success'],
        ['OpenAPI RAG', 'External LLM', '310,000', '214.0M', '$9,620', 'Success'],
        ['Embedding', 'Local Embedding', '—', '84.0M', '$0 equivalent', 'Success'],
        ['Rerank', 'Local Rerank', '—', '66.0M', '$0 equivalent', 'Success'],
      ],
    };
  }

  function getLocalModelMetrics(filters) {
    const m = getMultiplier(filters);
    return {
      kpis: [Math.round(680000 * m), 42.8, 31.4, 91.6, 28600],
      calls: { labels: ['Embedding', 'Rerank', 'Local LLM'], local: [420000, 186000, 74000].map(v => Math.round(v * m)), external: [0, 0, 0] },
      savings: { labels: ['Embedding', 'Rerank', 'Local LLM'], values: [4200, 1980, 28600].map(v => +(v * Math.sqrt(m)).toFixed(0)) },
      rows: [
        ['Embedding', 'Local', '420,000', '42.0M', '96.8%', '$4,200'],
        ['Rerank', 'Local', '186,000', '18.6M', '91.2%', '$1,980'],
        ['LLM Inference', 'Local', '74,000', '25.4M', '86.4%', '$28,600'],
        ['External fallback', 'External', '12,400', '8.1M', '—', '$1,420'],
      ],
    };
  }

  // Section
  return {
    DIMENSIONS,
    getKPIs,
    getDailyTrend,
    getMonthlyData,
    getTopicDistribution,
    getProductRanking,
    getRegionData,
    getSearchFunnel,
    getTopSearchTerms,
    getZeroResultTerms,
    getContributors,
    getBadCaseTasks,
    getExpiringArticles,
    getBrokenLinkTrend,
    getOrphanedByTopic,
    getChannelDistribution,
    getChannelTrend,
    getChannelContentType,
    getKnowledgeIssues,
    getAgentQACases,
    getAgentQATrend,
    getTaskStatusBreakdown,
    getRecentActivity,
    getUnusedTags,
    getAlerts,
    getValueMetrics,
    getFeedbackMetrics,
    getFeatureMetrics,
    getTokenMetrics,
    getLocalModelMetrics,
    getMultiplier,
    formatDateLong,
  };
})();
