/**
 * KM Insight dashboard logic
 * SPA routing, filter management, page rendering, toast notifications
 */

(function() {

  // Section
  const state = {
    currentPage: 'executive',
    filters: { timeRange: '30d', location: 'All', product: 'All', topic: 'All', service: 'All' },
    defaultFilters: { timeRange: '30d', location: 'All', product: 'All', topic: 'All', service: 'All' },
  };

  const PAGE_LIST = ['executive','lifecycle','contributors','governance','taxonomy','portal','search','channel','agentqa','badcase','value','feedback','features','tokens','localmodels'];

  // Section
  function showToast(message, type = 'info', duration = 3000) {
    const container = document.getElementById('toastContainer') || (() => {
      const el = document.createElement('div');
      el.id = 'toastContainer'; el.className = 'toast-container';
      document.body.appendChild(el); return el;
    })();
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'success' ? 'OK' : type === 'error' ? 'ERR' : type === 'warning' ? '!' : 'i';
    toast.innerHTML = `<span style="font-size:16px;font-weight:700;">${icon}</span><span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => { toast.classList.add('leaving'); setTimeout(() => toast.remove(), 300); }, duration);
  }

  // Section
  function $(id) { return document.getElementById(id); }

  function fmtNum(n) {
    if (n >= 1000000) return (n / 1000000).toFixed(2) + 'M';
    if (n >= 1000) return n.toLocaleString();
    return String(n);
  }

  function fmtDelta(n) {
    if (n > 0) return { cls: 'up', txt: `+${n}%`, good: true };
    if (n < 0) return { cls: 'down', txt: `-${Math.abs(n)}%`, good: false };
    return { cls: '', txt: '0%', good: true };
  }

  // Section
  function buildKPICard(label, value, delta, unit = '', extraCls = '') {
    const d = typeof delta === 'object' ? delta : fmtDelta(delta);
    return `<div class="kpi-card ${extraCls}"><div class="kpi-accent"></div>
      <div class="kpi-label">${label}</div>
      <div class="kpi-value">${value}${unit ? `<small>${unit}</small>` : ''}</div>
      ${d.txt ? `<div class="kpi-delta ${d.cls}">${d.txt} <span style="color:#6B7280;font-weight:400;">vs prev.</span></div>` : ''}
    </div>`;
  }

  // Section
  function renderTable(elId, headers, rows, cellFns = {}) {
    const el = $(elId); if (!el) return;
    const th = headers.map((h, i) => `<th data-col="${i}">${h} <span class="sort-arrow">sort</span></th>`).join('');
    const tr = rows.map((r, ri) => `<tr style="animation-delay:${ri * 0.03}s">${
      r.map((cell, ci) => {
        const fn = cellFns[ci];
        const v = fn ? fn(cell) : cell;
        return `<td>${v}</td>`;
      }).join('')
    }</tr>`).join('');
    el.innerHTML = `<thead><tr>${th}</tr></thead><tbody>${tr}</tbody>`;
  }

  function renderAlertList(elId, alerts) {
    const el = $(elId); if (!el) return;
    el.innerHTML = alerts.map(a => `<div class="alert-item ${a.type}">
      <span class="alert-icon">${a.icon}</span>
      <div><span class="alert-count">${a.count}</span> ${a.text}<br><div class="alert-desc">${a.desc}</div></div>
    </div>`).join('');
  }

  // Section
  function navigateTo(page) {
    if (!PAGE_LIST.includes(page)) return;
    state.currentPage = page;
    document.querySelectorAll('.sidebar-item').forEach(i => {
      i.classList.toggle('active', i.dataset.page === page);
    });
    document.querySelectorAll('.page-panel').forEach(p => {
      p.classList.toggle('active', p.id === 'page-' + page);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    renderCurrentPage();
    showToast(`Loaded: ${pageTitle(page)}`, 'info', 1500);
  }

  function pageTitle(p) {
    const map = { executive: 'Executive Overview', lifecycle: 'Content Lifecycle', contributors: 'Contributor Center',
      governance: 'Governance Health', taxonomy: 'Taxonomy Explorer', portal: 'Portal Usage',
      search: 'Search Analytics', channel: 'Channel Consumption', agentqa: 'Agent QA Issue Localization',
      badcase: 'Bad Case & Tasks', value: 'Knowledge Value', feedback: 'Feedback & Resolution',
      features: 'AI Feature Adoption', tokens: 'Token & Cost Observatory', localmodels: 'Local Model Efficiency' };
    return map[p] || p;
  }

  // Section
  function initFilters() {
    const selects = document.querySelectorAll('.filter-select');
    selects.forEach(sel => {
      sel.addEventListener('change', () => {
        const key = sel.dataset.filter;
        state.filters[key] = sel.value;
        sel.classList.toggle('has-value', sel.value !== 'All' && !sel.value.includes('Last'));
        updateFilterReset();
        showToast(`Filter updated: ${key} = ${sel.value}`, 'info', 1200);
        renderCurrentPage();
      });
    });

    $('filterReset')?.addEventListener('click', () => {
      Object.assign(state.filters, state.defaultFilters);
      document.querySelectorAll('.filter-select').forEach(sel => {
        sel.value = state.filters[sel.dataset.filter];
        sel.classList.remove('has-value');
      });
      updateFilterReset();
      showToast('Filters reset to defaults', 'info', 1200);
      renderCurrentPage();
    });

    updateFilterReset();
  }

  function updateFilterReset() {
    const btn = $('filterReset');
    const anyFilter = Object.entries(state.filters).some(([k, v]) => v !== 'All' && !v.includes('Last'));
    btn.disabled = !anyFilter;
    btn.style.opacity = anyFilter ? '1' : '0.4';
    document.querySelector('.filter-bar')?.classList.toggle('has-filter', anyFilter);
  }

  // Section
  function renderCurrentPage() {
    const f = state.filters;
    const prefix = state.currentPage;
    ChartFactory.destroyByPrefix(prefix);
    switch (prefix) {
      case 'executive': renderExecutive(f); break;
      case 'lifecycle': renderLifecycle(f); break;
      case 'contributors': renderContributors(f); break;
      case 'governance': renderGovernance(f); break;
      case 'taxonomy': renderTaxonomy(f); break;
      case 'portal': renderPortal(f); break;
      case 'search': renderSearch(f); break;
      case 'channel': renderChannel(f); break;
      case 'agentqa': renderAgentQA(f); break;
      case 'badcase': renderBadcase(f); break;
      case 'value': renderValue(f); break;
      case 'feedback': renderFeedback(f); break;
      case 'features': renderFeatures(f); break;
      case 'tokens': renderTokens(f); break;
      case 'localmodels': renderLocalModels(f); break;
    }
  }

  // Section
  function renderExecutive(f) {
    const k = DataModel.getKPIs(f);
    const kpiRow = $('execKPIs');
    if (kpiRow) {
      kpiRow.innerHTML =
        buildKPICard('Total Views', fmtNum(k.totalViews), 5.2) +
        buildKPICard('Helpful %', k.helpfulPct.toFixed(1), -0.5, '%') +
        buildKPICard('Activity Rate', k.activityRate.toFixed(1), 2.1, '%') +
        buildKPICard('SLA Compliance', k.slaCompliance.toFixed(1), -1.3, '%', 'success');
    }

    const topic = DataModel.getTopicDistribution(f);
    ChartFactory.donut('execTopicDonut', topic.labels, topic.values, ChartFactory.PALETTE.blue.slice(0, topic.labels.length));

    const trend = DataModel.getDailyTrend(f, 30);
    ChartFactory.line('execViewTrend', trend.map(d=>d.date), [
      { label: 'Total Views', data: trend.map(d=>d.views), borderColor: '#1A56DB', backgroundColor: 'rgba(26,86,219,0.05)', fill: true, tension: 0.35, pointRadius: 0, pointHoverRadius: 5, borderWidth: 2 },
      { label: 'Unique Visitors', data: trend.map(d=>d.visitors), borderColor: '#93C5FD', borderDash: [5,3], tension: 0.35, pointRadius: 0, borderWidth: 2 }
    ]);

    const contrib = DataModel.getContributors(f).slice(0, 6);
    renderTable('execContribTable',
      ['Rank','Contributor','Geo','Articles','Views','Helpful%','Rating'],
      contrib.map((c, i) => [i+1, c.name, c.geo, c.articles, c.views.toLocaleString(), c.helpful.toFixed(1)+'%', c.rating]),
      { 6: v => `<span class="tag-pill ${v==='Exceeds'?'green':'blue'}">${v}</span>` }
    );

    renderAlertList('execAlerts', DataModel.getAlerts(f));
  }

  // Section
  function renderLifecycle(f) {
    const k = DataModel.getKPIs(f);
    const kpiRow = $('lcKPIs');
    if (kpiRow) {
      kpiRow.innerHTML =
        buildKPICard('Total Articles', fmtNum(k.totalArticles), 0) +
        buildKPICard('Drafts', fmtNum(k.drafts), 8, '', 'warn') +
        buildKPICard('In Review', fmtNum(k.inReview), 0) +
        buildKPICard('Published', fmtNum(k.published), 0, '', 'success') +
        buildKPICard('Archived', fmtNum(k.archived), 0);
    }

    const monthly = DataModel.getMonthlyData(f, 12);
    ChartFactory.stackedBar('lcStackedBar', monthly.labels, [
      { label: 'Published', data: monthly.published, backgroundColor: '#60A5FA' },
      { label: 'Draft', data: monthly.draft, backgroundColor: '#F59E0B' },
      { label: 'In Review', data: monthly.review, backgroundColor: '#93C5FD' },
      { label: 'Archived', data: monthly.archived, backgroundColor: '#D1D5DB' },
    ]);

    const draftAges = ['< 7 days','7-30 days','30-60 days','60-90 days','> 90 days'];
    const draftCounts = [
      Math.round(k.drafts * 0.29),
      Math.round(k.drafts * 0.29),
      Math.round(k.drafts * 0.20),
      Math.round(k.drafts * 0.09),
      Math.round(k.drafts * 0.13),
    ];
    ChartFactory.barMultiColor('lcDraftAging', draftAges, draftCounts, ['#60A5FA','#60A5FA','#60A5FA','#F59E0B','#EF4444'], true);

    ChartFactory.barMultiColor('lcApprovalTimeline', ['Draft to Review','Review to Approved','Approved to Published','Total Cycle'],
      [4.5, 1.2, 0.8, 6.5],
      ['#EF4444','#60A5FA','#60A5FA','#1A56DB'], true);

    const exp = DataModel.getExpiringArticles(f);
    renderTable('lcExpiringTable',
      ['Article Title','Status','Expires','Owner','Action'],
      exp.map(e => [e.title, e.status, e.expires, e.owner, e.action]),
      {
        1: v => `<span class="tag-pill ${v==='Active'?'green':'amber'}">${v}</span>`,
        4: v => `<button class="btn ${v==='Archive'?'btn-danger':'btn-outline'} btn-sm">${v}</button>`
      }
    );
  }

  // Section
  function renderContributors(f) {
    const k = DataModel.getKPIs(f);
    const row = $('contribKPIs');
    if (row) {
      row.innerHTML =
        buildKPICard('Active Contributors', fmtNum(k.activeContributors), 12) +
        buildKPICard('New Articles This Month', fmtNum(k.newArticlesMonth), 8) +
        buildKPICard('Avg Review Cycle', k.avgReviewCycle.toFixed(1), -0.8, 'd') +
        buildKPICard('Pending Reviews', fmtNum(k.pendingReviews), 5, '', 'warn');
    }

    const contrib = DataModel.getContributors(f);
    renderTable('contribLeaderboard',
      ['#','Contributor','Geo','Articles','Views','Helpful%','Rating'],
      contrib.map((c, i) => [i+1, c.name, c.geo, c.articles, c.views.toLocaleString(), c.helpful.toFixed(1)+'%', c.rating]),
      { 6: v => `<span class="tag-pill ${v==='Exceeds'?'green':v==='Meets'?'blue':'amber'}">${v}</span>` }
    );

    const activity = DataModel.getRecentActivity(f);
    $('contribActivity').innerHTML = activity.map(a => `<div class="alert-item info" style="padding:8px 12px;border-left-width:2px;">
      <span style="font-family:var(--font-mono);font-size:11px;color:var(--gray-400);flex-shrink:0;">${a.time}</span>
      <div><strong>${a.user}</strong> ${a.action}<br><span class="alert-desc">${a.subject}</span></div>
    </div>`).join('');

    const points = contrib.map(c => ({ x: c.views, y: c.helpful, r: Math.sqrt(c.articles) * 2.5 }));
    ChartFactory.scatter('contribScatter', points);
  }

  // Section
  function renderGovernance(f) {
    const k = DataModel.getKPIs(f);
    const row = $('govKPIs');
    if (row) {
      row.innerHTML =
        buildKPICard('Broken Links', k.brokenLinks, 0, '', 'danger') +
        buildKPICard('Expiring Articles', k.expiring, 0, '', 'warn') +
        buildKPICard('Orphaned Articles', k.orphaned, 0, '', 'warn') +
        buildKPICard('Metadata Issues', k.metadataIssues, 0);
    }

    ChartFactory.line('govBrokenTrend', ['Jan','Feb','Mar','Apr','May','Jun'],
      [{ label: 'Broken Links', data: DataModel.getBrokenLinkTrend(f), borderColor: '#DC2626', backgroundColor: 'rgba(220,38,38,0.05)', fill: true, tension: 0.3, pointRadius: 4, borderWidth: 2 }],
      { plugins: { legend: { display: false } } });

    const orphaned = DataModel.getOrphanedByTopic(f);
    ChartFactory.barMultiColor('govOrphanedBar', orphaned.labels, orphaned.values,
      ['#F59E0B','#F59E0B','#F59E0B','#FBBF24','#FCD34D'], true);

    const tags = DataModel.getUnusedTags(f);
    $('govUnusedTags').innerHTML = tags.map(t => `<div style="padding:12px 16px;background:${t.uses===0?'#FEF2F2':'#FFFBEB'};border-radius:8px;border:1.5px solid ${t.uses===0?'#FECACA':'#FDE68A'};text-align:center;min-width:110px;transition:transform 0.15s;">
      <div style="font-weight:600;font-size:14px;color:var(--gray-800);">${t.name}</div>
      <div style="font-size:11px;color:var(--gray-500);margin:5px 0;font-family:var(--font-mono);">${t.uses} uses 路 180d</div>
      <button class="btn ${t.uses===0?'btn-danger':'btn-outline'} btn-sm" style="margin-top:2px;">${t.uses===0?'Archive':'Review'}</button>
    </div>`).join('');
  }

  // Section
  function renderTaxonomy(f) {
    // Tree is static enough
    const m = DataModel.getMultiplier(f);
    const tree = $('taxTree');
    if (tree) {
      const isgArticles = Math.round(3240 * m);
      const idgArticles = Math.round(4800 * m);
      const mbgArticles = Math.round(2100 * m);
      tree.innerHTML = `
        <div style="margin-bottom:14px;"><strong style="color:var(--blue-700);font-size:14px;">Product</strong></div>
        <div style="margin-left:16px;margin-bottom:6px;"><span style="color:var(--blue-600);cursor:pointer;font-weight:500;">ISG</span> <span style="color:var(--gray-400);font-size:11px;">(${fmtNum(isgArticles)})</span></div>
        <div style="margin-left:36px;color:var(--gray-600);">- ThinkSystem <span style="color:var(--gray-400);font-size:11px;">${fmtNum(Math.round(isgArticles*0.57))}</span></div>
        <div style="margin-left:36px;color:var(--gray-600);">- ThinkEdge <span style="color:var(--gray-400);font-size:11px;">${fmtNum(Math.round(isgArticles*0.17))}</span></div>
        <div style="margin-left:36px;color:var(--gray-600);">- Storage <span style="color:var(--gray-400);font-size:11px;">${fmtNum(Math.round(isgArticles*0.26))}</span></div>
        <div style="margin-left:16px;margin:8px 0 6px;"><span style="color:var(--blue-600);cursor:pointer;font-weight:500;">IDG</span> <span style="color:var(--gray-400);font-size:11px;">(${fmtNum(idgArticles)})</span></div>
        <div style="margin-left:36px;color:var(--gray-600);">- ThinkPad <span style="color:var(--gray-400);font-size:11px;">${fmtNum(Math.round(idgArticles*0.44))}</span></div>
        <div style="margin-left:36px;color:var(--gray-600);">- ThinkVision <span style="color:var(--gray-400);font-size:11px;">${fmtNum(Math.round(idgArticles*0.25))}</span></div>
        <div style="margin-left:36px;color:var(--gray-600);">- Yoga <span style="color:var(--gray-400);font-size:11px;">${fmtNum(Math.round(idgArticles*0.14))}</span></div>
        <div style="margin-left:36px;color:var(--gray-600);">- ideapad <span style="color:var(--gray-400);font-size:11px;">${fmtNum(Math.round(idgArticles*0.11))}</span></div>
        <div style="margin-left:36px;color:var(--gray-600);">- Legion <span style="color:var(--gray-400);font-size:11px;">${fmtNum(Math.round(idgArticles*0.06))}</span></div>
        <div style="margin-left:16px;margin-top:8px;"><span style="color:var(--blue-600);cursor:pointer;font-weight:500;">MBG</span> <span style="color:var(--gray-400);font-size:11px;">(${fmtNum(mbgArticles)})</span></div>
      `;
    }

    const prodRank = DataModel.getProductRanking(f).slice(0, 10);
    ChartFactory.barMultiColor('taxTreemap', prodRank.map(p=>p.name), prodRank.map(p=>p.views),
      ChartFactory.PALETTE.blue.slice(0, 10), true);

    $('taxLowCoverage').innerHTML = [
      { t: 'ThinkEdge SE350', d: `${Math.round(15*m)} articles - new product, low coverage yet high search demand`, a: 'Create Content' },
      { t: 'Legion Go S', d: `${Math.round(8*m)} articles - high search volume, minimal knowledge base`, a: 'Create Content' },
      { t: 'Yoga 9i Gen12', d: `${Math.round(12*m)} articles - recently launched, many uncovered topics`, a: 'Expand Coverage' },
    ].map(i => `<div class="alert-item warning"><span class="alert-icon">鈿狅笍</span><div><strong>${i.t}</strong><br><span class="alert-desc">${i.d}</span></div><button class="btn btn-outline btn-sm" style="margin-left:auto;">${i.a}</button></div>`).join('');

    $('taxGaps').innerHTML = [
      { t: 'Linux Drivers', d: `0 articles 路 ${Math.round(850*m)} searches/month 路 strong demand signal`, a: '+ Draft' },
      { t: 'BIOS Update (ISG)', d: `3 articles 路 gap in server product line`, a: '+ Draft' },
      { t: 'Chromebook Recovery', d: `0 articles 路 ${Math.round(195*m)} searches/month 路 growing trend`, a: '+ Draft' },
      { t: 'Firmware Downgrade', d: `1 article 路 ${Math.round(420*m)} searches/month 路 under-served`, a: '+ Draft' },
    ].map(i => `<div class="alert-item critical"><span class="alert-icon">!</span><div><strong>${i.t}</strong><br><span class="alert-desc">${i.d}</span></div><button class="btn btn-primary btn-sm" style="margin-left:auto;">${i.a}</button></div>`).join('');
  }

  // Section
  function renderPortal(f) {
    const k = DataModel.getKPIs(f);
    const row = $('portalKPIs');
    if (row) {
      row.innerHTML =
        buildKPICard('Total Views', fmtNum(k.totalViews), 5.2) +
        buildKPICard('Unique Visitors', fmtNum(k.uniqueVisitors), 3.1) +
        buildKPICard('Avg Time on Page', `${Math.floor(k.avgTimeOnPage/60)}m ${k.avgTimeOnPage%60}s`, 12, '', '', k.avgTimeOnPage > 140 ? 'success' : '') +
        buildKPICard('Bounce Rate', k.bounceRate.toFixed(1), -2.1, '%', k.bounceRate < 40 ? 'success' : '') +
        buildKPICard('Pages / Session', k.pagesPerSession.toFixed(1), 0.3);
    }

    const trend = DataModel.getDailyTrend(f, 30);
    ChartFactory.line('portalDailyView', trend.map(d=>d.date), [
      { label: 'Total Views', data: trend.map(d=>d.views), borderColor: '#1A56DB', backgroundColor: 'rgba(26,86,219,0.05)', fill: true, tension: 0.35, pointRadius: 0, borderWidth: 2 },
      { label: 'Unique Visitors', data: trend.map(d=>d.visitors), borderColor: '#93C5FD', borderDash: [5,3], tension: 0.35, pointRadius: 0, borderWidth: 2 }
    ]);

    const prods = DataModel.getProductRanking(f);
    ChartFactory.barMultiColor('portalProductBar', prods.map(p=>p.name), prods.map(p=>p.views),
      ChartFactory.PALETTE.blue.slice(0, prods.length), true);

    const regions = DataModel.getRegionData(f);
    ChartFactory.barMultiColor('portalRegionBar', regions.map(r=>r.name), regions.map(r=>r.views),
      ['#1A56DB','#3B82F6','#60A5FA','#93C5FD']);

    ChartFactory.donut('portalDeviceDonut', ['Desktop','Mobile','Tablet'], [58, 35, 7],
      ['#1A56DB','#60A5FA','#BFDBFE']);
  }

  // Section
  function renderSearch(f) {
    const k = DataModel.getKPIs(f);
    const row = $('searchKPIs');
    if (row) {
      row.innerHTML =
        buildKPICard('Total Searches', fmtNum(k.totalSearches), 12) +
        buildKPICard('Search CTR', k.searchCTR.toFixed(1), 2.1, '%') +
        buildKPICard('Zero-Result Rate', k.zeroResultRate.toFixed(1), -0.8, '%', k.zeroResultRate < 5 ? 'success' : 'warn') +
        buildKPICard('AI Resolution Rate', k.aiResolutionRate.toFixed(1), 3.5, '%');
    }

    const funnel = DataModel.getSearchFunnel(f);
    const fData = [funnel.searches, funnel.shown, funnel.clicked, funnel.helpful, funnel.resolved];
    const fLabels = ['Total Searches','Results Shown','Clicked (Top 4)','Marked Helpful','Resolved'];
    ChartFactory.barMultiColor('searchFunnel', fLabels, fData,
      ['#1A56DB','#3B82F6','#60A5FA','#93C5FD','#BFDBFE'], true);

    const terms = DataModel.getTopSearchTerms(f);
    ChartFactory.barMultiColor('searchTopTerms', terms.map(t=>t.term), terms.map(t=>t.volume),
      ChartFactory.PALETTE.blue.slice(0, terms.length), true);

    const zeros = DataModel.getZeroResultTerms(f);
    renderTable('searchZeroResult',
      ['Search Term','Volume','Trend','Component','Action'],
      zeros.map(z => [z.term, z.volume.toLocaleString(), z.trend, z.component, '+ Create Draft']),
      { 4: v => `<button class="btn btn-outline btn-sm">${v}</button>` }
    );
  }

  // Section
  function renderChannel(f) {
    const issues = DataModel.getKnowledgeIssues(f);
    const typeCounts = {};
    issues.forEach(i => { typeCounts[i.type] = (typeCounts[i.type] || 0) + 1; });
    const taxonomyCount = typeCounts['Knowledge Taxonomy Issue'] || 0;
    const ontologyCount = typeCounts['Knowledge Ontology Issue'] || 0;
    const contentCount = typeCounts['Knowledge Content Issue'] || 0;
    const resolvedCount = issues.filter(i => i.status === 'Closed').length;
    const row = $('channelKPIs');
    if (row) {
      row.innerHTML =
        buildKPICard('Knowledge Issues', fmtNum(issues.length), 6) +
        buildKPICard('Taxonomy Issues', fmtNum(taxonomyCount), 3, '', taxonomyCount > 2 ? 'warn' : '') +
        buildKPICard('Ontology Issues', fmtNum(ontologyCount), 2) +
        buildKPICard('Content Issues', fmtNum(contentCount), 8, '', contentCount > 2 ? 'danger' : '') +
        buildKPICard('Resolved Rate', ((resolvedCount / issues.length) * 100).toFixed(1), 4, '%', 'success');
    }

    const dist = DataModel.getChannelDistribution(f);
    ChartFactory.donut('chanDonut', dist.labels, dist.values, ChartFactory.PALETTE.blue.slice(0, dist.labels.length));

    const trend = DataModel.getChannelTrend(f);
    ChartFactory.line('chanTrend', trend.labels, [
      { label: 'Knowledge Taxonomy Issue', data: trend.taxonomy, borderColor: '#1A56DB', tension: 0.3, pointRadius: 3, borderWidth: 2 },
      { label: 'Knowledge Ontology Issue', data: trend.ontology, borderColor: '#3B82F6', tension: 0.3, pointRadius: 3, borderWidth: 2 },
      { label: 'Knowledge Content Issue', data: trend.content, borderColor: '#60A5FA', tension: 0.3, pointRadius: 3, borderWidth: 2 },
    ]);

    const types = DataModel.getChannelContentType(f);
    const channels = ['Super Agent','Resolve App','LUPE','IVA','PD Guide'];
    const typeNames = ['Knowledge Taxonomy Issue','Knowledge Ontology Issue','Knowledge Content Issue'];
    const colors = ['#1A56DB','#3B82F6','#60A5FA'];
    ChartFactory.stackedBar('chanStackedBar', channels,
      typeNames.map((t, ti) => ({
        label: t,
        data: types.map(row => row[ti]),
        backgroundColor: colors[ti],
      })));

    renderTable('chanIssueTable',
      ['Issue ID','Channel','Session / Turn','Knowledge Issue Type','Evidence','Owner','Status','Action'],
      issues.map(i => [i.id, i.channel, i.session, i.type, i.evidence, i.owner, i.status, 'Review']),
      {
        3: v => `<span class="tag-pill ${v.includes('Content')?'red':v.includes('Ontology')?'amber':'blue'}">${v}</span>`,
        6: v => `<span class="tag-pill ${v==='Closed'?'green':v==='In Progress'?'blue':v==='In Review'?'amber':'red'}">${v}</span>`,
        7: v => `<button class="btn btn-outline btn-sm">${v}</button>`
      }
    );
  }

  function renderAgentQA(f) {
    const cases = DataModel.getAgentQACases(f);
    const rootCounts = {};
    cases.forEach(c => { rootCounts[c.root] = (rootCounts[c.root] || 0) + 1; });
    const knowledgeCount = rootCounts.Knowledge || 0;
    const agentCount = rootCounts['Agent Reasoning'] || 0;
    const promptCount = rootCounts['Prompt/Strategy'] || 0;
    const badCaseRate = ((cases.filter(c => c.status !== 'Closed').length / cases.length) * 100).toFixed(1);

    const row = $('agentqaKPIs');
    if (row) {
      row.innerHTML =
        buildKPICard('QA Sessions', fmtNum(cases.length), 9) +
        buildKPICard('Bad Case Rate', badCaseRate, -2, '%', 'warn') +
        buildKPICard('Agent Reasoning Issues', fmtNum(agentCount), 1) +
        buildKPICard('Prompt/Strategy Issues', fmtNum(promptCount), 0) +
        buildKPICard('Knowledge Root Cause', fmtNum(knowledgeCount), 5, '', knowledgeCount > 0 ? 'danger' : '');
    }

    const rootLabels = Object.keys(rootCounts);
    ChartFactory.donut('agentqaRootDonut', rootLabels, rootLabels.map(l => rootCounts[l]), ChartFactory.PALETTE.blue.slice(0, rootLabels.length));

    const trend = DataModel.getAgentQATrend(f);
    ChartFactory.line('agentqaTrend', trend.labels, [
      { label: 'By Turn', data: trend.turn, borderColor: '#1A56DB', backgroundColor: 'rgba(26,86,219,0.05)', fill: true, tension: 0.35, pointRadius: 3, borderWidth: 2 },
      { label: 'By Session', data: trend.session, borderColor: '#93C5FD', borderDash: [5,3], tension: 0.35, pointRadius: 3, borderWidth: 2 },
    ]);

    const statusOrder = ['Open','In Progress','In Review','Blocked','Closed'];
    const statusCounts = {};
    cases.forEach(c => { statusCounts[c.status] = (statusCounts[c.status] || 0) + 1; });
    const statusLabels = statusOrder.filter(s => statusCounts[s] > 0);
    ChartFactory.barMultiColor('agentqaStatusBar', statusLabels, statusLabels.map(s => statusCounts[s]),
      ['#1A56DB','#3B82F6','#60A5FA','#F59E0B','#16A34A'].slice(0, statusLabels.length));

    renderTable('agentqaCaseTable',
      ['Session ID','Application','QA Granularity','Failed Check','Root Cause','Evidence Source','Owner Path','Status','Action'],
      cases.map(c => [c.session, c.app, c.granularity, c.failed, c.root, c.evidence, c.ownerPath, c.status, c.root === 'Knowledge' ? c.issueId : 'View']),
      {
        4: v => `<span class="tag-pill ${v==='Knowledge'?'red':v==='Prompt/Strategy'?'amber':v==='Agent Reasoning'?'blue':'green'}">${v}</span>`,
        7: v => `<span class="tag-pill ${v==='Closed'?'green':v==='Blocked'?'amber':v==='In Progress'?'blue':'red'}">${v}</span>`,
        8: v => v && v.startsWith('KI-')
          ? `<button class="btn btn-primary btn-sm" data-jump-issue="${v}">View Knowledge Issue</button>`
          : `<button class="btn btn-outline btn-sm">${v}</button>`
      }
    );

    document.querySelectorAll('[data-jump-issue]').forEach(btn => {
      btn.addEventListener('click', () => {
        navigateTo('channel');
        showToast(`Loaded Channel Consumption for ${btn.dataset.jumpIssue}`, 'success', 1800);
      });
    });
  }

  // Section
  function renderBadcase(f) {
    const k = DataModel.getKPIs(f);
    const tasks = DataModel.getBadCaseTasks(f);

    // Compute KPIs from actual task data
    const openCount = tasks.filter(t => t.status === 'Open').length;
    const overdueCount = tasks.filter(t => t.status === 'Blocked').length;
    const closedCount = tasks.filter(t => t.status === 'Closed').length;
    const inProgressCount = tasks.filter(t => t.status === 'In Progress').length;

    const row = $('bcKPIs');
    if (row) {
      row.innerHTML =
        buildKPICard('Open Tasks', fmtNum(openCount), -8) +
        buildKPICard('Overdue / Blocked', fmtNum(overdueCount), -3, '', 'danger') +
        buildKPICard('In Progress', fmtNum(inProgressCount), 0, '', 'warn') +
        buildKPICard('Closed This Mo.', fmtNum(closedCount), 15, '', 'success') +
        buildKPICard('Total Tasks', fmtNum(tasks.length), 0);
    }

    // Section
    const typeCounts = {};
    tasks.forEach(t => { typeCounts[t.type] = (typeCounts[t.type] || 0) + 1; });
    const typeLabels = Object.keys(typeCounts);
    const typeValues = Object.values(typeCounts);
    ChartFactory.donut('bcTaskTypeDonut', typeLabels, typeValues, ChartFactory.PALETTE.blue.slice(0, typeLabels.length));

    // Section
    const sourceCounts = {};
    tasks.forEach(t => { sourceCounts[t.source] = (sourceCounts[t.source] || 0) + 1; });
    const sourceLabels = Object.keys(sourceCounts);
    const sourceValues = Object.values(sourceCounts);
    ChartFactory.barMultiColor('bcSourceBar', sourceLabels, sourceValues,
      ChartFactory.PALETTE.blue.slice(0, sourceLabels.length), true);

    // Task table with attribution
    renderTable('bcTaskTable',
      ['ID','Source','Issue Type','Article','Attribution','Priority','Owner','Status','Action'],
      tasks.map(t => [t.id, t.source, t.type, t.article, t.attribution, t.priority, t.owner, t.status, 'View']),
      {
        4: v => `<span class="tag-pill ${v==='Knowledge Issue'?'red':v==='Agent Issue'?'amber':'blue'}">${v}</span>`,
        5: v => `<span class="tag-pill ${v==='P1'?'red':v==='P2'?'amber':'blue'}">${v}</span>`,
        7: v => `<span class="tag-pill ${v==='Closed'?'green':v==='Blocked'?'amber':v==='In Progress'?'blue':'blue'}">${v}</span>`,
        8: v => `<button class="btn btn-outline btn-sm">${v}</button>`
      }
    );

    // Section
    const statusOrder = ['Open','In Progress','In Review','Blocked','Closed'];
    const statusColors = ['#1A56DB','#3B82F6','#60A5FA','#F59E0B','#16A34A'];
    const statusCounts = {};
    tasks.forEach(t => { statusCounts[t.status] = (statusCounts[t.status] || 0) + 1; });
    const statusLabels = statusOrder.filter(s => statusCounts[s] > 0);
    const statusValues = statusLabels.map(s => statusCounts[s]);
    const statusColorsFiltered = statusLabels.map((s, i) => statusColors[statusOrder.indexOf(s)]);
    ChartFactory.barMultiColor('bcStatusBar', statusLabels, statusValues, statusColorsFiltered, true);
  }

  function renderValue(f) {
    const d = DataModel.getValueMetrics(f);
    $('valueKPIs').innerHTML =
      buildKPICard('Knowledge Calls', fmtNum(d.funnel[0]), 8) +
      buildKPICard('Returned', fmtNum(d.funnel[1]), 6) +
      buildKPICard('Displayed', fmtNum(d.funnel[2]), 5) +
      buildKPICard('Cited', fmtNum(d.funnel[3]), 3) +
      buildKPICard('Used', fmtNum(d.funnel[4]), 4, '', 'success');
    ChartFactory.barMultiColor('valueFunnel', ['Called', 'Returned', 'Displayed', 'Cited', 'Used'], d.funnel,
      ['#1A56DB','#3B82F6','#60A5FA','#93C5FD','#16A34A'], true);
    ChartFactory.line('valueChannel', d.channels.labels, [
      { label: 'Calls', data: d.channels.calls, borderColor: '#1A56DB', tension: 0.3, borderWidth: 2 },
      { label: 'Used', data: d.channels.used, borderColor: '#16A34A', tension: 0.3, borderWidth: 2 },
    ]);
    renderTable('valueTable', ['Knowledge Asset','Domain','Used','Helpful / Quality','Priority'], d.assets,
      { 4: v => `<span class="tag-pill ${v === 'High' ? 'green' : v === 'Needs work' ? 'red' : 'amber'}">${v}</span>` });
  }

  function renderFeedback(f) {
    const d = DataModel.getFeedbackMetrics(f);
    $('feedbackKPIs').innerHTML =
      buildKPICard('Feedback Events', fmtNum(d.kpis[0]), 12) +
      buildKPICard('Helpful / Positive', d.kpis[1].toFixed(1), 2.4, '%', 'success') +
      buildKPICard('Resolved', d.kpis[2].toFixed(1), 4.1, '%', 'success') +
      buildKPICard('Escalated', d.kpis[3].toFixed(1), -1.2, '%', 'warn') +
      buildKPICard('Unknown Outcome', d.kpis[4].toFixed(1), -3.4, '%', 'danger');
    ChartFactory.donut('feedbackOutcome', d.outcome.labels, d.outcome.values,
      ['#16A34A','#60A5FA','#EF4444','#F59E0B','#9CA3AF']);
    ChartFactory.barMultiColor('feedbackChannel', d.channels.labels, d.channels.values,
      ['#1A56DB','#3B82F6','#60A5FA','#93C5FD'], true);
    renderTable('feedbackTable', ['Channel','Outcome','Evidence Type','Events','Share'], d.rows,
      { 1: v => `<span class="tag-pill ${v === 'Resolved' ? 'green' : v === 'Unknown' ? 'amber' : v === 'Unresolved' ? 'red' : 'blue'}">${v}</span>` });
  }

  function renderFeatures(f) {
    const d = DataModel.getFeatureMetrics(f);
    $('featureKPIs').innerHTML =
      buildKPICard('Feature Availability', d.kpis[0].toFixed(1), 1.8, '%') +
      buildKPICard('Enabled Users', d.kpis[1].toFixed(1), 6.2, '%') +
      buildKPICard('Active Adoption', d.kpis[2].toFixed(1), 5.4, '%', 'success') +
      buildKPICard('Toggle Coverage', d.kpis[3].toFixed(1), 9.1, '%', 'warn') +
      buildKPICard('AI Calls', fmtNum(d.kpis[4]), 11);
    ChartFactory.barMultiColor('featureAdoption', d.adoption.labels, d.adoption.enabled,
      ['#93C5FD','#60A5FA','#3B82F6','#1A56DB','#16A34A'], true);
    ChartFactory.barMultiColor('featureChannel', d.channels.labels, d.channels.values,
      ['#1A56DB','#3B82F6','#60A5FA','#93C5FD'], true);
    renderTable('featureTable', ['Feature / Function','Channel','Enabled','Active Use','Calls','Interpretation'], d.rows,
      { 5: v => `<span class="tag-pill ${v.includes('gap') || v.includes('unavailable') ? 'amber' : 'blue'}">${v}</span>` });
  }

  function renderTokens(f) {
    const d = DataModel.getTokenMetrics(f);
    $('tokenKPIs').innerHTML =
      buildKPICard('Model Calls', fmtNum(d.kpis[0]), 10) +
      buildKPICard('Input Tokens', fmtNum(d.kpis[1]), 8) +
      buildKPICard('Output Tokens', fmtNum(d.kpis[2]), 12) +
      buildKPICard('Est. Cost', `$${fmtNum(d.kpis[3])}`, 4, '', 'warn') +
      buildKPICard('Local Saving', d.kpis[4].toFixed(1), 15, '%', 'success');
    ChartFactory.barMultiColor('tokenFunction', d.functions.labels, d.functions.values,
      ['#1A56DB','#2563EB','#3B82F6','#60A5FA','#93C5FD','#16A34A','#22C55E','#86EFAC'], true);
    ChartFactory.line('tokenTrend', d.trend.labels, [
      { label: 'Estimated Cost (USD k)', data: d.trend.values, borderColor: '#D97706', backgroundColor: 'rgba(245,158,11,0.08)', fill: true, tension: 0.3, borderWidth: 2 }
    ], { plugins: { legend: { display: false } } });
    renderTable('tokenTable', ['Function','Model','Calls','Total Tokens','Estimated Cost','Status'], d.rows,
      { 5: v => `<span class="tag-pill ${v === 'Success' ? 'green' : 'red'}">${v}</span>` });
  }

  function renderLocalModels(f) {
    const d = DataModel.getLocalModelMetrics(f);
    $('localKPIs').innerHTML =
      buildKPICard('Local Calls', fmtNum(d.kpis[0]), 14, '', 'success') +
      buildKPICard('Avoided API Share', d.kpis[1].toFixed(1), 7.2, '%', 'success') +
      buildKPICard('Local Token Share', d.kpis[2].toFixed(1), 5.8, '%') +
      buildKPICard('Quality Pass Rate', d.kpis[3].toFixed(1), 1.9, '%', 'success') +
      buildKPICard('Estimated Saving', `$${fmtNum(d.kpis[4])}`, 18, '', 'success');
    ChartFactory.stackedBar('localCalls', d.calls.labels, [
      { label: 'Local', data: d.calls.local, backgroundColor: '#16A34A' },
      { label: 'External', data: d.calls.external, backgroundColor: '#93C5FD' },
    ]);
    ChartFactory.barMultiColor('localSavings', d.savings.labels, d.savings.values,
      ['#22C55E','#16A34A','#15803D'], true);
    renderTable('localTable', ['Model Type','Serving','Calls','Tokens','Quality / Pass','Equivalent Saving'], d.rows,
      { 1: v => `<span class="tag-pill ${v === 'Local' ? 'green' : 'amber'}">${v}</span>` });
  }

  // Section
  function init() {
    // Loading animation
    setTimeout(() => {
      document.getElementById('loadingOverlay')?.classList.add('hidden');
    }, 600);

    // Sidebar nav
    document.querySelectorAll('.sidebar-item').forEach(item => {
      item.addEventListener('click', () => navigateTo(item.dataset.page));
    });

    // Filter init
    initFilters();

    // Initial render
    renderCurrentPage();

    // Window resize: charts auto-resize via Chart.js responsive mode,
    // but we debounce just in case
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        Object.values(ChartFactory.instances || {}).forEach(c => c?.resize?.());
      }, 150);
    });

    console.log('KM Insight Dashboard initialized. Pages:', PAGE_LIST.length);
  }

  // Expose for console debugging
  window.KMInsight = { state, navigateTo, DataModel, ChartFactory };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
